export type CampaignStatus =
  | "Draft" | "Uploaded" | "Cleaning" | "Cleaned" | "Enriching" | "Enriched"
  | "Creative Ready" | "Ready to Schedule" | "Scheduled" | "Sent" | "Completed" | "Failed";

export type Campaign = {
  id: string;
  name: string;
  dropId: string;
  platform: "Klaviyo";
  source: string;
  campaign: string;
  medium: string;
  offer: string;
  sendNumber: 1 | 2 | 3 | 4;
  sequenceId: string;
  status: CampaignStatus;
  scheduledAt: string;
  createdAt: string;
  totalUploaded: number;
  totalValid: number;
  totalSuppressed: number;
  totalSendable: number;
  // KPIs
  sends: number; delivered: number; bounces: number; unsubscribes: number;
  klaviyoClicks: number; gaClicks: number; leads: number; revenue: number; cost: number;
};

export const campaigns: Campaign[] = [
  mk("CCTX-1289 · Roof Repair", "cctx00001289", "Scheduled", 5230, 4980, 210, 4980, 4980, 4720, 38, 41, 712, 689, 142, 18420, 612, 1, "seq-roof-01"),
  mk("CCTX-1290 · Solar Quote", "cctx00001290", "Sent", 5012, 4830, 168, 4830, 4830, 4602, 26, 33, 654, 612, 128, 16210, 588, 2, "seq-solar-02"),
  mk("CCTX-1291 · HVAC Tune-up", "cctx00001291", "Completed", 4880, 4612, 152, 4612, 4612, 4399, 21, 28, 581, 540, 119, 14820, 562, 4, "seq-hvac-04"),
  mk("CCTX-1292 · Window Reno", "cctx00001292", "Ready to Schedule", 5189, 4921, 188, 4921, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, "seq-window-01"),
  mk("CCTX-1293 · Bath Remodel", "cctx00001293", "Enriched", 5320, 5040, 196, 5040, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, "seq-bath-01"),
  mk("CCTX-1287 · Solar Quote", "cctx00001287", "Sent", 4950, 4720, 154, 4720, 4720, 4488, 22, 31, 612, 588, 124, 15440, 562, 1, "seq-solar-02"),
  mk("CCTX-1288 · Roof Repair", "cctx00001288", "Scheduled", 5104, 4865, 178, 4865, 0, 0, 0, 0, 0, 0, 0, 0, 0, 2, "seq-roof-01"),
];

function mk(
  name: string, dropId: string, status: CampaignStatus,
  uploaded: number, valid: number, suppressed: number, sendable: number,
  sends: number, delivered: number, bounces: number, unsubscribes: number,
  klaviyoClicks: number, gaClicks: number, leads: number, revenue: number, cost: number,
  sendNumber: 1 | 2 | 3 | 4, sequenceId: string,
): Campaign {
  return {
    id: dropId,
    name, dropId, platform: "Klaviyo",
    source: "internal", campaign: name.split("·")[1]?.trim() ?? name, medium: "sms",
    offer: name.split("·")[1]?.trim() ?? "Offer",
    sendNumber, sequenceId, status,
    scheduledAt: "2026-05-12 10:00 PT",
    createdAt: "2026-05-04",
    totalUploaded: uploaded, totalValid: valid, totalSuppressed: suppressed, totalSendable: sendable,
    sends, delivered, bounces, unsubscribes, klaviyoClicks, gaClicks, leads, revenue, cost,
  };
}

export type Sequence = {
  id: string;
  name: string;
  source: string; campaign: string; medium: string;
  status: "Active" | "Resting" | "Completed";
  sends: { number: 1 | 2 | 3 | 4; dropId: string; status: "Pending" | "Scheduled" | "Sent" | "Completed"; scheduledAt: string; remaining: number; leadsRemoved: number; unsubsRemoved: number }[];
  restUntil?: string;
};

export const sequences: Sequence[] = [
  {
    id: "seq-roof-01", name: "Roof Repair · Q2 wave", source: "internal", campaign: "Roof Repair", medium: "sms", status: "Active",
    sends: [
      { number: 1, dropId: "cctx00001289", status: "Sent", scheduledAt: "2026-04-28", remaining: 4720, leadsRemoved: 142, unsubsRemoved: 41 },
      { number: 2, dropId: "cctx00001288", status: "Scheduled", scheduledAt: "2026-05-05", remaining: 4537, leadsRemoved: 0, unsubsRemoved: 0 },
      { number: 3, dropId: "—", status: "Pending", scheduledAt: "2026-05-12", remaining: 4537, leadsRemoved: 0, unsubsRemoved: 0 },
      { number: 4, dropId: "—", status: "Pending", scheduledAt: "2026-05-19", remaining: 4537, leadsRemoved: 0, unsubsRemoved: 0 },
    ],
  },
  {
    id: "seq-solar-02", name: "Solar Quote · spring blast", source: "internal", campaign: "Solar Quote", medium: "sms", status: "Resting",
    restUntil: "2026-06-02",
    sends: [
      { number: 1, dropId: "cctx00001287", status: "Completed", scheduledAt: "2026-04-07", remaining: 4488, leadsRemoved: 124, unsubsRemoved: 31 },
      { number: 2, dropId: "cctx00001290", status: "Completed", scheduledAt: "2026-04-14", remaining: 4333, leadsRemoved: 128, unsubsRemoved: 33 },
      { number: 3, dropId: "cctx00001291", status: "Completed", scheduledAt: "2026-04-21", remaining: 4185, leadsRemoved: 119, unsubsRemoved: 28 },
      { number: 4, dropId: "cctx00001294", status: "Completed", scheduledAt: "2026-04-28", remaining: 4038, leadsRemoved: 117, unsubsRemoved: 26 },
    ],
  },
];

export const audience = Array.from({ length: 24 }).map((_, i) => ({
  id: `aud_${String(i + 1).padStart(4, "0")}`,
  phone: `+1${(2025550100 + i).toString()}`,
  email: `lead${i + 1}@example.com`,
  fname: ["Jordan","Avery","Casey","Riley","Quinn","Sage","Reese","Drew"][i % 8],
  lname: ["Carter","Mitchell","Reyes","Bennett","Gomez","Patel","Nguyen","Walsh"][i % 8],
  state: ["CA","TX","FL","NY","WA","CO","IL","GA"][i % 8],
  city: ["San Diego","Austin","Tampa","Brooklyn","Seattle","Denver","Chicago","Atlanta"][i % 8],
  zip: ["92101","78701","33602","11201","98101","80202","60601","30303"][i % 8],
  source: "internal", campaign: ["Roof Repair","Solar Quote","HVAC Tune-up","Window Reno"][i % 4], medium: "sms",
  dropId: `cctx0000${1280 + (i % 12)}`,
  lifecycle: (["new","send_1_done","send_2_done","resting","eligible_again","converted_lead","unsubscribed","invalid_phone"] as const)[i % 8],
  suppression: (["none","none","none","blacklisted","none","none","unsubscribed","invalid_phone"] as const)[i % 8],
  validation: (["validated","pending","validated","skipped","validated","failed","validated","validated"] as const)[i % 8],
  platform: "Klaviyo" as const,
  lastSentAt: "2026-04-28",
}));

export const suppression = [
  { phone: "+12025550199", reason: "blacklisted", source: "Blacklist Alliance", status: "active", date: "2026-04-22", drop: "cctx00001284" },
  { phone: "+12025550103", reason: "unsubscribed", source: "Klaviyo STOP", status: "active", date: "2026-04-19", drop: "cctx00001282" },
  { phone: "+12025550140", reason: "converted_lead", source: "GA conversion", status: "active", date: "2026-04-18", drop: "cctx00001281" },
  { phone: "+12025550155", reason: "invalid_phone", source: "Phone validator", status: "active", date: "2026-04-15", drop: "cctx00001280" },
  { phone: "+12025550111", reason: "bounce", source: "Klaviyo", status: "active", date: "2026-04-12", drop: "cctx00001279" },
  { phone: "+12025550162", reason: "manual", source: "Admin", status: "active", date: "2026-04-09", drop: "cctx00001277" },
];

export const platforms = [
  { name: "Klaviyo", status: "Inactive", apiKey: "", senderId: "", listId: "", lastTested: "Not connected — SMS send stubbed", isDefault: true },
  { name: "Sinch", status: "Inactive", apiKey: "", senderId: "", listId: "", lastTested: "—", isDefault: false },
  { name: "Other SMS Platform", status: "Inactive", apiKey: "", senderId: "", listId: "", lastTested: "—", isDefault: false },
];

export const apiSettings = [
  { name: "Blacklist Alliance API", status: "placeholder", note: "Bulk suppression lookup — HTTP POST matches n8n node.", endpoint: "https://api.blacklistalliance.net/bulklookup" , last: "—" },
  { name: "Validator API", status: "placeholder", note: "Palisade batch validate endpoint used after affiliate URL generation.", endpoint: "https://api.palisade.ai/checkout/prepop/v2/validate/batch" , last: "—" },
  { name: "Creative Generator API", status: "placeholder", note: "Generates per-drop creatives with dynamic variables", endpoint: "https://internal.creative/api/", last: "—" },
  { name: "Klaviyo API", status: "placeholder", note: "Paused until working keys exist — lists + SMS campaigns not invoked.", endpoint: "https://a.klaviyo.com/api/", last: "—" },
  { name: "Athena Import API / Query Connector", status: "future", note: "Pull audience cohorts directly from Athena", endpoint: "—", last: "—" },
  { name: "Reply Sync API", status: "future", note: "Pull replies into a unified inbox", endpoint: "—", last: "—" },
  { name: "Lead/Conversion Sync API", status: "future", note: "Push lead/conversion events back into the audience", endpoint: "—", last: "—" },
];

export const roadmap = [
  "Athena audience import",
  "Google Sheets import",
  "Intelligent platform routing",
  "Multi-platform splitting",
  "Sinch integration",
  "Replies inbox",
  "AI reply classification",
  "Automated lead classification",
  "Performance-based routing by platform/state/source",
  "Global user auth and permissions",
  "Audit logs",
  "Advanced state-level compliance rules",
  "Real Blacklist Alliance integration",
  "Real Validator API integration",
  "Real Creative API integration",
  "Automated next-sequence creation",
  "Handle audience members reappearing during rest period",
];

export function statusTone(s: CampaignStatus): "neutral" | "primary" | "success" | "warning" | "destructive" {
  if (s === "Sent" || s === "Completed") return "success";
  if (s === "Scheduled" || s === "Ready to Schedule") return "primary";
  if (s === "Failed") return "destructive";
  if (s === "Draft") return "neutral";
  return "warning";
}
