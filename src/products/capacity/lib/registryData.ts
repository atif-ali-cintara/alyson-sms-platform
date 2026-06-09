// Direct A2P 10DLC Registry — brand + campaign registration models.
// This mirrors the fields required by The Campaign Registry (TCR) when
// registering directly (no SMS platform intermediary).

export type BrandStatus = "draft" | "submitted" | "verified" | "vetted" | "rejected";
export type CampaignStatus = "draft" | "submitted" | "pending" | "approved" | "rejected" | "expired";

export type Brand = {
  id: string;
  legalName: string;
  dbaName?: string;
  ein: string;
  entityType: "Private Profit" | "Public Profit" | "Non-Profit" | "Government" | "Sole Proprietor";
  vertical: string;
  website: string;
  stockSymbol?: string;
  stockExchange?: string;
  street: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  email: string;
  phone: string;
  status: BrandStatus;
  trustScore?: number;
  submitted: string;
  updated: string;
};

export type Campaign10DLC = {
  id: string;
  brandId: string;
  name: string;
  useCase:
    | "Marketing"
    | "Mixed"
    | "Account Notification"
    | "Customer Care"
    | "Delivery Notification"
    | "Higher Education"
    | "Polling & Voting"
    | "Public Service Announcement";
  subUseCases: string[];
  description: string;
  messageFlow: string;
  sampleMessages: string[];
  hasEmbeddedLink: boolean;
  hasEmbeddedPhone: boolean;
  affiliateMarketing: boolean;
  ageGated: boolean;
  directLending: boolean;
  optInKeywords: string;
  optInMessage: string;
  optOutKeywords: string;
  optOutMessage: string;
  helpKeywords: string;
  helpMessage: string;
  status: CampaignStatus;
  tCampaignId?: string;
  submitted: string;
  updated: string;
  mnoApprovals: { carrier: "T-Mobile" | "AT&T" | "Verizon" | "US Cellular"; status: "approved" | "pending" | "rejected"; tpm?: number }[];
};

export const brands: Brand[] = [
  {
    id: "BR-001",
    legalName: "RevX Holdings LLC",
    dbaName: "RevX",
    ein: "88-1234567",
    entityType: "Private Profit",
    vertical: "Real Estate",
    website: "https://revx.example.com",
    street: "1200 Market St, Ste 400",
    city: "Austin",
    state: "TX",
    postalCode: "78701",
    country: "US",
    email: "compliance@revx.example.com",
    phone: "+15125550100",
    status: "vetted",
    trustScore: 78,
    submitted: "2026-01-12",
    updated: "2026-02-04",
  },
  {
    id: "BR-002",
    legalName: "Ardexa AI, Inc.",
    dbaName: "Trusted Property Offers",
    ein: "92-7654321",
    entityType: "Private Profit",
    vertical: "Real Estate",
    website: "https://www.trustedpropertyoffers.com/",
    street: "500 Brickell Ave, Ste 1800",
    city: "Miami",
    state: "FL",
    postalCode: "33131",
    country: "US",
    email: "ops@ardexa.example.com",
    phone: "+13055550199",
    status: "verified",
    trustScore: 64,
    submitted: "2026-04-21",
    updated: "2026-05-02",
  },
  {
    id: "BR-003",
    legalName: "Alyson Outreach LLC",
    ein: "84-1928374",
    entityType: "Private Profit",
    vertical: "Marketing & Advertising",
    website: "https://alyson.example.com",
    street: "300 Lenora St",
    city: "Seattle",
    state: "WA",
    postalCode: "98121",
    country: "US",
    email: "registry@alyson.example.com",
    phone: "+12065550111",
    status: "submitted",
    submitted: "2026-06-04",
    updated: "2026-06-04",
  },
];

export const campaigns10DLC: Campaign10DLC[] = [
  {
    id: "C-1001",
    brandId: "BR-001",
    name: "RevX Power Group Marketing",
    useCase: "Marketing",
    subUseCases: ["Marketing"],
    description:
      "Outbound SMS to property owners who opted in via web form to receive cash-offer marketing messages.",
    messageFlow:
      "Consumers opt in at revx.example.com/offer by submitting their phone number with explicit SMS consent checkbox.",
    sampleMessages: [
      "Hi {first}, this is RevX with an offer on {address}. Reply STOP to opt-out, HELP for help.",
      "{first}, quick follow-up on your property — interested in a no-obligation cash offer? Reply YES.",
    ],
    hasEmbeddedLink: true,
    hasEmbeddedPhone: false,
    affiliateMarketing: false,
    ageGated: false,
    directLending: false,
    optInKeywords: "START, YES",
    optInMessage: "You're subscribed to RevX. Msg&data rates may apply. Reply HELP for help, STOP to cancel.",
    optOutKeywords: "STOP, END, QUIT, UNSUBSCRIBE, CANCEL",
    optOutMessage: "You're unsubscribed from RevX. No more messages will be sent.",
    helpKeywords: "HELP, INFO",
    helpMessage: "RevX support: help@revx.example.com. Msg&data rates may apply. Reply STOP to cancel.",
    status: "approved",
    tCampaignId: "CTL-A1B2C3",
    submitted: "2026-02-10",
    updated: "2026-02-22",
    mnoApprovals: [
      { carrier: "T-Mobile", status: "approved", tpm: 4500 },
      { carrier: "AT&T", status: "approved", tpm: 3600 },
      { carrier: "Verizon", status: "approved", tpm: 4500 },
      { carrier: "US Cellular", status: "approved", tpm: 1200 },
    ],
  },
  {
    id: "C-1002",
    brandId: "BR-002",
    name: "Ardexa Reactivation",
    useCase: "Marketing",
    subUseCases: ["Marketing"],
    description: "Re-engagement messages to property owners who previously requested a cash offer.",
    messageFlow:
      "Consumers opted in on trustedpropertyoffers.com via quiz funnel with SMS consent checkbox; consent recorded in Segment.",
    sampleMessages: [
      "Hi {first}, following up on {address}. Want us to refresh your offer? Reply YES or STOP to opt-out.",
    ],
    hasEmbeddedLink: true,
    hasEmbeddedPhone: false,
    affiliateMarketing: false,
    ageGated: false,
    directLending: false,
    optInKeywords: "START, YES",
    optInMessage: "Subscribed to Trusted Property Offers. Msg&data rates may apply. HELP for help, STOP to cancel.",
    optOutKeywords: "STOP, END, QUIT, UNSUBSCRIBE, CANCEL",
    optOutMessage: "You're unsubscribed from Trusted Property Offers.",
    helpKeywords: "HELP",
    helpMessage: "Support: ops@ardexa.example.com. Msg&data rates may apply.",
    status: "pending",
    submitted: "2026-05-12",
    updated: "2026-06-01",
    mnoApprovals: [
      { carrier: "T-Mobile", status: "pending" },
      { carrier: "AT&T", status: "pending" },
      { carrier: "Verizon", status: "pending" },
      { carrier: "US Cellular", status: "pending" },
    ],
  },
  {
    id: "C-1003",
    brandId: "BR-001",
    name: "RevX Order Notifications",
    useCase: "Account Notification",
    subUseCases: ["Account Notification"],
    description: "Transactional notifications to confirm appointment scheduling for property walkthroughs.",
    messageFlow: "Triggered by booking event on revx.example.com after user explicitly confirms appointment.",
    sampleMessages: [
      "RevX: Your walkthrough at {address} is confirmed for {date} {time}. Reply STOP to opt-out.",
    ],
    hasEmbeddedLink: false,
    hasEmbeddedPhone: true,
    affiliateMarketing: false,
    ageGated: false,
    directLending: false,
    optInKeywords: "START",
    optInMessage: "You're subscribed to RevX appointment alerts.",
    optOutKeywords: "STOP",
    optOutMessage: "You will no longer receive appointment alerts.",
    helpKeywords: "HELP",
    helpMessage: "RevX support: help@revx.example.com",
    status: "approved",
    tCampaignId: "CTL-D4E5F6",
    submitted: "2026-03-01",
    updated: "2026-03-09",
    mnoApprovals: [
      { carrier: "T-Mobile", status: "approved", tpm: 9000 },
      { carrier: "AT&T", status: "approved", tpm: 4500 },
      { carrier: "Verizon", status: "approved", tpm: 9000 },
      { carrier: "US Cellular", status: "approved", tpm: 1800 },
    ],
  },
  {
    id: "C-1004",
    brandId: "BR-003",
    name: "Alyson Lead Outreach",
    useCase: "Marketing",
    subUseCases: ["Marketing"],
    description: "Direct outreach to opted-in marketing leads.",
    messageFlow: "Leads opt in at alyson.example.com signup with explicit SMS consent disclosure.",
    sampleMessages: [
      "Hi {first}, this is Alyson — quick question about your inquiry. Reply STOP to opt-out.",
    ],
    hasEmbeddedLink: true,
    hasEmbeddedPhone: false,
    affiliateMarketing: false,
    ageGated: false,
    directLending: false,
    optInKeywords: "START",
    optInMessage: "Subscribed to Alyson. HELP for help, STOP to cancel.",
    optOutKeywords: "STOP",
    optOutMessage: "Unsubscribed from Alyson.",
    helpKeywords: "HELP",
    helpMessage: "Alyson support: help@alyson.example.com",
    status: "draft",
    submitted: "2026-06-04",
    updated: "2026-06-04",
    mnoApprovals: [],
  },
];

export function brandStatusTone(s: BrandStatus): "success" | "warning" | "destructive" | "neutral" | "info" {
  if (s === "vetted" || s === "verified") return "success";
  if (s === "submitted") return "info";
  if (s === "draft") return "neutral";
  if (s === "rejected") return "destructive";
  return "warning";
}

export function campaignStatusTone(s: CampaignStatus): "success" | "warning" | "destructive" | "neutral" | "info" {
  if (s === "approved") return "success";
  if (s === "pending" || s === "submitted") return "info";
  if (s === "draft") return "neutral";
  if (s === "rejected" || s === "expired") return "destructive";
  return "warning";
}
