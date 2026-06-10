-- Alyson SMS Platform — run once in Supabase Dashboard → SQL Editor
-- (Analyst users/notifications + Autopilot audience tables)

CREATE TABLE IF NOT EXISTS users (
  user_id SERIAL PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'analyst',
  title TEXT,
  department TEXT,
  timezone TEXT NOT NULL DEFAULT 'America/New_York',
  notify_email BOOLEAN NOT NULL DEFAULT TRUE,
  notify_in_app BOOLEAN NOT NULL DEFAULT TRUE,
  initials TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "service_all_users" ON users;
CREATE POLICY "service_all_users" ON users FOR ALL USING (true) WITH CHECK (true);

CREATE TABLE IF NOT EXISTS notifications (
  notification_id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(user_id),
  type TEXT NOT NULL DEFAULT 'system',
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  href TEXT,
  read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_read ON notifications(read);

CREATE TABLE IF NOT EXISTS audience_uploads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  drop_id TEXT,
  source TEXT,
  campaign TEXT,
  medium TEXT,
  total INTEGER NOT NULL DEFAULT 0,
  clean INTEGER NOT NULL DEFAULT 0,
  suppressed INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS audience_contacts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  upload_id UUID NOT NULL REFERENCES audience_uploads(id) ON DELETE CASCADE,
  phone TEXT NOT NULL,
  fname TEXT DEFAULT '',
  lname TEXT DEFAULT '',
  email TEXT DEFAULT '',
  raw_address TEXT DEFAULT '',
  adjusted_address TEXT DEFAULT '',
  city TEXT DEFAULT '',
  state TEXT DEFAULT '',
  zip TEXT DEFAULT '',
  source TEXT DEFAULT '',
  campaign TEXT DEFAULT '',
  medium TEXT DEFAULT '',
  offer_type TEXT DEFAULT '',
  creative TEXT DEFAULT '',
  lifecycle TEXT NOT NULL DEFAULT 'new',
  suppression TEXT NOT NULL DEFAULT 'none',
  validation TEXT NOT NULL DEFAULT 'pending',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_audience_contacts_upload_id ON audience_contacts(upload_id);
CREATE INDEX IF NOT EXISTS idx_audience_contacts_phone ON audience_contacts(phone);
CREATE INDEX IF NOT EXISTS idx_audience_contacts_created_at ON audience_contacts(created_at DESC);
ALTER TABLE audience_uploads ENABLE ROW LEVEL SECURITY;
ALTER TABLE audience_contacts ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "autopilot_audience_uploads_all" ON audience_uploads;
DROP POLICY IF EXISTS "autopilot_audience_contacts_all" ON audience_contacts;
CREATE POLICY "autopilot_audience_uploads_all" ON audience_uploads FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "autopilot_audience_contacts_all" ON audience_contacts FOR ALL USING (true) WITH CHECK (true);
