// Byte ranges for the short films in /film/. Safari asks for a video in ranges and
// may refuse to play one that comes back whole; the asset binding answers a range
// with the full file. Every film is under two megabytes, so the Worker reads the
// file and cuts the part that was asked for.

const FILM = /^\/film\/[\w-]+\.(?:mp4|webm)$/;

/** Answers a single byte range of a film with 206, and anything else with the asset as it came. */
export async function videoRange(asset: Response, request: Request, pathname: string): Promise<Response> {
  if (!FILM.test(pathname) || asset.status !== 200 || !asset.body || asset.headers.has('Content-Encoding')) return asset;
  const headers = new Headers(asset.headers);
  headers.set('Accept-Ranges', 'bytes');
  const whole = () => new Response(asset.body, { status: asset.status, statusText: asset.statusText, headers });
  if (request.method !== 'GET') return whole();

  // Only a matching strong ETag validates a partial response. Unknown dates
  // and stale or weak validators fall back to the complete representation.
  const ifRange = request.headers.get('If-Range');
  if (ifRange && (ifRange.startsWith('W/') || ifRange !== asset.headers.get('ETag'))) return whole();
  // Unsupported units, malformed headers and multipart requests may be ignored.
  const match = /^bytes=(\d*)-(\d*)$/.exec(request.headers.get('Range')?.trim() ?? '');
  if (!match || (!match[1] && !match[2])) return whole();

  const bytes = await asset.arrayBuffer();
  const size = bytes.byteLength;
  const start = match[1] ? Number(match[1]) : Math.max(0, size - Number(match[2]));
  const end = match[1] && match[2] ? Math.min(size - 1, Number(match[2])) : size - 1;
  headers.delete('Content-Length');
  if (start >= size || end < start) {
    headers.set('Content-Range', `bytes */${size}`);
    return new Response(null, { status: 416, statusText: 'Range Not Satisfiable', headers });
  }
  headers.set('Content-Range', `bytes ${start}-${end}/${size}`);
  return new Response(bytes.slice(start, end + 1), { status: 206, statusText: 'Partial Content', headers });
}
