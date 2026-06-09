// Carrier flagging risk scoring engine.
// Inputs: replies, unsubscribe rate, complaint volume per platform.
// Output: 0-100 risk score, level, contributing factors, recommendations.

import { campaigns, platforms, replies } from "./mockData";

export type RiskLevel = "low" | "moderate" | "high" | "critical";

export type PlatformRisk = {
  platformId: string;
  platformName: string;
  score: number;
  level: RiskLevel;
  unsubRate: number;
  stopCount: number;
  litigatorCount: number;
  complaintCount: number;
  factors: { label: string; weight: number; contribution: number }[];
  recommendations: string[];
};

export function levelFromScore(score: number): RiskLevel {
  if (score >= 75) return "critical";
  if (score >= 55) return "high";
  if (score >= 30) return "moderate";
  return "low";
}

export function levelTone(level: RiskLevel): "success" | "warning" | "destructive" {
  if (level === "low") return "success";
  if (level === "critical" || level === "high") return "destructive";
  return "warning";
}

// Distribute reply counts across platforms deterministically (mock allocation).
function allocateRepliesByPlatform() {
  const ids = platforms.map((p) => p.id);
  const buckets: Record<string, { stop: number; litigator: number; complaint: number }> = {};
  ids.forEach((id) => (buckets[id] = { stop: 0, litigator: 0, complaint: 0 }));
  replies.forEach((r, i) => {
    const id = ids[i % ids.length];
    if (r.classification === "stop") buckets[id].stop += 1;
    else if (r.classification === "litigator") buckets[id].litigator += 1;
    else if (r.classification === "other") buckets[id].complaint += 1;
  });
  // Bias the distribution: Attentive (overusing) skews higher.
  buckets["attentive"].stop += 6;
  buckets["attentive"].litigator += 1;
  buckets["attentive"].complaint += 3;
  buckets["klaviyo"].stop += 2;
  buckets["twilio"].stop += 3;
  return buckets;
}

export function computePlatformRisks(): PlatformRisk[] {
  const totalSends = campaigns.reduce((a, c) => a + c.sends, 0);
  const totalUnsubs = campaigns.reduce((a, c) => a + c.unsubs, 0);
  const overallUnsubRate = (totalUnsubs / Math.max(1, totalSends)) * 100;
  const buckets = allocateRepliesByPlatform();

  return platforms.map((p) => {
    const b = buckets[p.id];
    // Per-platform unsub rate proxy: scale by utilization.
    const utilization = p.dailyUsed / Math.max(1, p.dailyCap);
    const unsubRate = Math.max(0.4, overallUnsubRate * (0.7 + utilization * 0.6));

    // Weighted scoring (max 100).
    const unsubContribution = Math.min(40, (unsubRate / 4) * 40); // 4% unsub = max
    const litigatorContribution = Math.min(35, b.litigator * 15);
    const stopContribution = Math.min(15, b.stop * 1.2);
    const complaintContribution = Math.min(10, b.complaint * 1.5);

    const score = Math.round(
      unsubContribution + litigatorContribution + stopContribution + complaintContribution,
    );
    const level = levelFromScore(score);

    const recommendations: string[] = [];
    if (unsubRate > 2.5) recommendations.push("Reduce send frequency — unsub rate above 2.5% threshold.");
    if (b.litigator > 0) recommendations.push("Quarantine litigator numbers and append to suppression list.");
    if (utilization > 0.9) recommendations.push("Slow daily pacing — platform near cap signals carrier scrutiny.");
    if (b.stop > 5) recommendations.push("Refresh creative — STOP volume suggests message fatigue.");
    if (level === "low" && recommendations.length === 0) {
      recommendations.push("Maintain current cadence. Continue suppression hygiene.");
    }

    return {
      platformId: p.id,
      platformName: p.name,
      score,
      level,
      unsubRate: Number(unsubRate.toFixed(2)),
      stopCount: b.stop,
      litigatorCount: b.litigator,
      complaintCount: b.complaint,
      factors: [
        { label: "Unsubscribe rate", weight: 40, contribution: Math.round(unsubContribution) },
        { label: "Litigator replies", weight: 35, contribution: Math.round(litigatorContribution) },
        { label: "STOP volume", weight: 15, contribution: Math.round(stopContribution) },
        { label: "Complaint signals", weight: 10, contribution: Math.round(complaintContribution) },
      ],
      recommendations,
    };
  });
}

export function fleetRisk(risks: PlatformRisk[]) {
  const avg = Math.round(risks.reduce((a, r) => a + r.score, 0) / Math.max(1, risks.length));
  const worst = risks.reduce((a, r) => (r.score > a.score ? r : a), risks[0]);
  return { avg, level: levelFromScore(avg), worst };
}
