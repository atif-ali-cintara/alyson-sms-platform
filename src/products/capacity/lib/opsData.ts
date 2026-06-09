// Mock data for Projects & Tasks, Carrier Agreements, and Suspension Logs.
// Suspension logs are derived from the uploaded compliance/log PDFs
// (Brevo Ardexa, Klaviyo Ardexa, Klaviyo RevX).

export type TaskPriority = "low" | "medium" | "high" | "urgent";
export type TaskStatus = "todo" | "in_progress" | "blocked" | "done";
export type TaskSource = "ai" | "manual";

export type Task = {
  id: string;
  title: string;
  description: string;
  assignee: string;
  startDate: string;
  dueDate: string;
  priority: TaskPriority;
  status: TaskStatus;
  source: TaskSource;
  relatedTo?: string;
  trigger?: string;
};

export const tasks: Task[] = [
  {
    id: "T-1042",
    title: "Reduce unsubscribe rate on Attentive",
    description:
      "Unsub rate on Attentive is 3.1% (KPI < 2.5%). Tighten audience targeting on Power Group, suppress recent quiz traffic <7 days, and A/B test softer opener copy.",
    assignee: "Khalid M.",
    startDate: "2026-06-06",
    dueDate: "2026-06-10",
    priority: "high",
    status: "in_progress",
    source: "ai",
    relatedTo: "Attentive",
    trigger: "Unsub rate 3.1% > KPI 2.5%",
  },
  {
    id: "T-1041",
    title: "Monitor Brevo (Ardexa) — re-validation in progress",
    description:
      "Account suspended 05/18. Re-validation evidence sent 05/25 (opt-in URLs, screenshots, sample SMS, Segment consent log). Watch inbox daily for Brevo response.",
    assignee: "Compliance Ops",
    startDate: "2026-05-25",
    dueDate: "2026-06-09",
    priority: "urgent",
    status: "in_progress",
    source: "ai",
    relatedTo: "Brevo · Ardexa",
    trigger: "Platform suspended — risk of permanent ban",
  },
  {
    id: "T-1040",
    title: "Investigate 2 litigator replies (TCPA threats)",
    description:
      "Two inbound replies in last 48h with attorney/TCPA language. Suppress numbers, pull originating drop + UTM, and export audit packet for legal.",
    assignee: "Legal Review",
    startDate: "2026-06-05",
    dueDate: "2026-06-08",
    priority: "urgent",
    status: "todo",
    source: "ai",
    relatedTo: "Compliance",
    trigger: "Litigator keywords detected",
  },
  {
    id: "T-1039",
    title: "Postscript is idle — reallocate 10k sends/day",
    description:
      "Postscript at 28% daily utilization while Attentive is over cap. Shift Reactivation audience to Postscript for tomorrow's drop.",
    assignee: "RevX Ops",
    startDate: "2026-06-07",
    dueDate: "2026-06-08",
    priority: "medium",
    status: "todo",
    source: "ai",
    relatedTo: "Postscript",
    trigger: "Idle platform detected",
  },
  {
    id: "T-1038",
    title: "Renew 10DLC campaign brief for RevX brand",
    description:
      "Current 10DLC campaign approval expires end of month. Refresh sample messages and resubmit through Twilio TCR.",
    assignee: "Khalid M.",
    startDate: "2026-06-01",
    dueDate: "2026-06-20",
    priority: "medium",
    status: "todo",
    source: "manual",
    relatedTo: "Twilio · RevX",
  },
  {
    id: "T-1037",
    title: "Weekly capacity report to leadership",
    description: "Compile AI capacity report + send Friday EOD.",
    assignee: "RevX Ops",
    startDate: "2026-06-02",
    dueDate: "2026-06-06",
    priority: "low",
    status: "done",
    source: "manual",
  },
];

// ----- Campaign-Carrier Agreements -----

export type AgreementType = "10DLC" | "TFN";
export type AgreementStatus =
  | "active"
  | "pending"
  | "rejected"
  | "expired"
  | "draft";

export type Agreement = {
  id: string;
  platform: string;
  brand: string;
  type: AgreementType;
  useCase: string;
  campaignId?: string;
  submitted: string;
  updated: string;
  status: AgreementStatus;
  throughput: string;
  notes: string;
};

export const agreements: Agreement[] = [
  {
    id: "TCR-88421",
    platform: "Twilio",
    brand: "RevX",
    type: "10DLC",
    useCase: "Marketing — Real Estate Lead Gen",
    campaignId: "CMP-RX-001",
    submitted: "2026-02-14",
    updated: "2026-02-28",
    status: "active",
    throughput: "T-Mobile 75 MPS · AT&T 60 MPS",
    notes: "Renewal due 2026-06-30. Sample messages on file.",
  },
  {
    id: "TCR-88599",
    platform: "Twilio",
    brand: "Ardexa",
    type: "10DLC",
    useCase: "Marketing — Cash Offers",
    campaignId: "CMP-AX-002",
    submitted: "2026-04-02",
    updated: "2026-04-22",
    status: "pending",
    throughput: "Awaiting carrier vetting",
    notes: "TCR brand verified; campaign vetting in review with The Campaign Registry.",
  },
  {
    id: "TFN-44012",
    platform: "Bandwidth",
    brand: "RevX",
    type: "TFN",
    useCase: "Conversational — Lead Follow-up",
    submitted: "2025-12-10",
    updated: "2026-01-04",
    status: "active",
    throughput: "Toll-Free verified · 3 MPS",
    notes: "Somos toll-free verification approved.",
  },
  {
    id: "TFN-44310",
    platform: "Bandwidth",
    brand: "Ardexa",
    type: "TFN",
    useCase: "Conversational — Cash Offer Confirmations",
    submitted: "2026-03-18",
    updated: "2026-04-01",
    status: "rejected",
    throughput: "Unverified — sending throttled",
    notes:
      "Rejected for insufficient opt-in proof. Resubmit with consent screenshots + sample SMS.",
  },
  {
    id: "TCR-89010",
    platform: "Klaviyo",
    brand: "RevX",
    type: "10DLC",
    useCase: "Marketing — Reactivation",
    campaignId: "CMP-RX-003",
    submitted: "2026-05-01",
    updated: "2026-05-12",
    status: "active",
    throughput: "Aggregator pooled",
    notes: "Provisioned via Klaviyo SMS onboarding.",
  },
  {
    id: "TCR-89121",
    platform: "Attentive",
    brand: "RevX",
    type: "10DLC",
    useCase: "Marketing — Power Group",
    campaignId: "CMP-RX-004",
    submitted: "2026-05-20",
    updated: "2026-06-01",
    status: "pending",
    throughput: "Awaiting approval",
    notes: "High-volume campaign — extended carrier review.",
  },
  {
    id: "TCR-87990",
    platform: "Postscript",
    brand: "Ardexa",
    type: "10DLC",
    useCase: "Marketing — Property Offers",
    submitted: "2025-11-22",
    updated: "2026-05-30",
    status: "expired",
    throughput: "—",
    notes: "Campaign expired. Submit refresh to re-enable sends.",
  },
];

// ----- Suspension Logs (from uploaded PDFs) -----

export type LogEvent = {
  date: string;
  actor: "platform" | "us";
  title: string;
  body: string;
};

export type SuspensionLog = {
  id: string;
  platform: string;
  brand: string;
  issueType:
    | "Account Suspension"
    | "Re-validation Request"
    | "Carrier Complaint"
    | "Opt-in Proof Required";
  opened: string;
  updated: string;
  status: "open" | "awaiting_us" | "awaiting_platform" | "resolved";
  summary: string;
  requested: string[];
  provided: string[];
  events: LogEvent[];
  sourceDoc: string;
};

export const suspensionLogs: SuspensionLog[] = [
  {
    id: "SUS-2026-051",
    platform: "Brevo",
    brand: "Ardexa",
    issueType: "Account Suspension",
    opened: "2026-05-18",
    updated: "2026-05-25",
    status: "awaiting_platform",
    summary:
      "Brevo suspended SMS sending after campaign metrics fell outside industry standards. Requested opt-in collection details + consent proof.",
    requested: [
      "How contacts were collected",
      "How SMS consent was obtained",
      "Opt-in form URLs & screenshots",
      "Sample SMS content",
      "Proof that consent is logged (timestamp / source / record)",
    ],
    provided: [
      "Lead flow description (500k+ monthly site visits, form/quiz opt-in)",
      "Form URL: https://www.trustedpropertyoffers.com/",
      "Screenshot of SMS consent checkbox",
      "Sample SMS: 'Hi #fname#, I wanted to update you on a potential buyer for #address_line_1#... Text STOP to opt-out.'",
      "Segment consent_given event payload with timestamp + UTM lineage",
    ],
    events: [
      {
        date: "2026-05-18",
        actor: "platform",
        title: "Suspension notice from Brevo Team",
        body: "Recent SMS campaigns generated metrics that do not align with industry standards. Sending suspended pending review.",
      },
      {
        date: "2026-05-18",
        actor: "us",
        title: "Initial response sent",
        body: "Described lead collection flow and SMS consent at form submission. Brand: Trusted Property Offers. Identity: Ardexa AI.",
      },
      {
        date: "2026-05-25",
        actor: "platform",
        title: "Geppetto (Brevo AI agent) requested proof",
        body: "Written description is not enough. Requested form URLs, consent checkbox screenshots, sample SMS, and logged consent record.",
      },
      {
        date: "2026-05-25",
        actor: "us",
        title: "Evidence package submitted",
        body: "Provided form URL, consent checkbox screenshot, sample SMS, and Segment consent_given event payload.",
      },
    ],
    sourceDoc: "Brevo_Ardexa_Compliance.pdf",
  },
  {
    id: "SUS-2026-048",
    platform: "Klaviyo",
    brand: "Ardexa",
    issueType: "Opt-in Proof Required",
    opened: "2026-05-02",
    updated: "2026-05-30",
    status: "awaiting_us",
    summary:
      "Klaviyo flagged Ardexa sending list for elevated unsubscribe rate. Asked us to verify consent capture on the Trusted Property Offers funnel.",
    requested: [
      "Opt-in funnel screenshots",
      "Consent disclosure language",
      "List hygiene plan",
    ],
    provided: [
      "Quiz flow screenshots (steps 1–4)",
      "Consent disclosure copy",
      "List hygiene SOP draft",
    ],
    events: [
      {
        date: "2026-05-02",
        actor: "platform",
        title: "Klaviyo compliance ticket opened",
        body: "Unsub rate above platform threshold. Requested proof of opt-in.",
      },
      {
        date: "2026-05-10",
        actor: "us",
        title: "Funnel screenshots submitted",
        body: "Sent quiz-flow screenshots and consent copy.",
      },
      {
        date: "2026-05-30",
        actor: "platform",
        title: "Additional cleanup requested",
        body: "Asked for documented list hygiene SOP before lifting throttle.",
      },
    ],
    sourceDoc: "Klaviyo_Ardexa_Compliance.pdf",
  },
  {
    id: "SUS-2026-039",
    platform: "Klaviyo",
    brand: "RevX",
    issueType: "Re-validation Request",
    opened: "2026-04-12",
    updated: "2026-04-28",
    status: "resolved",
    summary:
      "Klaviyo paused RevX SMS pending re-validation. Provided opt-in evidence and sample messages; sending restored 04/28.",
    requested: [
      "Opt-in proof",
      "Sample SMS copy",
      "Sender identity confirmation",
    ],
    provided: [
      "RevX consent flow screenshots",
      "Sample SMS templates",
      "Brand registration confirmation",
    ],
    events: [
      {
        date: "2026-04-12",
        actor: "platform",
        title: "Re-validation requested",
        body: "Klaviyo asked RevX team to re-validate SMS sending.",
      },
      {
        date: "2026-04-15",
        actor: "us",
        title: "Evidence submitted",
        body: "Sent opt-in screenshots, sample messages, brand registration.",
      },
      {
        date: "2026-04-28",
        actor: "platform",
        title: "Sending restored",
        body: "Klaviyo lifted the suspension. Account back to normal throughput.",
      },
    ],
    sourceDoc: "Klaviyto_Revx_Compliance.pdf",
  },
  {
    id: "SUS-2026-044",
    platform: "Klaviyo",
    brand: "RevX",
    issueType: "Carrier Complaint",
    opened: "2026-04-20",
    updated: "2026-05-04",
    status: "resolved",
    summary:
      "Carrier-level complaint logged for high opt-out velocity. Tuned audience filters and reduced send frequency; resolved 05/04.",
    requested: [
      "Send-frequency policy",
      "Audience filtering rules",
    ],
    provided: [
      "Updated frequency cap (max 3/week)",
      "Suppression of <7-day quiz traffic",
    ],
    events: [
      {
        date: "2026-04-20",
        actor: "platform",
        title: "Carrier complaint forwarded by Klaviyo",
        body: "T-Mobile flagged elevated opt-out volume from RevX short code traffic.",
      },
      {
        date: "2026-04-25",
        actor: "us",
        title: "Mitigation deployed",
        body: "Capped frequency, suppressed cold traffic, lowered daily volume by 22%.",
      },
      {
        date: "2026-05-04",
        actor: "platform",
        title: "Complaint closed",
        body: "Klaviyo confirmed carrier closed the complaint after 14-day cooling period.",
      },
    ],
    sourceDoc: "Klaviyo_RevX_Logs.pdf",
  },
  {
    id: "SUS-2026-046",
    platform: "Klaviyo",
    brand: "Ardexa",
    issueType: "Carrier Complaint",
    opened: "2026-04-26",
    updated: "2026-06-02",
    status: "open",
    summary:
      "Open Klaviyo log thread for Ardexa with multiple carrier touchpoints. Investigation ongoing.",
    requested: [
      "Daily send volume justification",
      "List source audit",
    ],
    provided: [
      "Daily volume breakdown by audience",
      "List source audit (in progress)",
    ],
    events: [
      {
        date: "2026-04-26",
        actor: "platform",
        title: "Klaviyo opened investigation",
        body: "Asked for justification of recent volume spikes and list source audit.",
      },
      {
        date: "2026-05-15",
        actor: "us",
        title: "Volume report submitted",
        body: "Sent per-audience daily breakdown.",
      },
      {
        date: "2026-06-02",
        actor: "platform",
        title: "Awaiting list source audit",
        body: "Klaviyo still expects the full list source audit before closing.",
      },
    ],
    sourceDoc: "Klaviyo_Ardexa_Logs.pdf",
  },
];
