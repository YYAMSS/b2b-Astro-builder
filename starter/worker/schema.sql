-- Cloudflare D1 Inquiry Schema (supports both single-site and multi-site cluster via site_id)
CREATE TABLE IF NOT EXISTS inquiries (
  id TEXT PRIMARY KEY,
  site_id TEXT NOT NULL,
  submission_key TEXT NOT NULL UNIQUE,
  created_at TEXT NOT NULL,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  company TEXT DEFAULT '',
  phone TEXT DEFAULT '',
  country TEXT NOT NULL,
  product_ref TEXT DEFAULT '',
  quantity TEXT DEFAULT '',
  message TEXT NOT NULL,
  source_page TEXT DEFAULT '',
  utm_json TEXT DEFAULT '{}',
  attachments_json TEXT DEFAULT '[]',
  inquiry_status TEXT NOT NULL DEFAULT 'new',
  email_status TEXT NOT NULL DEFAULT 'pending',
  resend_email_id TEXT DEFAULT '',
  retry_count INTEGER NOT NULL DEFAULT 0,
  last_error TEXT DEFAULT ''
);

CREATE INDEX IF NOT EXISTS idx_inquiries_site_created ON inquiries (site_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_inquiries_email_status ON inquiries (email_status);
