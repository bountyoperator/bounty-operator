// Responses: JSON bodies, coded errors, the canonical-host redirect, and the one
// place that decides security and cache headers.

import { boundedBody } from '../public/review-core.mjs';
import { SUPPORT_EMAIL } from './env.ts';

/**
 * An error the client is meant to read. `code` is the stable value the browser
 * app and the MCP server switch on; `extra` is merged into the JSON body.
 */
export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly extra: Record<string, unknown>;

  constructor(message: string, status = 400, code = 'bad_request', extra: Record<string, unknown> = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.extra = extra;
  }
}

export interface JsonOptions {
  cookies?: string[];
  headers?: Record<string, string>;
}

export function json(data: unknown, status = 200, options: JsonOptions = {}): Response {
  const headers = new Headers({ 'Content-Type': 'application/json; charset=utf-8', ...options.headers });
  for (const cookie of options.cookies ?? []) headers.append('Set-Cookie', cookie);
  return new Response(JSON.stringify(data), { status, headers });
}

export function errorBody(error: ApiError): Record<string, unknown> {
  return { ...error.extra, error: error.message, code: error.code };
}

export function errorResponse(error: ApiError): Response {
  const headers: Record<string, string> = {};
  const retryAfter = error.extra.retryAfter;
  if (typeof retryAfter === 'number') headers['Retry-After'] = String(retryAfter);
  if (error.status === 405 && typeof error.extra.allow === 'string') headers.Allow = error.extra.allow;
  return json(errorBody(error), error.status, { headers });
}

export function internalError(): ApiError {
  return new ApiError(`This request could not be completed. Try again, or write to ${SUPPORT_EMAIL}.`, 500, 'internal');
}

/**
 * Reads a JSON object from the request body, refusing anything over `limit` bytes.
 * `anyContentType` is for `navigator.sendBeacon`, which sends text/plain.
 */
export async function readJson(request: Request, limit: number, anyContentType = false): Promise<Record<string, unknown>> {
  const contentType = request.headers.get('content-type')?.toLowerCase() ?? '';
  if (!anyContentType && !contentType.startsWith('application/json')) {
    throw new ApiError('Send the request body as JSON.', 415, 'bad_request');
  }
  const declared = Number(request.headers.get('content-length'));
  if (declared > limit) throw new ApiError('Request exceeds the size limit.', 413, 'too_large');

  let text: string;
  try {
    text = await boundedBody(request, limit);
  } catch {
    throw new ApiError('Request exceeds the size limit or is not UTF-8 text.', 413, 'too_large');
  }

  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    throw new ApiError('Request body is not valid JSON.', 400, 'bad_request');
  }
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new ApiError('Request body must be a JSON object.', 400, 'bad_request');
  }
  return value as Record<string, unknown>;
}

/**
 * Where a request for another host or scheme is sent: the same path on
 * SITE_ORIGIN. Only GET and HEAD are redirected. A POST is answered where it
 * arrives, so the Stripe webhook keeps working on a legacy host.
 */
export function canonicalRedirect(method: string, url: URL, siteOrigin: string): string | null {
  if (method !== 'GET' && method !== 'HEAD') return null;
  if (url.origin === siteOrigin) return null;
  return `${siteOrigin}${url.pathname}${url.search}`;
}

// Addresses that tools and people try first, answered where the file lives, and
// pages that are gone, answered by the closest one that is still here.
// RFC 9116 allows a redirect from the top-level security.txt.
const ALIASES: Readonly<Record<string, string>> = Object.freeze({
  '/security.txt': '/.well-known/security.txt',
  '/favicon.png': '/icon-192.png',
  '/skills': '/open-source#skills',
  '/audits': '/services',
  '/portfolio': '/work',
  '/benchmark': '/open-source',
  '/benchmark/method': '/open-source',
  '/model-api': '/support#model-api',
  '/docs/model-api': '/support#model-api',
});

/** The address a GET or HEAD for an alias moves to, or null. */
export function aliasRedirect(method: string, url: URL): string | null {
  if (method !== 'GET' && method !== 'HEAD') return null;
  return Object.hasOwn(ALIASES, url.pathname) ? `${url.origin}${ALIASES[url.pathname]}` : null;
}

const LEGACY_WORKBENCH_PARAMS = [
  'profile',
  'start',
  'provider',
  'example',
  'checkout',
  'api_checkout',
  'api_autotopup',
  'code',
] as const;

/**
 * Legacy workbench, OAuth and Stripe query links on `/` move temporarily (302)
 * to `/workbench` with the same query string so external bookmarks and
 * in-flight callbacks keep working after the homepage pivot.
 */
export function legacyWorkbenchRedirect(method: string, url: URL): string | null {
  if (method !== 'GET' && method !== 'HEAD') return null;
  if (url.pathname !== '/') return null;
  if (!LEGACY_WORKBENCH_PARAMS.some((param) => url.searchParams.has(param))) return null;
  return `${url.origin}/workbench${url.search}`;
}

/**
 * A page asked for by its file name (/pricing.html) or with a trailing slash
 * (/pricing/) moves permanently to its one address (/pricing). The asset
 * server would send a temporary 307 for the same move, which search engines
 * do not treat as final. Only the root has an index.html, so this cannot loop.
 */
export function pageRedirect(method: string, url: URL): string | null {
  if (method !== 'GET' && method !== 'HEAD') return null;
  const { pathname } = url;
  if (pathname === '/' || pathname.startsWith('/api/') || pathname.startsWith('/v1/') || pathname.startsWith('/.well-known/')) return null;
  let page = pathname;
  if (page.endsWith('/index.html')) page = page.slice(0, -'index.html'.length);
  else if (page.endsWith('.html')) page = page.slice(0, -'.html'.length);
  page = page.replace(/\/+$/, '') || '/';
  return page === pathname ? null : `${url.origin}${page}${url.search}`;
}

export function redirectResponse(location: string, status = 301): Response {
  return new Response(null, { status, headers: { Location: location } });
}

export const CONTENT_SECURITY_POLICY = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self'",
  "img-src 'self' data:",
  "connect-src 'self' https://api.github.com https://raw.githubusercontent.com https://openrouter.ai",
  "font-src 'self'",
  "object-src 'none'",
  "base-uri 'none'",
  "frame-ancestors 'none'",
  "form-action 'self'",
].join('; ');

export const SECURITY_HEADERS: Readonly<Record<string, string>> = Object.freeze({
  'Content-Security-Policy': CONTENT_SECURITY_POLICY,
  'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'no-referrer',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  'Cross-Origin-Opener-Policy': 'same-origin',
});

// `no-transform` keeps Cloudflare from rewriting the page. Without it the
// proxy may inject its analytics beacon as an inline script, which the
// policy above then blocks and reports in every visitor's console.
export const HTML_CACHE = 'public, max-age=0, must-revalidate, no-transform';
export const ASSET_CACHE = 'public, max-age=3600, stale-while-revalidate=86400';
// A picture or film whose address carries the version of its content
// (?v=1a2b3c4d), and the fonts: a changed file gets a new address. Not
// `immutable`, so a reload still puts a bad copy right.
export const LASTING_CACHE = 'public, max-age=2592000, stale-while-revalidate=86400';
// Modules and stylesheets have no hash in their names and import each other.
// A cached copy next to a fresh one is a broken page, so the browser
// revalidates them on every load; an unchanged file costs one 304.
export const CODE_CACHE = 'public, max-age=0, must-revalidate';
export const API_CACHE = 'no-store';

export type ResponseKind = 'api' | 'static' | 'redirect';

export interface CachePolicyInput {
  kind: ResponseKind;
  pathname: string;
  contentType: string | null;
  /** The query of the request, with its question mark. */
  search?: string;
}

function extensionOf(pathname: string): string {
  const name = pathname.slice(pathname.lastIndexOf('/') + 1);
  const dot = name.lastIndexOf('.');
  return dot === -1 ? '' : name.slice(dot + 1).toLowerCase();
}

function isHtml(contentType: string | null, extension: string): boolean {
  if (contentType) return contentType.toLowerCase().startsWith('text/html');
  // A 304 carries no Content-Type. Pages are served without an extension.
  return extension === '' || extension === 'html';
}

/** /dl/ holds the MCP package and the list of its checksums: two files that must come from one deploy. */
function isDownload(pathname: string): boolean {
  return pathname.startsWith('/dl/');
}

function isCode(contentType: string | null, extension: string): boolean {
  if (['mjs', 'js', 'css'].includes(extension)) return true;
  const type = contentType?.toLowerCase() ?? '';
  return type.includes('javascript') || type.startsWith('text/css');
}

/** Eight hexadecimal digits of the content's hash, as web/site writes them into an address. */
const VERSIONED = /^\?v=[0-9a-f]{8}$/;

/** The Cache-Control value for a response. */
export function cachePolicy({ kind, pathname, contentType, search = '' }: CachePolicyInput): string {
  if (kind === 'api') return API_CACHE;
  if (kind === 'redirect') return 'public, max-age=3600';

  const extension = extensionOf(pathname);
  if (isHtml(contentType, extension)) return HTML_CACHE;
  if (isCode(contentType, extension) || isDownload(pathname)) return CODE_CACHE;
  if (extension === 'woff2' || (VERSIONED.test(search) && /^\/(?:art|film)\//.test(pathname))) return LASTING_CACHE;
  return ASSET_CACHE;
}

/**
 * Returns the response with the security headers and the cache policy set.
 * Every response the Worker sends passes through here, and nothing else sets
 * these headers.
 */
/** The encodings a client accepts, from the header Cloudflare saw before it normalised it. */
function acceptedEncodings(request: Request): Set<string> {
  const cf = (request as Request & { cf?: { clientAcceptEncoding?: string } }).cf;
  const header = cf?.clientAcceptEncoding ?? request.headers.get('accept-encoding') ?? '';
  const accepted = new Set<string>();
  for (const part of header.toLowerCase().split(',')) {
    const [name, ...params] = part.trim().split(';');
    const quality = params.map((param) => param.trim()).find((param) => param.startsWith('q='));
    if (name && !(quality && Number(quality.slice(2)) === 0)) accepted.add(name);
  }
  return accepted;
}

/**
 * Pages carry `no-transform` (see HTML_CACHE), which also stops Cloudflare
 * compressing them, so the Worker asks the runtime to: with Content-Encoding
 * set, the runtime encodes the body as it sends it. Only HTML with a body is
 * touched; every other type is compressed by Cloudflare as before.
 */
export function compressPage(response: Response, request: Request): Response {
  const type = response.headers.get('content-type') ?? '';
  if (!type.startsWith('text/html') || !response.body || response.headers.has('content-encoding')) return response;
  if (request.method === 'HEAD' || response.status === 204 || response.status === 304) return response;
  const accepted = acceptedEncodings(request);
  const encoding = accepted.has('br') ? 'br' : accepted.has('gzip') ? 'gzip' : '';
  if (!encoding) return response;
  const result = new Response(response.body, response);
  result.headers.set('Content-Encoding', encoding);
  result.headers.append('Vary', 'Accept-Encoding');
  result.headers.delete('Content-Length');
  return result;
}

export function finalize(response: Response, kind: ResponseKind, pathname: string, search = ''): Response {
  const result = new Response(response.body, response);
  for (const [name, value] of Object.entries(SECURITY_HEADERS)) result.headers.set(name, value);

  // An error page must not be cached as if it were the asset.
  const failed = kind === 'static' && response.status >= 400;
  // The asset server knows no media type for a package tarball.
  if (kind === 'static' && !failed && !result.headers.has('content-type') && pathname.endsWith('.tgz')) {
    result.headers.set('Content-Type', 'application/gzip');
  }
  const contentType = result.headers.get('content-type');
  result.headers.set('Cache-Control', failed ? HTML_CACHE : cachePolicy({ kind, pathname, contentType, search }));
  // Discovery documents (security.txt, the skills index, the AI catalog) are
  // public and meant to be read by tools on any origin.
  if (kind === 'static' && !failed && pathname.startsWith('/.well-known/')) result.headers.set('Access-Control-Allow-Origin', '*');
  return result;
}
