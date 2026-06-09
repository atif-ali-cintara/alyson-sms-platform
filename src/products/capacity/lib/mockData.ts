// Mock data sourced from the uploaded campaign reporting + reply sheets.

export type Campaign = {
  id: string;
  name: string;
  date: string;
  audience: string;
  sends: number;
  delivered: number;
  bounces: number;
  unsubs: number;
  clicks: number;
  leads: number;
  revenue: number;
  cost: number;
};

export const campaigns: Campaign[] = [
  { id: "CCTX00001336", name: "CCTX00001336", date: "Mar 31", audience: "Power Group", sends: 19385, delivered: 16943, bounces: 2442, unsubs: 1840, clicks: 389, leads: 99, revenue: 1223.49, cost: 165.07 },
  { id: "CCTX00001337", name: "CCTX00001337", date: "Apr 01", audience: "Power Group", sends: 18967, delivered: 16228, bounces: 2739, unsubs: 1544, clicks: 1272, leads: 81, revenue: 954.06, cost: 161.33 },
  { id: "CCTX00001338", name: "CCTX00001338", date: "Apr 02", audience: "Power Group", sends: 19012, delivered: 16631, bounces: 2381, unsubs: 1281, clicks: 1580, leads: 155, revenue: 1567.83, cost: 161.62 },
  { id: "CCTX00001339", name: "CCTX00001339", date: "Apr 03", audience: "Power Group", sends: 16005, delivered: 13951, bounces: 2054, unsubs: 926, clicks: 1330, leads: 117, revenue: 746.23, cost: 136.06 },
  { id: "CCTX00001340", name: "CCTX00001340", date: "Apr 04", audience: "Power Group", sends: 19102, delivered: 16610, bounces: 2492, unsubs: 1172, clicks: 1691, leads: 161, revenue: 4414.78, cost: 162.39 },
  { id: "CCTX00001407", name: "CCTX00001407", date: "May 06", audience: "Reactivation", sends: 17480, delivered: 15102, bounces: 2378, unsubs: 1090, clicks: 1455, leads: 138, revenue: 2210.5, cost: 148.58 },
];

export type Carrier = "Twilio" | "Sinch" | "Bandwidth" | "Infobip" | "Aggregator Pool";

export type Platform = {
  id: string;
  name: string;
  carrier: Carrier;
  carrierNote?: string;
  dailyCap: number;
  dailyUsed: number;
  monthlyCap: number;
  monthlyUsed: number;
  status: "healthy" | "idle" | "over";
  cpm: number;
};

export const platforms: Platform[] = [
  { id: "klaviyo", name: "Klaviyo", carrier: "Twilio", carrierNote: "Routes via Twilio short codes + 10DLC", dailyCap: 25000, dailyUsed: 19102, monthlyCap: 600000, monthlyUsed: 412300, status: "healthy", cpm: 9.78 },
  { id: "attentive", name: "Attentive", carrier: "Aggregator Pool", carrierNote: "Direct carrier relationships (T-Mobile, AT&T, Verizon)", dailyCap: 20000, dailyUsed: 18120, monthlyCap: 500000, monthlyUsed: 478000, status: "over", cpm: 11.42 },
  { id: "postscript", name: "Postscript", carrier: "Bandwidth", carrierNote: "Uses Bandwidth for 10DLC throughput", dailyCap: 15000, dailyUsed: 4200, monthlyCap: 350000, monthlyUsed: 92500, status: "idle", cpm: 8.91 },
  { id: "twilio", name: "Twilio Direct", carrier: "Twilio", carrierNote: "First-party Twilio Programmable Messaging", dailyCap: 30000, dailyUsed: 22500, monthlyCap: 750000, monthlyUsed: 510400, status: "healthy", cpm: 7.62 },
  { id: "messagemedia", name: "MessageMedia", carrier: "Sinch", carrierNote: "Acquired by Sinch — routes via Sinch global network", dailyCap: 18000, dailyUsed: 9200, monthlyCap: 450000, monthlyUsed: 188000, status: "healthy", cpm: 8.34 },
  { id: "brevo", name: "Brevo", carrier: "Infobip", carrierNote: "Uses Infobip for international SMS routes", dailyCap: 12000, dailyUsed: 0, monthlyCap: 300000, monthlyUsed: 24000, status: "idle", cpm: 10.05 },
];

export type Reply = {
  phone: string;
  body: string;
  date: string;
  classification: "stop" | "interested" | "litigator" | "other";
  reason?: string;
};

export const replies: Reply[] = [
  { phone: "+19894139278", body: "STOP", date: "Apr 13", classification: "stop" },
  { phone: "+17138342087", body: "How much?", date: "Apr 13", classification: "interested", reason: "Pricing intent" },
  { phone: "+18653687550", body: "My property is for sale… 9.5 acres, $1million.", date: "Apr 13", classification: "interested", reason: "Listing intent" },
  { phone: "+18328303939", body: "Please send me approval letter.", date: "Apr 07", classification: "interested", reason: "Asking for offer doc" },
  { phone: "+19285160790", body: "Thanks but I am not ready yet to sell.", date: "Apr 07", classification: "other" },
  { phone: "+14844315253", body: "Who is this. What company?", date: "Apr 02", classification: "other" },
  { phone: "+13049560836", body: "If the buyer is interested, set a date you come and see it.", date: "Apr 02", classification: "interested", reason: "Open to visit" },
  { phone: "+15558881212", body: "I will sue you for spamming me. This is illegal under TCPA.", date: "Apr 11", classification: "litigator", reason: "TCPA legal threat" },
  { phone: "+15554440099", body: "Stop contacting me or I'll get my attorney involved.", date: "Apr 09", classification: "litigator", reason: "Attorney mention" },
];

export const sendsByDay = [
  14000, 15800, 17200, 16400, 19385, 18967, 19012, 16005, 19102, 17480, 18900, 19500, 20100, 19800,
];

export const deliveryRateSeries = [96.1, 95.4, 94.8, 95.6, 87.4, 85.6, 87.5, 87.2, 87.0, 86.4, 88.1, 89.0, 89.4, 90.1];
export const optoutSeries = [0.9, 1.1, 1.2, 1.4, 10.9, 9.5, 7.7, 6.6, 7.1, 6.2, 5.8, 5.4, 4.9, 4.2];
export const cpmSeries = [9.5, 9.6, 9.7, 9.7, 9.74, 9.94, 9.72, 9.75, 9.78, 9.5, 9.4, 9.3, 9.2, 9.1];
export const cplSeries = [1.4, 1.5, 1.6, 1.5, 1.67, 1.99, 1.04, 1.16, 1.01, 1.07, 1.05, 1.0, 0.95, 0.92];
