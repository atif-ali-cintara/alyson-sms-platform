PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS clients (
  client_id INTEGER PRIMARY KEY,
  client_name TEXT NOT NULL,
  vertical TEXT NOT NULL,
  account_status TEXT NOT NULL DEFAULT 'active',
  revenue_target REAL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS platforms (
  platform_id INTEGER PRIMARY KEY,
  platform_name TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'active',
  cost_per_sms REAL NOT NULL,
  avg_delivery_rate REAL,
  avg_stop_rate REAL,
  avg_compliance_score REAL,
  avg_profitability REAL,
  risk_level TEXT,
  best_verticals TEXT,
  best_audience_types TEXT,
  override_requires_reason INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS creatives (
  creative_id INTEGER PRIMARY KEY,
  creative_name TEXT NOT NULL,
  message_body TEXT NOT NULL,
  message_length_chars INTEGER,
  has_stop_language INTEGER NOT NULL DEFAULT 0,
  has_prohibited_words INTEGER NOT NULL DEFAULT 0,
  has_misleading_claims INTEGER NOT NULL DEFAULT 0,
  is_aggressive_copy INTEGER NOT NULL DEFAULT 0,
  personalization_fields TEXT,
  theme TEXT,
  risk_score REAL,
  compliance_score REAL,
  avg_ctr REAL,
  avg_stop_rate REAL,
  avg_conversion_rate REAL,
  ai_critique TEXT,
  suggested_variant TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS campaigns (
  campaign_id TEXT PRIMARY KEY,
  campaign_name TEXT NOT NULL,
  client_id INTEGER NOT NULL REFERENCES clients(client_id),
  campaign_date TEXT,
  vertical TEXT NOT NULL,
  audience TEXT,
  landing_page TEXT,
  platform_id INTEGER NOT NULL REFERENCES platforms(platform_id),
  phone_number_id INTEGER,
  status TEXT NOT NULL DEFAULT 'active',
  performance_score REAL,
  compliance_score REAL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS campaign_sends (
  send_id INTEGER PRIMARY KEY,
  campaign_id TEXT NOT NULL REFERENCES campaigns(campaign_id),
  send_number INTEGER NOT NULL,
  creative_id INTEGER REFERENCES creatives(creative_id),
  platform_id INTEGER REFERENCES platforms(platform_id),
  previous_drop_id TEXT,
  sent_at TEXT,
  send_day_of_week TEXT,
  send_hour INTEGER,
  sends INTEGER NOT NULL DEFAULT 0,
  delivered INTEGER NOT NULL DEFAULT 0,
  delivery_rate REAL,
  bounces INTEGER DEFAULT 0,
  bounce_rate REAL,
  unsubscribes INTEGER DEFAULT 0,
  unsubscribe_rate REAL,
  klaviyo_clicks INTEGER DEFAULT 0,
  klaviyo_ctr REAL,
  ga_clicks INTEGER DEFAULT 0,
  ga_ctr REAL,
  leads INTEGER DEFAULT 0,
  lead_rate REAL,
  ga_cvr REAL,
  revenue REAL DEFAULT 0,
  rpl REAL,
  rpm REAL,
  rpc REAL,
  credits INTEGER,
  cost REAL DEFAULT 0,
  cpl REAL,
  cpm REAL,
  cpc REAL,
  roas REAL,
  net_profit REAL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS sessions (
  session_id INTEGER PRIMARY KEY,
  lead_id INTEGER,
  campaign_id TEXT,
  inspectlet_recording_url TEXT,
  session_duration_sec INTEGER,
  device_type TEXT,
  traffic_source TEXT,
  landing_page_url TEXT,
  page_depth INTEGER,
  scroll_depth_pct REAL,
  session_timestamp TEXT
);

CREATE TABLE IF NOT EXISTS leads (
  lead_id INTEGER PRIMARY KEY,
  campaign_id TEXT NOT NULL REFERENCES campaigns(campaign_id),
  send_number INTEGER,
  session_id INTEGER REFERENCES sessions(session_id),
  recipient_phone TEXT,
  status TEXT,
  furthest_stage TEXT,
  lead_classification TEXT,
  is_introduced INTEGER DEFAULT 0,
  is_bad_lead INTEGER DEFAULT 0,
  is_meeting_lead INTEGER DEFAULT 0,
  is_listing_lead INTEGER DEFAULT 0,
  is_closed_lead INTEGER DEFAULT 0,
  revenue REAL DEFAULT 0,
  property_value REAL,
  bedrooms INTEGER,
  year_built INTEGER,
  area_sqft REAL,
  property_type TEXT,
  carrier TEXT,
  response_time_seconds INTEGER,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS phone_numbers (
  phone_number_id INTEGER PRIMARY KEY,
  phone_number TEXT NOT NULL,
  number_type TEXT NOT NULL,
  platform_id INTEGER REFERENCES platforms(platform_id),
  status TEXT NOT NULL DEFAULT 'active',
  registration_date TEXT,
  warm_up_stage TEXT,
  warm_up_start_date TEXT,
  reputation_score REAL,
  current_stop_rate REAL,
  current_delivery_rate REAL,
  current_ctr REAL,
  total_sends_lifetime INTEGER DEFAULT 0,
  total_sends_last_30_days INTEGER DEFAULT 0,
  overuse_flag INTEGER DEFAULT 0,
  recommended_action TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS sms_events (
  event_id INTEGER PRIMARY KEY,
  lead_id INTEGER REFERENCES leads(lead_id),
  campaign_id TEXT,
  send_id INTEGER REFERENCES campaign_sends(send_id),
  phone_number_id INTEGER REFERENCES phone_numbers(phone_number_id),
  recipient_phone TEXT,
  event_type TEXT NOT NULL,
  event_timestamp TEXT NOT NULL,
  message_id INTEGER REFERENCES creatives(creative_id),
  carrier TEXT,
  error_code TEXT,
  error_message TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS replies (
  reply_id INTEGER PRIMARY KEY,
  lead_id INTEGER REFERENCES leads(lead_id),
  event_id INTEGER REFERENCES sms_events(event_id),
  campaign_id TEXT,
  reply_text TEXT,
  reply_sentiment TEXT,
  reply_intent TEXT,
  reply_timestamp TEXT,
  message_sent TEXT,
  classified_at TEXT
);

CREATE TABLE IF NOT EXISTS ai_recommendations (
  recommendation_id INTEGER PRIMARY KEY,
  campaign_id TEXT REFERENCES campaigns(campaign_id),
  phone_number_id INTEGER REFERENCES phone_numbers(phone_number_id),
  platform_id INTEGER REFERENCES platforms(platform_id),
  creative_id INTEGER REFERENCES creatives(creative_id),
  recommendation_type TEXT NOT NULL,
  recommendation_title TEXT NOT NULL,
  explanation TEXT,
  confidence_score REAL,
  expected_impact TEXT,
  risk_level TEXT,
  supporting_metrics TEXT,
  status TEXT NOT NULL DEFAULT 'pending',
  approved_by TEXT,
  approval_timestamp TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS compliance_check_results (
  check_id INTEGER PRIMARY KEY,
  campaign_id TEXT REFERENCES campaigns(campaign_id),
  creative_id INTEGER REFERENCES creatives(creative_id),
  stop_rate_risk TEXT,
  spam_complaint_risk TEXT,
  carrier_filtering_risk TEXT,
  tcpa_consent_risk TEXT,
  copy_risk TEXT,
  landing_page_qa_status TEXT,
  consent_qa_status TEXT,
  company_readiness_status TEXT,
  vendor_kyc_status TEXT,
  overall_status TEXT,
  can_send TEXT,
  required_fixes TEXT,
  admin_override INTEGER DEFAULT 0,
  override_reason TEXT,
  checked_by TEXT,
  checked_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS app_settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS reports (
  report_id INTEGER PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT,
  report_type TEXT NOT NULL,
  generated_at TEXT NOT NULL DEFAULT (datetime('now')),
  data_json TEXT
);

CREATE TABLE IF NOT EXISTS users (
  user_id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'analyst',
  title TEXT,
  department TEXT,
  timezone TEXT NOT NULL DEFAULT 'America/New_York',
  notify_email INTEGER NOT NULL DEFAULT 1,
  notify_in_app INTEGER NOT NULL DEFAULT 1,
  initials TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS notifications (
  notification_id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER REFERENCES users(user_id),
  type TEXT NOT NULL DEFAULT 'system',
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  href TEXT,
  read INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS copilot_messages (
  message_id INTEGER PRIMARY KEY AUTOINCREMENT,
  role TEXT NOT NULL,
  text TEXT NOT NULL,
  metrics_json TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
