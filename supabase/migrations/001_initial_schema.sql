-- Alyson SMS Analyst — unified schema (PostgreSQL / Supabase)
-- Run in Supabase SQL Editor or via: supabase db push

CREATE TABLE IF NOT EXISTS clients (
  client_id SERIAL PRIMARY KEY,
  client_name TEXT NOT NULL,
  vertical TEXT NOT NULL,
  account_status TEXT NOT NULL DEFAULT 'active',
  revenue_target NUMERIC(12,2),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS platforms (
  platform_id SERIAL PRIMARY KEY,
  platform_name TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'active',
  cost_per_sms NUMERIC(8,6) NOT NULL,
  avg_delivery_rate NUMERIC(5,2),
  avg_stop_rate NUMERIC(5,4),
  avg_compliance_score NUMERIC(5,2),
  avg_profitability NUMERIC(10,2),
  risk_level TEXT,
  best_verticals TEXT,
  best_audience_types TEXT,
  override_requires_reason BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS creatives (
  creative_id SERIAL PRIMARY KEY,
  creative_name TEXT NOT NULL,
  message_body TEXT NOT NULL,
  message_length_chars INTEGER,
  has_stop_language BOOLEAN NOT NULL DEFAULT FALSE,
  has_prohibited_words BOOLEAN NOT NULL DEFAULT FALSE,
  has_misleading_claims BOOLEAN NOT NULL DEFAULT FALSE,
  is_aggressive_copy BOOLEAN NOT NULL DEFAULT FALSE,
  personalization_fields TEXT,
  theme TEXT,
  risk_score NUMERIC(5,2),
  compliance_score NUMERIC(5,2),
  avg_ctr NUMERIC(5,4),
  avg_stop_rate NUMERIC(5,4),
  avg_conversion_rate NUMERIC(5,4),
  ai_critique TEXT,
  suggested_variant TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS phone_numbers (
  phone_number_id SERIAL PRIMARY KEY,
  phone_number TEXT NOT NULL,
  number_type TEXT NOT NULL,
  platform_id INTEGER REFERENCES platforms(platform_id),
  status TEXT NOT NULL DEFAULT 'active',
  registration_date DATE,
  warm_up_stage TEXT,
  warm_up_start_date DATE,
  reputation_score NUMERIC(5,2),
  current_stop_rate NUMERIC(5,4),
  current_delivery_rate NUMERIC(5,4),
  current_ctr NUMERIC(5,4),
  total_sends_lifetime BIGINT DEFAULT 0,
  total_sends_last_30_days INTEGER DEFAULT 0,
  overuse_flag BOOLEAN DEFAULT FALSE,
  recommended_action TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS campaigns (
  campaign_id TEXT PRIMARY KEY,
  campaign_name TEXT NOT NULL,
  client_id INTEGER NOT NULL REFERENCES clients(client_id),
  campaign_date DATE,
  vertical TEXT NOT NULL,
  audience TEXT,
  landing_page TEXT,
  platform_id INTEGER NOT NULL REFERENCES platforms(platform_id),
  phone_number_id INTEGER REFERENCES phone_numbers(phone_number_id),
  status TEXT NOT NULL DEFAULT 'active',
  performance_score NUMERIC(5,2),
  compliance_score NUMERIC(5,2),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS campaign_sends (
  send_id SERIAL PRIMARY KEY,
  campaign_id TEXT NOT NULL REFERENCES campaigns(campaign_id) ON DELETE CASCADE,
  send_number INTEGER NOT NULL,
  creative_id INTEGER REFERENCES creatives(creative_id),
  platform_id INTEGER REFERENCES platforms(platform_id),
  previous_drop_id TEXT,
  sent_at TIMESTAMPTZ,
  send_day_of_week TEXT,
  send_hour INTEGER,
  sends INTEGER NOT NULL DEFAULT 0,
  delivered INTEGER NOT NULL DEFAULT 0,
  delivery_rate NUMERIC(5,4),
  bounces INTEGER DEFAULT 0,
  bounce_rate NUMERIC(5,4),
  unsubscribes INTEGER DEFAULT 0,
  unsubscribe_rate NUMERIC(5,4),
  klaviyo_clicks INTEGER DEFAULT 0,
  klaviyo_ctr NUMERIC(5,4),
  ga_clicks INTEGER DEFAULT 0,
  ga_ctr NUMERIC(5,4),
  leads INTEGER DEFAULT 0,
  lead_rate NUMERIC(5,4),
  ga_cvr NUMERIC(5,4),
  revenue NUMERIC(12,2) DEFAULT 0,
  rpl NUMERIC(10,2),
  rpm NUMERIC(10,2),
  rpc NUMERIC(10,2),
  credits INTEGER,
  cost NUMERIC(10,2) DEFAULT 0,
  cpl NUMERIC(10,2),
  cpm NUMERIC(10,2),
  cpc NUMERIC(10,2),
  roas NUMERIC(8,2),
  net_profit NUMERIC(12,2),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS ai_recommendations (
  recommendation_id SERIAL PRIMARY KEY,
  campaign_id TEXT REFERENCES campaigns(campaign_id),
  phone_number_id INTEGER REFERENCES phone_numbers(phone_number_id),
  platform_id INTEGER REFERENCES platforms(platform_id),
  creative_id INTEGER REFERENCES creatives(creative_id),
  recommendation_type TEXT NOT NULL,
  recommendation_title TEXT NOT NULL,
  explanation TEXT,
  confidence_score NUMERIC(5,2),
  expected_impact TEXT,
  risk_level TEXT,
  supporting_metrics JSONB,
  status TEXT NOT NULL DEFAULT 'pending',
  approved_by TEXT,
  approval_timestamp TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS compliance_check_results (
  check_id SERIAL PRIMARY KEY,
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
  required_fixes JSONB,
  admin_override BOOLEAN DEFAULT FALSE,
  override_reason TEXT,
  checked_by TEXT,
  checked_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS app_settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS reports (
  report_id SERIAL PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT,
  report_type TEXT NOT NULL,
  generated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  data_json JSONB
);

CREATE TABLE IF NOT EXISTS copilot_messages (
  message_id SERIAL PRIMARY KEY,
  role TEXT NOT NULL,
  text TEXT NOT NULL,
  metrics_json JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- RLS: allow service role full access; anon read optional for demo
ALTER TABLE clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE platforms ENABLE ROW LEVEL SECURITY;
ALTER TABLE creatives ENABLE ROW LEVEL SECURITY;
ALTER TABLE phone_numbers ENABLE ROW LEVEL SECURITY;
ALTER TABLE campaigns ENABLE ROW LEVEL SECURITY;
ALTER TABLE campaign_sends ENABLE ROW LEVEL SECURITY;
ALTER TABLE ai_recommendations ENABLE ROW LEVEL SECURITY;
ALTER TABLE compliance_check_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE app_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE copilot_messages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "service_all_clients" ON clients FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "service_all_platforms" ON platforms FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "service_all_creatives" ON creatives FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "service_all_phone_numbers" ON phone_numbers FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "service_all_campaigns" ON campaigns FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "service_all_campaign_sends" ON campaign_sends FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "service_all_ai_recommendations" ON ai_recommendations FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "service_all_compliance" ON compliance_check_results FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "service_all_app_settings" ON app_settings FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "service_all_reports" ON reports FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "service_all_copilot" ON copilot_messages FOR ALL USING (true) WITH CHECK (true);
