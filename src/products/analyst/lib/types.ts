export type Status = "Healthy" | "Warning" | "Critical" | "Paused" | "Active" | "Warming" | "At Risk";
export type RiskLevel = "Low" | "Medium" | "High";
export type ComplianceStatus = "Safe" | "Warning" | "Critical" | "Approved" | "Needs Review" | "Blocked";

export type Campaign = {
  id: string;
  name: string;
  client: string;
  vertical: string;
  platform: string;
  phoneNumber: string;
  status: "Healthy" | "Warning" | "Critical";
  profitable: boolean;
  compliant: boolean;
  messagesSent: number;
  delivered: number;
  deliveryRate: number;
  ctr: number;
  conversionRate: number;
  stopRate: number;
  netProfit: number;
  performanceScore: number;
  complianceScore: number;
  recommendedAction: string;
  riskLevel: RiskLevel;
  sends: SendBreakdown[];
};

export type SendBreakdown = {
  sendNumber: number;
  date: string;
  uploaded: number;
  attempted: number;
  delivered: number;
  clicks: number;
  replies: number;
  positiveReplies: number;
  qualifiedLeads: number;
  revenue: number;
  netProfit: number;
  stops: number;
};

export type PhoneNumber = {
  id: string;
  number: string;
  type: "10DLC" | "Toll-Free" | "Short Code" | "Other";
  status: "Active" | "Warming" | "Paused" | "At Risk";
  reputation: number;
  deliveryRate: number;
  ctr: number;
  stopRate: number;
  complaintRate: number;
  recentVolume: number;
  totalVolume: number;
  overuse: boolean;
  warmupPct: number;
  recommendedAction: string;
};

export type Platform = {
  id: string;
  name: string;
  deliveryRate: number;
  costPerMsg: number;
  compliancePerf: number;
  profitability: number;
  risk: RiskLevel;
  alerts: number;
  bestVerticals: string[];
  bestAudiences: string[];
};

export type Creative = {
  id: string;
  copy: string;
  theme: string;
  ctr: number;
  replyRate: number;
  conversionRate: number;
  stopRate: number;
  riskScore: number;
  complianceScore: number;
  length: number;
  flags: string[];
  aiCritique: string;
  suggestion: string;
};

export type Recommendation = {
  id: string;
  title: string;
  type:
    | "Pause Campaign"
    | "Continue Campaign"
    | "Rotate Phone Number"
    | "Pause Phone Number"
    | "Change Platform"
    | "Change Creative"
    | "Review Compliance"
    | "Watch Carrier Filtering"
    | "Reduce Send Volume"
    | "Run A/B Creative Test";
  confidence: number;
  expectedImpact: string;
  risk: RiskLevel;
  explanation: string;
  metrics: { label: string; value: string; tone?: "good" | "bad" | "neutral" }[];
  status: "Pending" | "Approved" | "Rejected" | "Review";
  target: string;
};

export type OverviewData = {
  kpis: {
    messagesSent: number;
    messagesSentDelta: number;
    deliveryRate: number;
    deliveryRateDelta: number;
    ctr: number;
    ctrDelta: number;
    conversionRate: number;
    conversionRateDelta: number;
    stopRate: number;
    stopRateDelta: number;
    netProfit: number;
    netProfitDelta: number;
    campaignHealth: number;
    complianceRisk: number;
  };
  trend: { day: number; date: string; delivery: number; ctr: number; conversion: number; stop: number; profit: number }[];
  aiSummary: string;
  campaigns: Campaign[];
  phoneNumbers: PhoneNumber[];
  platformList: Platform[];
};
