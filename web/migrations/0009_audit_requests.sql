-- Additive only: durable intake log for security audit scope requests from
-- POST /api/audit-request. Stores no raw IP address (only the keyed HMAC ip_key).
-- Rows older than 180 days are purged by the daily cron.
CREATE TABLE audit_requests (
  id TEXT PRIMARY KEY,
  created_at INTEGER NOT NULL,
  name TEXT NOT NULL,
  contact TEXT NOT NULL,
  contact_channel TEXT NOT NULL CHECK (contact_channel IN ('email', 'telegram', 'x', 'signal', 'other')),
  organization TEXT NOT NULL DEFAULT '',
  engagement_type TEXT NOT NULL CHECK (engagement_type IN (
    'smart-contract-audit',
    'rust-chain-audit',
    'pr-diff-review',
    'security-retainer',
    'offchain-infra-audit',
    'bounty-readiness',
    'other'
  )),
  repo_or_scope TEXT NOT NULL DEFAULT '',
  codebase_size TEXT NOT NULL DEFAULT '',
  timeline TEXT NOT NULL DEFAULT '',
  budget_range TEXT NOT NULL DEFAULT '',
  details TEXT NOT NULL,
  nda_requested INTEGER NOT NULL DEFAULT 0 CHECK (nda_requested IN (0, 1)),
  delivery_status TEXT NOT NULL CHECK (delivery_status IN ('sent', 'stored_only', 'failed')),
  delivery_error TEXT,
  ip_key TEXT NOT NULL
);

CREATE INDEX audit_requests_created ON audit_requests(created_at);
CREATE INDEX audit_requests_delivery ON audit_requests(delivery_status, created_at);
