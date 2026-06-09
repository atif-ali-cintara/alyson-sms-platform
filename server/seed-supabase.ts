import { config } from "dotenv";
import { getSupabase } from "./supabase.js";

config();

const verticals = ["Auto", "Solar", "Insurance", "Home Services", "Healthcare", "Retail", "Fintech"];
const clientNames = ["Northstar Auto", "Helios Solar", "BlueShield Co", "FixIt Pros", "MedReach", "Ravello Retail", "Cashflow Fintech"];
const platformNames = ["Twilio", "Bandwidth", "Sinch", "TextGrid", "Telnyx"];

function rng(seed: number) {
  let s = seed;
  return () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
}

export async function seedSupabase() {
  const sb = getSupabase();

  const { count } = await sb.from("campaigns").select("*", { count: "exact", head: true });
  if ((count ?? 0) > 0) {
    console.log("Supabase already seeded, skipping.");
    return;
  }

  const clients = clientNames.map((name, i) => ({
    client_name: name,
    vertical: verticals[i % verticals.length],
    account_status: "active",
    revenue_target: 50000 + i * 12000,
  }));
  await sb.from("clients").insert(clients);

  const platforms = platformNames.map((name, i) => {
    const r = rng(i * 23 + 1);
    return {
      platform_name: name,
      status: "active",
      cost_per_sms: 0.008 + r() * 0.012,
      avg_delivery_rate: 90 + r() * 8,
      avg_stop_rate: 0.8 + r() * 2,
      avg_compliance_score: 70 + r() * 28,
      avg_profitability: Math.round((r() - 0.2) * 100),
      risk_level: r() > 0.7 ? "high" : r() > 0.4 ? "medium" : "low",
      best_verticals: verticals.slice(i % 4, (i % 4) + 2).join(","),
      best_audience_types: ["Lookalike", "Re-engagement"].join(","),
    };
  });
  await sb.from("platforms").insert(platforms);

  const creativeRows = [
    { creative_name: "Quote-ready A", message_body: "Hi {first_name}, your custom auto quote is ready. Save up to 32% — view: alyson.io/q/8a2 Reply STOP to opt out.", theme: "Quote-ready", risk_score: 18, compliance_score: 92, avg_ctr: 7.4, avg_stop_rate: 0.9, has_stop_language: true },
    { creative_name: "Urgency B", message_body: "URGENT: ACT NOW! Final hours to claim your $500 reward! Click >> alyson.io/r/3b", theme: "Urgency", risk_score: 86, compliance_score: 38, avg_ctr: 9.1, avg_stop_rate: 4.7, has_stop_language: false, is_aggressive_copy: true },
    { creative_name: "Solar local", message_body: "Hi {first_name} — solar savings near {city}? Free 60-sec estimate: alyson.io/s/12 STOP to end.", theme: "Local-personalized", risk_score: 24, compliance_score: 88, avg_ctr: 6.2, avg_stop_rate: 1.1, has_stop_language: true },
    { creative_name: "Vague follow-up", message_body: "We've been trying to reach you. Click here now: alyson.io/x/9 — last chance", theme: "Vague follow-up", risk_score: 71, compliance_score: 52, avg_ctr: 4.0, avg_stop_rate: 3.2, has_stop_language: false },
  ];
  await sb.from("creatives").insert(
    creativeRows.map((c) => ({
      ...c,
      message_length_chars: c.message_body.length,
      avg_conversion_rate: 2.0,
      ai_critique: "Seeded creative.",
      suggested_variant: "Test variant with personalization.",
    })),
  );

  const phones = Array.from({ length: 12 }, (_, i) => {
    const r = rng(i * 11 + 7);
    const stopRate = 0.3 + r() * 4;
    return {
      phone_number: `+120${200 + i}${100 + i}${4000 + i * 13}`,
      number_type: i < 6 ? "10DLC" : i < 9 ? "toll_free" : "short_code",
      platform_id: (i % 5) + 1,
      status: stopRate > 3 ? "at_risk" : i < 2 ? "warming" : "active",
      reputation_score: stopRate > 3 ? 40 : 85,
      current_stop_rate: stopRate,
      current_delivery_rate: 92,
      current_ctr: 5,
      total_sends_lifetime: 1000000,
      total_sends_last_30_days: 50000,
      recommended_action: "Continue",
    };
  });
  await sb.from("phone_numbers").insert(phones);

  for (let i = 0; i < 14; i++) {
    const r = rng(i * 17 + 3);
    const id = `c_${i + 1}`;
    const code = `${["ACQ", "RET", "WIN", "UPS"][i % 4]}-${200 + i}`;
    const stopRate = 0.4 + r() * 4;
    await sb.from("campaigns").insert({
      campaign_id: id,
      campaign_name: code,
      client_id: (i % clientNames.length) + 1,
      vertical: verticals[i % verticals.length],
      platform_id: (i % 5) + 1,
      phone_number_id: (i % 12) + 1,
      status: stopRate > 3 ? "at_risk" : stopRate > 1.8 ? "warning" : "active",
      performance_score: 60 + r() * 38,
      compliance_score: 80,
      audience: `Segment ${i + 1}`,
      landing_page: `https://alyson.io/c/${code}`,
    });

    for (let s = 0; s < 4; s++) {
      const sent = Math.floor(20000 + r() * 80000);
      const del = Math.floor(sent * 0.92);
      await sb.from("campaign_sends").insert({
        campaign_id: id,
        send_number: s + 1,
        creative_id: (s % 4) + 1,
        platform_id: (i % 5) + 1,
        sent_at: new Date(Date.now() - (10 - s * 2) * 86400000).toISOString(),
        sends: sent,
        delivered: del,
        delivery_rate: del / sent,
        klaviyo_clicks: Math.floor(del * 0.05),
        leads: Math.floor(del * 0.01),
        revenue: Math.floor(del * 0.01 * 120),
        cost: sent * 0.012,
        net_profit: Math.floor(del * 0.01 * 120 - sent * 0.012),
        unsubscribes: Math.floor(del * 0.01),
      });
    }
  }

  await sb.from("ai_recommendations").insert([
    { recommendation_type: "pause_campaign", recommendation_title: "Pause campaign ACQ-200", campaign_id: "c_1", confidence_score: 94, risk_level: "high", status: "pending", supporting_metrics: [{ label: "STOP", value: "4.1%", tone: "bad" }] },
    { recommendation_type: "continue_campaign", recommendation_title: "Continue WIN-202", campaign_id: "c_3", confidence_score: 96, risk_level: "low", status: "pending", supporting_metrics: [] },
  ]);

  await sb.from("compliance_check_results").insert({
    campaign_id: "c_1",
    creative_id: 2,
    stop_rate_risk: "medium",
    carrier_filtering_risk: "high",
    overall_status: "warning",
    can_send: "needs_review",
    required_fixes: ["Consent QA flagged.", "Creative B missing STOP language."],
  });

  const settings = {
    stopRateWarning: "1.8",
    stopRateCritical: "2.5",
    deliveryFloor: "88",
    requireApproval: "true",
  };
  await sb.from("app_settings").upsert(Object.entries(settings).map(([key, value]) => ({ key, value })));

  await sb.from("reports").insert([
    { title: "Daily performance report", description: "Yesterday deliveries and revenue.", report_type: "daily" },
    { title: "Campaign summary report", description: "Send-by-send funnel.", report_type: "campaign" },
  ]);

  console.log("Supabase seeded successfully.");
}

if (import.meta.url === `file://${process.argv[1]}`) {
  seedSupabase().catch(console.error);
}
