import { getDb, DB_PATH } from "./db.js";

const verticals = ["Auto", "Solar", "Insurance", "Home Services", "Healthcare", "Retail", "Fintech"];
const clientNames = ["Northstar Auto", "Helios Solar", "BlueShield Co", "FixIt Pros", "MedReach", "Ravello Retail", "Cashflow Fintech"];
const platformNames = ["Twilio", "Bandwidth", "Sinch", "TextGrid", "Telnyx"];
const prefixes = ["ACQ", "RET", "WIN", "UPS"];

function rng(seed: number) {
  let s = seed;
  return () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
}

function riskFromStop(stopRate: number): string {
  if (stopRate > 3) return "high";
  if (stopRate > 1.8) return "medium";
  return "low";
}

function uiStatus(stopRate: number): string {
  if (stopRate > 3) return "Critical";
  if (stopRate > 1.8) return "Warning";
  return "Healthy";
}

export function seedDatabase(force = false) {
  const db = getDb();
  if (!force) {
    const { c } = db.prepare("SELECT COUNT(*) as c FROM campaigns").get() as { c: number };
    if (c > 0) return;
  } else {
    const tables = [
      "notifications", "users", "copilot_messages", "reports", "app_settings", "compliance_check_results", "ai_recommendations",
      "replies", "sms_events", "leads", "sessions", "campaign_sends", "campaigns", "phone_numbers",
      "creatives", "platforms", "clients",
    ];
    for (const t of tables) db.exec(`DELETE FROM ${t}`);
  }

  const insertClient = db.prepare(
    "INSERT INTO clients (client_id, client_name, vertical, account_status, revenue_target) VALUES (?, ?, ?, 'active', ?)",
  );
  clientNames.forEach((name, i) =>
    insertClient.run(i + 1, name, verticals[i % verticals.length], 50000 + i * 12000),
  );

  const insertPlatform = db.prepare(
    `INSERT INTO platforms (platform_id, platform_name, status, cost_per_sms, avg_delivery_rate, avg_stop_rate,
      avg_compliance_score, avg_profitability, risk_level, best_verticals, best_audience_types)
     VALUES (?, ?, 'active', ?, ?, ?, ?, ?, ?, ?, ?)`,
  );
  platformNames.forEach((name, i) => {
    const r = rng(i * 23 + 1);
    insertPlatform.run(
      i + 1, name, 0.008 + r() * 0.012, 90 + r() * 8, 0.8 + r() * 2, 70 + r() * 28,
      Math.round((r() - 0.2) * 100), riskFromStop(0.8 + r() * 2),
      verticals.slice(i % 4, (i % 4) + 2).join(","),
      ["Lookalike", "Re-engagement", "High-intent"].slice(i % 2, (i % 2) + 2).join(","),
    );
  });

  const creativeRows = [
    {
      name: "Quote-ready A",
      body: "Hi {first_name}, your custom auto quote is ready. Save up to 32% — view: alyson.io/q/8a2 Reply STOP to opt out.",
      theme: "Quote-ready", risk: 18, compliance: 92, ctr: 7.4, stop: 0.9, flags: 0,
      critique: "Strong CTA, includes STOP, personalization good. Continue.",
      suggestion: "Test variant with urgency: 'Quote expires Friday'.",
    },
    {
      name: "Urgency B",
      body: "URGENT: ACT NOW! Final hours to claim your $500 reward! Click >> alyson.io/r/3b",
      theme: "Urgency", risk: 86, compliance: 38, ctr: 9.1, stop: 4.7, flags: 3,
      critique: "High STOP rate driven by aggressive copy and missing opt-out. TCPA risk.",
      suggestion: "Replace with compliant personalized variant including STOP language.",
    },
    {
      name: "Solar local",
      body: "Hi {first_name} — solar savings near {city}? Free 60-sec estimate: alyson.io/s/12 STOP to end.",
      theme: "Local-personalized", risk: 24, compliance: 88, ctr: 6.2, stop: 1.1, flags: 0,
      critique: "Personalization on city + first name lifts CTR. Solid baseline.",
      suggestion: "Try variant with social proof: 'Neighbors saving avg $1,240/yr'.",
    },
    {
      name: "Vague follow-up",
      body: "We've been trying to reach you. Click here now: alyson.io/x/9 — last chance",
      theme: "Vague follow-up", risk: 71, compliance: 52, ctr: 4.0, stop: 3.2, flags: 3,
      critique: "Generic and pressuring. High STOP rate, low conversion. Not recommended.",
      suggestion: "Identify sender, add value and STOP opt-out language.",
    },
  ];

  const insertCreative = db.prepare(
    `INSERT INTO creatives (creative_id, creative_name, message_body, message_length_chars, has_stop_language,
      has_prohibited_words, has_misleading_claims, is_aggressive_copy, theme, risk_score, compliance_score,
      avg_ctr, avg_stop_rate, avg_conversion_rate, ai_critique, suggested_variant)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  );
  creativeRows.forEach((c, i) => {
    const hasStop = c.body.toLowerCase().includes("stop") ? 1 : 0;
    insertCreative.run(
      i + 1, c.name, c.body, c.body.length, hasStop,
      c.flags > 1 ? 1 : 0, c.risk > 70 ? 1 : 0, c.risk > 60 ? 1 : 0,
      c.theme, c.risk, c.compliance, c.ctr, c.stop, 2.0 + i * 0.3,
      c.critique, c.suggestion,
    );
  });

  const insertPhone = db.prepare(
    `INSERT INTO phone_numbers (phone_number_id, phone_number, number_type, platform_id, status,
      reputation_score, current_stop_rate, current_delivery_rate, current_ctr,
      total_sends_lifetime, total_sends_last_30_days, overuse_flag, recommended_action, warm_up_stage)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  );
  for (let i = 0; i < 12; i++) {
    const r = rng(i * 11 + 7);
    const stopRate = 0.3 + r() * 4;
    const status = stopRate > 3 ? "at_risk" : i < 2 ? "warming" : i === 11 ? "paused" : "active";
    insertPhone.run(
      i + 1,
      `+120${200 + i}${100 + i}${4000 + i * 13}`,
      i < 6 ? "10DLC" : i < 9 ? "toll-free" : "short_code",
      (i % 5) + 1,
      status,
      stopRate > 3 ? 30 + r() * 20 : stopRate > 1.5 ? 55 + r() * 25 : 78 + r() * 20,
      stopRate, 89 + r() * 9, 3 + r() * 6,
      Math.floor(500000 + r() * 4000000),
      Math.floor(20000 + r() * 200000),
      r() > 0.7 ? 1 : 0,
      status === "at_risk" ? "Auto-pause & remove from rotation" : "Continue",
      status === "warming" ? "warming" : "graduated",
    );
  }

  const insertCampaign = db.prepare(
    `INSERT INTO campaigns (campaign_id, campaign_name, client_id, campaign_date, vertical, audience,
      landing_page, platform_id, phone_number_id, status, performance_score, compliance_score)
     VALUES (?, ?, ?, date('now', ?), ?, ?, ?, ?, ?, ?, ?, ?)`,
  );
  const insertSend = db.prepare(
    `INSERT INTO campaign_sends (campaign_id, send_number, creative_id, platform_id, sent_at, send_day_of_week,
      send_hour, sends, delivered, delivery_rate, unsubscribes, unsubscribe_rate, klaviyo_clicks, klaviyo_ctr,
      leads, lead_rate, revenue, cost, net_profit)
     VALUES (?, ?, ?, ?, datetime('now', ?), ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  );

  for (let i = 0; i < 14; i++) {
    const r = rng(i * 17 + 3);
    const sent = Math.floor(80000 + r() * 920000);
    const deliveryRate = 88 + r() * 10;
    const delivered = Math.floor(sent * (deliveryRate / 100));
    const ctr = 3 + r() * 8;
    const conversionRate = 0.6 + r() * 3;
    const stopRate = 0.4 + r() * 4;
    const profit = Math.round((r() - 0.35) * 80000);
    const compliant = r() > 0.25;
    const code = `${prefixes[i % 4]}-${200 + i}`;
    const campaignId = `c_${i + 1}`;
    const dbStatus = stopRate > 3 ? "at_risk" : stopRate > 1.8 ? "warning" : "active";

    insertCampaign.run(
      campaignId, code, (i % clientNames.length) + 1, `-${i} days`, verticals[i % verticals.length],
      `Segment ${i + 1}`, `https://alyson.io/c/${code}`, (i % 5) + 1, (i % 12) + 1,
      dbStatus, Math.round(60 + r() * 38), Math.round(compliant ? 80 + r() * 18 : 40 + r() * 30),
    );

    for (let s = 0; s < 4 + Math.floor(r() * 3); s++) {
      const uploaded = Math.floor((sent / 4) * (0.9 + r() * 0.2));
      const attempted = Math.floor(uploaded * (0.95 + r() * 0.04));
      const del = Math.floor(attempted * (0.85 + r() * 0.1));
      const clicks = Math.floor(del * (0.04 + r() * 0.06));
      const stops = Math.floor(del * (0.008 + r() * 0.02));
      const leadsCount = Math.floor(clicks * (0.2 + r() * 0.3));
      const revenue = leadsCount * (80 + r() * 80);
      const cost = attempted * 0.012;
      insertSend.run(
        campaignId, s + 1, (s % 4) + 1, (i % 5) + 1,
        `-${10 - s * 2} days`, ["Mon", "Tue", "Wed", "Thu", "Fri"][s % 5],
        9 + s, uploaded, del, del / uploaded, stops, stops / del,
        clicks, clicks / del, leadsCount, leadsCount / del,
        Math.round(revenue), cost, Math.round(revenue - cost),
      );
    }
  }

  const recs = [
    { type: "pause_campaign", title: "Pause campaign ACQ-214 — STOP rate 4.1%", campaign: "c_1", risk: "high", confidence: 94 },
    { type: "rotate_number", title: "Rotate phone number PN-082 out of rotation", phone: 2, risk: "medium", confidence: 88 },
    { type: "change_platform", title: "Switch RET-203 to Bandwidth", campaign: "c_2", platform: 2, risk: "low", confidence: 81 },
    { type: "change_creative", title: "Replace Creative B with personalized variant", campaign: "c_1", creative: 2, risk: "medium", confidence: 90 },
    { type: "continue_campaign", title: "Continue campaign WIN-208 — profitable", campaign: "c_3", risk: "low", confidence: 96 },
    { type: "run_ab_test", title: "Run A/B test on UPS-211", campaign: "c_4", risk: "low", confidence: 76 },
  ];

  const insertRec = db.prepare(
    `INSERT INTO ai_recommendations (campaign_id, phone_number_id, platform_id, creative_id,
      recommendation_type, recommendation_title, explanation, confidence_score, expected_impact,
      risk_level, supporting_metrics, status)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending')`,
  );
  recs.forEach((rec, i) => {
    insertRec.run(
      rec.campaign ?? null, rec.phone ?? null, rec.platform ?? null, rec.creative ?? null,
      rec.type, rec.title,
      "AI-generated recommendation based on rolling 30-day metrics and threshold rules.",
      rec.confidence, "Estimated operational impact if approved.",
      rec.risk,
      JSON.stringify([{ label: "Confidence", value: `${rec.confidence}%` }]),
    );
  });

  db.prepare(
    `INSERT INTO compliance_check_results (campaign_id, creative_id, stop_rate_risk, spam_complaint_risk,
      carrier_filtering_risk, tcpa_consent_risk, copy_risk, landing_page_qa_status, consent_qa_status,
      company_readiness_status, vendor_kyc_status, overall_status, can_send, required_fixes)
     VALUES ('c_1', 2, 'medium', 'low', 'high', 'low', 'medium', 'approved', 'needs_review',
      'approved', 'approved', 'warning', 'needs_review', ?)`,
  ).run(
    JSON.stringify([
      "Consent QA flagged — re-run import to confirm opt-in source.",
      "Creative B is missing STOP language. Replace before send.",
    ]),
  );

  const defaultSettings = {
    stopRateWarning: "1.8",
    stopRateCritical: "2.5",
    deliveryFloor: "88",
    profitabilityFloor: "0",
    complianceThreshold: "60",
    reputationFloor: "60",
    complaintCap: "0.45",
    phoneStopCap: "3.0",
    autoRemoveRotation: "true",
    allowPlatformOverride: "true",
    autoSwitchDelivery: "85",
    autoSwitchFiltering: "6",
    requireApproval: "true",
    autoPauseCritical: "true",
    requireOverrideReason: "true",
  };
  const upsert = db.prepare("INSERT OR REPLACE INTO app_settings (key, value) VALUES (?, ?)");
  for (const [k, v] of Object.entries(defaultSettings)) upsert.run(k, v);

  const reportTypes = [
    ["Daily performance report", "Yesterday deliveries, STOPs, and revenue.", "daily"],
    ["Campaign summary report", "Send-by-send funnel for every active campaign.", "campaign"],
    ["Profitability report", "Net profit by campaign, vertical, and client.", "profitability"],
    ["Compliance risk report", "Internal + Compliance API readiness.", "compliance"],
    ["Phone number reputation report", "Reputation and STOP trends.", "phone"],
    ["Platform comparison report", "Delivery, cost, compliance perf.", "platform"],
    ["Creative performance report", "CTR, STOP rate, risk by creative.", "creative"],
  ];
  const insertReport = db.prepare(
    "INSERT INTO reports (title, description, report_type) VALUES (?, ?, ?)",
  );
  reportTypes.forEach(([title, desc, type]) => insertReport.run(title, desc, type));

  db.prepare(
    `INSERT INTO copilot_messages (role, text, metrics_json) VALUES ('ai', ?, ?)`,
  ).run(
    "Good morning. Across your campaigns, several need attention today. Net profit is trending up. Want me to draft today's ops report?",
    JSON.stringify([
      { label: "Campaigns at risk", value: "3", tone: "bad" },
      { label: "Net profit (30d)", value: "$412.9k", tone: "good" },
    ]),
  );

  console.log(`Database seeded at ${DB_PATH}`);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  seedDatabase(process.argv.includes("--force"));
}
