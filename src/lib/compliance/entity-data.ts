export type Status =
  | "Approved"
  | "Needs Review"
  | "Blocked"
  | "Safe"
  | "Warning"
  | "Critical"
  | "Ready"
  | "Not Ready"
  | "In Progress";

export interface Company {
  id: string;
  legalName: string;
  dbas: string[];
  ein: "Verified" | "Pending" | "Missing";
  ageYears: number;
  createdDate: string;
  address: string;
  addressStatus: "Verified" | "Unverified" | "Mismatch";
  officeType: "Commercial" | "Residential" | "Coworking" | "Virtual";
  utilityBill: "On file" | "Missing" | "Expired";
  lease: "On file" | "Missing" | "Expiring";
  website: string;
  websiteStatus: "Active" | "Down" | "Suspicious";
  emailDomain: string;
  documentStatus: "Complete" | "Partial" | "Missing";
  scores: {
    compliance: number;
    identity: number;
    address: number;
    document: number;
    vendor: number;
    technical: number;
    sms: number;
    aiCalling: number;
  };
  status: Status;
  nextAction: string;
  channels: ("SMS" | "AI Calling" | "Email")[];
  active: boolean;
}

export interface Brand {
  id: string;
  name: string;
  companyIds: string[];
  trademark: "Registered" | "Pending" | "None";
  websiteAlignment: "Aligned" | "Partial" | "Mismatch";
  pairingScore: number;
  risk: "Low" | "Medium" | "High";
  recommended: "Use" | "Caution" | "Avoid";
  aiNote: string;
}

export interface LandingPage {
  id: string;
  url: string;
  brandId: string;
  companyId: string;
  score: number;
  status: Status;
  lastScanned: string;
  privacyPolicy: boolean;
  terms: boolean;
  address: boolean;
  brandConsistent: boolean;
  legalNameConsistent: boolean;
  channelBrandMatch: boolean;
  thinSite: boolean;
  https: boolean;
  fixes: string[];
}

export interface ConsentCheck {
  id: string;
  url: string;
  companyId: string;
  score: number;
  status: Status;
  checkboxExists: boolean;
  preChecked: "Pass" | "Fail" | "Planned";
  smsLanguage: boolean;
  automatedLanguage: boolean;
  frequency: boolean;
  ratesDisclosure: boolean;
  optOut: boolean;
  optional: boolean;
  severity: "Low" | "Medium" | "High";
  fix: string;
  rewrite: string;
}

export interface Vendor {
  id: string;
  name: string;
  channel: "SMS" | "AI Calling" | "Email";
}

export interface VendorReadiness {
  id: string;
  vendorId: string;
  companyId: string;
  score: number;
  approvalLikelihood: number;
  status: Status;
  requiredDocs: { name: string; have: boolean }[];
  missingEvidence: string[];
  pastSubmissions: { date: string; result: "Approved" | "Rejected"; reason?: string }[];
  aiNote: string;
  nextStep: string;
}

export interface DocumentItem {
  id: string;
  name: string;
  type: "EIN" | "Lease" | "Utility" | "DBA" | "Trademark" | "Vendor Approval" | "Vendor Rejection" | "Other";
  companyId?: string;
  brandId?: string;
  vendorId?: string;
  expiresAt?: string;
  status: "Valid" | "Missing" | "Expiring Soon" | "Expired" | "Needs Review" | "Approved";
  owner: string;
  uploadedAt: string;
}

export interface TechnicalTrust {
  companyId: string;
  domainAge: number;
  domainScore: number;
  ipScore: number;
  emailDomainScore: number;
  securityScore: number;
  overall: number;
  https: boolean;
  spf: boolean;
  dkim: boolean;
  dmarc: boolean;
  ipDomainMismatch: boolean;
  sharedInfra: boolean;
  warnings: string[];
}

export interface Issue {
  id: string;
  title: string;
  companyId?: string;
  brandId?: string;
  landingPageId?: string;
  vendorId?: string;
  category: "Identity" | "Address" | "Document" | "Landing Page" | "Consent" | "Technical" | "Vendor";
  severity: "Low" | "Medium" | "High" | "Critical";
  status: "Open" | "In Review" | "Fixed" | "Accepted Risk" | "Blocked";
  fix: string;
  evidence?: string;
  owner: string;
  due: string;
  approved: boolean;
}

export const companies: Company[] = [
  {
    id: "co_001", legalName: "Northwind Energy LLC", dbas: ["Northwind Solar", "NW Power"],
    ein: "Verified", ageYears: 6, createdDate: "2019-04-12",
    address: "188 Market St, Austin, TX 78701", addressStatus: "Verified",
    officeType: "Commercial", utilityBill: "On file", lease: "On file",
    website: "northwind-energy.com", websiteStatus: "Active", emailDomain: "northwind-energy.com",
    documentStatus: "Complete",
    scores: { compliance: 92, identity: 96, address: 94, document: 95, vendor: 90, technical: 88, sms: 93, aiCalling: 89 },
    status: "Approved", nextAction: "Ready for vendor submission",
    channels: ["SMS", "AI Calling"], active: true,
  },
  {
    id: "co_002", legalName: "BrightHome Roofing Inc.", dbas: ["BrightHome", "BHR"],
    ein: "Verified", ageYears: 4, createdDate: "2021-08-03",
    address: "55 Pine Ave, Denver, CO 80203", addressStatus: "Verified",
    officeType: "Commercial", utilityBill: "On file", lease: "Expiring",
    website: "brighthomeroof.com", websiteStatus: "Active", emailDomain: "brighthomeroof.com",
    documentStatus: "Partial",
    scores: { compliance: 78, identity: 84, address: 82, document: 70, vendor: 76, technical: 80, sms: 79, aiCalling: 72 },
    status: "Needs Review", nextAction: "Renew lease before vendor submission",
    channels: ["SMS"], active: true,
  },
  {
    id: "co_003", legalName: "Acme Auto Group LLC", dbas: ["Acme Motors", "Acme Used Cars"],
    ein: "Verified", ageYears: 11, createdDate: "2014-02-19",
    address: "920 Industrial Blvd, Phoenix, AZ 85001", addressStatus: "Verified",
    officeType: "Commercial", utilityBill: "On file", lease: "On file",
    website: "acmemotors.com", websiteStatus: "Active", emailDomain: "acmemotors.com",
    documentStatus: "Complete",
    scores: { compliance: 88, identity: 92, address: 90, document: 88, vendor: 85, technical: 86, sms: 90, aiCalling: 86 },
    status: "Approved", nextAction: "Maintain documentation cadence",
    channels: ["SMS", "AI Calling"], active: true,
  },
  {
    id: "co_004", legalName: "Pinecrest Holdings LLC", dbas: ["Pinecrest Solar"],
    ein: "Pending", ageYears: 1, createdDate: "2024-09-22",
    address: "2200 Tech Park Dr, Austin, TX 78759", addressStatus: "Unverified",
    officeType: "Coworking", utilityBill: "Missing", lease: "Missing",
    website: "pinecrestsolar.io", websiteStatus: "Active", emailDomain: "gmail.com",
    documentStatus: "Missing",
    scores: { compliance: 38, identity: 42, address: 30, document: 22, vendor: 28, technical: 40, sms: 35, aiCalling: 30 },
    status: "Blocked", nextAction: "Verify EIN, secure lease, switch from Gmail to domain email",
    channels: ["SMS"], active: true,
  },
  {
    id: "co_005", legalName: "Coastal Health Services PC", dbas: ["Coastal Wellness"],
    ein: "Verified", ageYears: 8, createdDate: "2017-06-30",
    address: "1500 Bay St, San Diego, CA 92101", addressStatus: "Verified",
    officeType: "Commercial", utilityBill: "On file", lease: "On file",
    website: "coastalwellness.health", websiteStatus: "Active", emailDomain: "coastalwellness.health",
    documentStatus: "Complete",
    scores: { compliance: 95, identity: 97, address: 96, document: 96, vendor: 94, technical: 92, sms: 95, aiCalling: 93 },
    status: "Approved", nextAction: "Eligible for premium vendor tier",
    channels: ["SMS", "AI Calling"], active: true,
  },
  {
    id: "co_006", legalName: "Summit Financial Group LLC", dbas: ["Summit Loans", "SummitFi"],
    ein: "Verified", ageYears: 5, createdDate: "2020-11-04",
    address: "300 Wall St, Charlotte, NC 28202", addressStatus: "Verified",
    officeType: "Commercial", utilityBill: "On file", lease: "On file",
    website: "summitloans.com", websiteStatus: "Active", emailDomain: "summitloans.com",
    documentStatus: "Partial",
    scores: { compliance: 72, identity: 80, address: 84, document: 64, vendor: 68, technical: 78, sms: 70, aiCalling: 65 },
    status: "Needs Review", nextAction: "Upload trademark evidence for Summit Loans DBA",
    channels: ["SMS", "AI Calling"], active: true,
  },
  {
    id: "co_007", legalName: "Greenleaf Lawn Care LLC", dbas: ["Greenleaf"],
    ein: "Verified", ageYears: 3, createdDate: "2022-03-15",
    address: "78 Oak Rd, Atlanta, GA 30301", addressStatus: "Verified",
    officeType: "Residential", utilityBill: "On file", lease: "Missing",
    website: "greenleaflawn.co", websiteStatus: "Active", emailDomain: "greenleaflawn.co",
    documentStatus: "Partial",
    scores: { compliance: 65, identity: 78, address: 60, document: 58, vendor: 60, technical: 72, sms: 64, aiCalling: 58 },
    status: "Warning", nextAction: "Move to commercial address; lease required",
    channels: ["SMS"], active: true,
  },
  {
    id: "co_008", legalName: "Vertex Real Estate LLC", dbas: ["Vertex Homes", "VertexRE"],
    ein: "Verified", ageYears: 7, createdDate: "2018-01-08",
    address: "1010 Skyline Blvd, Miami, FL 33101", addressStatus: "Verified",
    officeType: "Commercial", utilityBill: "On file", lease: "On file",
    website: "vertexhomes.com", websiteStatus: "Active", emailDomain: "vertexhomes.com",
    documentStatus: "Complete",
    scores: { compliance: 86, identity: 90, address: 88, document: 88, vendor: 84, technical: 82, sms: 87, aiCalling: 84 },
    status: "Approved", nextAction: "Add DKIM record to improve technical score",
    channels: ["SMS", "AI Calling"], active: true,
  },
  {
    id: "co_009", legalName: "Quantum Tutors LLC", dbas: ["Quantum Learning"],
    ein: "Pending", ageYears: 2, createdDate: "2023-07-21",
    address: "P.O. Box 119, Boise, ID 83701", addressStatus: "Mismatch",
    officeType: "Virtual", utilityBill: "Missing", lease: "Missing",
    website: "quantumtutors.xyz", websiteStatus: "Suspicious", emailDomain: "quantumtutors.xyz",
    documentStatus: "Missing",
    scores: { compliance: 32, identity: 40, address: 20, document: 25, vendor: 22, technical: 35, sms: 28, aiCalling: 24 },
    status: "Critical", nextAction: "Use physical address; replace .xyz domain",
    channels: ["SMS"], active: true,
  },
  {
    id: "co_010", legalName: "Harbor Insurance Brokers LLC", dbas: ["Harbor Ins."],
    ein: "Verified", ageYears: 9, createdDate: "2016-05-11",
    address: "440 Harbor Way, Seattle, WA 98101", addressStatus: "Verified",
    officeType: "Commercial", utilityBill: "On file", lease: "On file",
    website: "harborins.com", websiteStatus: "Active", emailDomain: "harborins.com",
    documentStatus: "Complete",
    scores: { compliance: 90, identity: 93, address: 92, document: 90, vendor: 88, technical: 90, sms: 91, aiCalling: 89 },
    status: "Ready", nextAction: "Greenlit for AI Calling pilot",
    channels: ["SMS", "AI Calling"], active: true,
  },
  {
    id: "co_011", legalName: "FreshBox Meal Co.", dbas: ["FreshBox"],
    ein: "Verified", ageYears: 4, createdDate: "2021-02-02",
    address: "60 Culinary Ave, Portland, OR 97201", addressStatus: "Verified",
    officeType: "Commercial", utilityBill: "On file", lease: "On file",
    website: "freshboxmeals.com", websiteStatus: "Active", emailDomain: "freshboxmeals.com",
    documentStatus: "Complete",
    scores: { compliance: 84, identity: 88, address: 86, document: 86, vendor: 80, technical: 80, sms: 85, aiCalling: 80 },
    status: "Approved", nextAction: "Refresh consent copy on /signup",
    channels: ["SMS"], active: true,
  },
  {
    id: "co_012", legalName: "Apex Fitness Studios LLC", dbas: ["Apex Fit", "ApexHIIT"],
    ein: "Verified", ageYears: 5, createdDate: "2020-10-12",
    address: "12 Gym Row, Las Vegas, NV 89101", addressStatus: "Verified",
    officeType: "Commercial", utilityBill: "On file", lease: "Expiring",
    website: "apexfit.com", websiteStatus: "Active", emailDomain: "apexfit.com",
    documentStatus: "Partial",
    scores: { compliance: 74, identity: 82, address: 80, document: 68, vendor: 70, technical: 76, sms: 75, aiCalling: 70 },
    status: "Needs Review", nextAction: "Renew lease, add ApexHIIT DBA filing",
    channels: ["SMS", "AI Calling"], active: true,
  },
];

export const brands: Brand[] = [
  { id: "br_01", name: "Northwind Solar", companyIds: ["co_001"], trademark: "Registered", websiteAlignment: "Aligned", pairingScore: 94, risk: "Low", recommended: "Use", aiNote: "Brand, EIN, and website domain all align." },
  { id: "br_02", name: "BrightHome", companyIds: ["co_002"], trademark: "Pending", websiteAlignment: "Aligned", pairingScore: 80, risk: "Medium", recommended: "Use", aiNote: "Trademark pending — keep evidence ready." },
  { id: "br_03", name: "Acme Motors", companyIds: ["co_003"], trademark: "Registered", websiteAlignment: "Aligned", pairingScore: 91, risk: "Low", recommended: "Use", aiNote: "Mature brand with full trademark coverage." },
  { id: "br_04", name: "Pinecrest Solar", companyIds: ["co_004"], trademark: "None", websiteAlignment: "Mismatch", pairingScore: 32, risk: "High", recommended: "Avoid", aiNote: "Domain TLD and email do not match company; no DBA on file." },
  { id: "br_05", name: "Coastal Wellness", companyIds: ["co_005"], trademark: "Registered", websiteAlignment: "Aligned", pairingScore: 96, risk: "Low", recommended: "Use", aiNote: "Strongest pairing in the portfolio." },
  { id: "br_06", name: "Summit Loans", companyIds: ["co_006"], trademark: "Pending", websiteAlignment: "Partial", pairingScore: 70, risk: "Medium", recommended: "Caution", aiNote: "Website headers reference parent only; add DBA notice." },
  { id: "br_07", name: "Greenleaf", companyIds: ["co_007"], trademark: "None", websiteAlignment: "Aligned", pairingScore: 64, risk: "Medium", recommended: "Caution", aiNote: "No trademark; brand is generic — moderate vendor risk." },
  { id: "br_08", name: "Vertex Homes", companyIds: ["co_008"], trademark: "Registered", websiteAlignment: "Aligned", pairingScore: 88, risk: "Low", recommended: "Use", aiNote: "Strong identity and consistent presentation." },
  { id: "br_09", name: "Quantum Learning", companyIds: ["co_009"], trademark: "None", websiteAlignment: "Mismatch", pairingScore: 28, risk: "High", recommended: "Avoid", aiNote: "Suspicious TLD, missing legal docs." },
  { id: "br_10", name: "Harbor Ins.", companyIds: ["co_010"], trademark: "Registered", websiteAlignment: "Aligned", pairingScore: 90, risk: "Low", recommended: "Use", aiNote: "Solid pairing across SMS and calling." },
  { id: "br_11", name: "FreshBox", companyIds: ["co_011"], trademark: "Registered", websiteAlignment: "Aligned", pairingScore: 86, risk: "Low", recommended: "Use", aiNote: "Stable. Refresh consent copy." },
  { id: "br_12", name: "Apex Fit", companyIds: ["co_012"], trademark: "Pending", websiteAlignment: "Partial", pairingScore: 72, risk: "Medium", recommended: "Caution", aiNote: "ApexHIIT DBA missing on legal filings." },
];

export const landingPages: LandingPage[] = [
  { id: "lp_01", url: "https://northwind-energy.com/get-quote", brandId: "br_01", companyId: "co_001", score: 94, status: "Approved", lastScanned: "2026-05-09", privacyPolicy: true, terms: true, address: true, brandConsistent: true, legalNameConsistent: true, channelBrandMatch: true, thinSite: false, https: true, fixes: [] },
  { id: "lp_02", url: "https://brighthomeroof.com/free-estimate", brandId: "br_02", companyId: "co_002", score: 78, status: "Needs Review", lastScanned: "2026-05-08", privacyPolicy: true, terms: true, address: false, brandConsistent: true, legalNameConsistent: true, channelBrandMatch: true, thinSite: false, https: true, fixes: ["Add physical business address in footer"] },
  { id: "lp_03", url: "https://acmemotors.com/finance", brandId: "br_03", companyId: "co_003", score: 90, status: "Approved", lastScanned: "2026-05-10", privacyPolicy: true, terms: true, address: true, brandConsistent: true, legalNameConsistent: true, channelBrandMatch: true, thinSite: false, https: true, fixes: [] },
  { id: "lp_04", url: "https://pinecrestsolar.io/signup", brandId: "br_04", companyId: "co_004", score: 28, status: "Critical", lastScanned: "2026-05-10", privacyPolicy: false, terms: false, address: false, brandConsistent: false, legalNameConsistent: false, channelBrandMatch: false, thinSite: true, https: true, fixes: ["Add Privacy Policy", "Add Terms", "Add legal name + address", "Match SMS brand to landing page brand"] },
  { id: "lp_05", url: "https://coastalwellness.health/intake", brandId: "br_05", companyId: "co_005", score: 96, status: "Approved", lastScanned: "2026-05-09", privacyPolicy: true, terms: true, address: true, brandConsistent: true, legalNameConsistent: true, channelBrandMatch: true, thinSite: false, https: true, fixes: [] },
  { id: "lp_06", url: "https://summitloans.com/apply", brandId: "br_06", companyId: "co_006", score: 68, status: "Warning", lastScanned: "2026-05-07", privacyPolicy: true, terms: true, address: true, brandConsistent: false, legalNameConsistent: false, channelBrandMatch: false, thinSite: false, https: true, fixes: ["Display 'Summit Loans is a DBA of Summit Financial Group LLC'"] },
  { id: "lp_07", url: "https://greenleaflawn.co/quote", brandId: "br_07", companyId: "co_007", score: 60, status: "Warning", lastScanned: "2026-05-08", privacyPolicy: false, terms: true, address: false, brandConsistent: true, legalNameConsistent: false, channelBrandMatch: true, thinSite: false, https: true, fixes: ["Add Privacy Policy", "Add address"] },
  { id: "lp_08", url: "https://vertexhomes.com/tour", brandId: "br_08", companyId: "co_008", score: 88, status: "Approved", lastScanned: "2026-05-09", privacyPolicy: true, terms: true, address: true, brandConsistent: true, legalNameConsistent: true, channelBrandMatch: true, thinSite: false, https: true, fixes: [] },
  { id: "lp_09", url: "https://quantumtutors.xyz/signup", brandId: "br_09", companyId: "co_009", score: 22, status: "Critical", lastScanned: "2026-05-10", privacyPolicy: false, terms: false, address: false, brandConsistent: false, legalNameConsistent: false, channelBrandMatch: false, thinSite: true, https: false, fixes: ["Move off .xyz", "Enable HTTPS", "Add full legal pages"] },
  { id: "lp_10", url: "https://harborins.com/quote", brandId: "br_10", companyId: "co_010", score: 92, status: "Approved", lastScanned: "2026-05-09", privacyPolicy: true, terms: true, address: true, brandConsistent: true, legalNameConsistent: true, channelBrandMatch: true, thinSite: false, https: true, fixes: [] },
];

export const consentChecks: ConsentCheck[] = [
  { id: "cc_01", url: "https://northwind-energy.com/get-quote", companyId: "co_001", score: 92, status: "Approved", checkboxExists: true, preChecked: "Planned", smsLanguage: true, automatedLanguage: true, frequency: true, ratesDisclosure: true, optOut: true, optional: true, severity: "Low", fix: "None", rewrite: "By checking this box, you agree to receive automated text messages from Northwind Solar. Msg frequency varies. Msg & data rates may apply. Reply STOP to opt out." },
  { id: "cc_02", url: "https://brighthomeroof.com/free-estimate", companyId: "co_002", score: 74, status: "Needs Review", checkboxExists: true, preChecked: "Planned", smsLanguage: true, automatedLanguage: false, frequency: false, ratesDisclosure: true, optOut: true, optional: true, severity: "Medium", fix: "Add 'automated' language and frequency disclosure", rewrite: "I agree to receive automated text messages from BrightHome Roofing about my estimate. Approx 4 msgs/month. Msg & data rates may apply. Reply STOP to opt out." },
  { id: "cc_03", url: "https://pinecrestsolar.io/signup", companyId: "co_004", score: 18, status: "Critical", checkboxExists: false, preChecked: "Planned", smsLanguage: false, automatedLanguage: false, frequency: false, ratesDisclosure: false, optOut: false, optional: false, severity: "High", fix: "Add a real, unchecked consent checkbox with full TCPA-aligned language", rewrite: "I agree to receive automated text messages from Pinecrest Solar. Msg frequency varies. Msg & data rates may apply. Reply STOP to opt out, HELP for help." },
  { id: "cc_04", url: "https://summitloans.com/apply", companyId: "co_006", score: 66, status: "Warning", checkboxExists: true, preChecked: "Planned", smsLanguage: true, automatedLanguage: true, frequency: false, ratesDisclosure: false, optOut: true, optional: false, severity: "Medium", fix: "Make consent optional, add frequency + rates disclosure", rewrite: "Optional: I agree to receive automated text messages from Summit Loans (a DBA of Summit Financial Group LLC). Msg frequency varies. Msg & data rates may apply. Reply STOP to opt out." },
  { id: "cc_05", url: "https://coastalwellness.health/intake", companyId: "co_005", score: 95, status: "Approved", checkboxExists: true, preChecked: "Planned", smsLanguage: true, automatedLanguage: true, frequency: true, ratesDisclosure: true, optOut: true, optional: true, severity: "Low", fix: "None", rewrite: "I agree to receive automated text messages from Coastal Wellness regarding appointments. Msg frequency varies. Msg & data rates may apply. Reply STOP to opt out." },
];

export const vendors: Vendor[] = [
  { id: "v_twilio", name: "Twilio", channel: "SMS" },
  { id: "v_bandwidth", name: "Bandwidth", channel: "SMS" },
  { id: "v_telnyx", name: "Telnyx", channel: "SMS" },
  { id: "v_vapi", name: "Vapi", channel: "AI Calling" },
  { id: "v_retell", name: "Retell AI", channel: "AI Calling" },
];

export const vendorReadiness: VendorReadiness[] = [
  { id: "vr_01", vendorId: "v_twilio", companyId: "co_001", score: 92, approvalLikelihood: 94, status: "Ready", requiredDocs: [{ name: "EIN Letter", have: true }, { name: "Lease", have: true }, { name: "Website Screenshot", have: true }], missingEvidence: [], pastSubmissions: [{ date: "2025-11-02", result: "Approved" }], aiNote: "All Twilio Toll-Free verification fields present and consistent.", nextStep: "Submit toll-free verification" },
  { id: "vr_02", vendorId: "v_twilio", companyId: "co_004", score: 24, approvalLikelihood: 12, status: "Not Ready", requiredDocs: [{ name: "EIN Letter", have: false }, { name: "Lease", have: false }, { name: "Website Screenshot", have: true }], missingEvidence: ["EIN Letter", "Lease", "Domain email"], pastSubmissions: [{ date: "2026-01-14", result: "Rejected", reason: "Free email domain; missing legal proof" }], aiNote: "Likely rejection — missing identity proof and using a free email.", nextStep: "Resolve EIN and switch to domain email before resubmit" },
  { id: "vr_03", vendorId: "v_bandwidth", companyId: "co_006", score: 68, approvalLikelihood: 60, status: "Needs Review", requiredDocs: [{ name: "EIN Letter", have: true }, { name: "Trademark", have: false }, { name: "Privacy Policy", have: true }], missingEvidence: ["Trademark for Summit Loans DBA"], pastSubmissions: [], aiNote: "Bandwidth likely to flag DBA without trademark evidence.", nextStep: "Upload DBA filing or trademark evidence" },
  { id: "vr_04", vendorId: "v_vapi", companyId: "co_010", score: 90, approvalLikelihood: 88, status: "Ready", requiredDocs: [{ name: "EIN Letter", have: true }, { name: "Recording Disclosure", have: true }, { name: "Opt-out Flow", have: true }], missingEvidence: [], pastSubmissions: [{ date: "2026-03-09", result: "Approved" }], aiNote: "Strong AI Calling readiness profile.", nextStep: "Move to live pilot" },
  { id: "vr_05", vendorId: "v_retell", companyId: "co_005", score: 94, approvalLikelihood: 92, status: "Ready", requiredDocs: [{ name: "EIN Letter", have: true }, { name: "HIPAA Attestation", have: true }, { name: "Recording Disclosure", have: true }], missingEvidence: [], pastSubmissions: [{ date: "2026-02-18", result: "Approved" }], aiNote: "Healthcare-eligible profile complete.", nextStep: "Production rollout approved" },
];

export const documents: DocumentItem[] = [
  { id: "doc_01", name: "EIN Letter — Northwind Energy LLC.pdf", type: "EIN", companyId: "co_001", status: "Valid", owner: "Maya Chen", uploadedAt: "2025-04-12" },
  { id: "doc_02", name: "Lease — Austin HQ.pdf", type: "Lease", companyId: "co_001", expiresAt: "2027-04-30", status: "Valid", owner: "Maya Chen", uploadedAt: "2025-05-01" },
  { id: "doc_03", name: "Lease — Denver Office.pdf", type: "Lease", companyId: "co_002", expiresAt: "2026-06-15", status: "Expiring Soon", owner: "Devon Lee", uploadedAt: "2024-06-15" },
  { id: "doc_04", name: "Trademark Cert — Coastal Wellness.pdf", type: "Trademark", companyId: "co_005", status: "Approved", owner: "Maya Chen", uploadedAt: "2024-09-21" },
  { id: "doc_05", name: "Twilio Approval — Northwind.pdf", type: "Vendor Approval", companyId: "co_001", vendorId: "v_twilio", status: "Approved", owner: "Maya Chen", uploadedAt: "2025-11-02" },
  { id: "doc_06", name: "Twilio Rejection — Pinecrest.pdf", type: "Vendor Rejection", companyId: "co_004", vendorId: "v_twilio", status: "Needs Review", owner: "Devon Lee", uploadedAt: "2026-01-15" },
  { id: "doc_07", name: "Utility Bill — Phoenix.pdf", type: "Utility", companyId: "co_003", expiresAt: "2026-05-30", status: "Expiring Soon", owner: "Riley Park", uploadedAt: "2026-02-15" },
  { id: "doc_08", name: "DBA — Summit Loans.pdf", type: "DBA", companyId: "co_006", status: "Missing", owner: "Devon Lee", uploadedAt: "—" },
];

export const technicalTrust: TechnicalTrust[] = companies.map((c) => ({
  companyId: c.id,
  domainAge: c.ageYears,
  domainScore: Math.min(100, c.scores.technical + 4),
  ipScore: c.scores.technical,
  emailDomainScore: c.emailDomain === "gmail.com" ? 20 : c.scores.technical + 2,
  securityScore: c.websiteStatus === "Suspicious" ? 30 : 92,
  overall: c.scores.technical,
  https: c.websiteStatus !== "Suspicious",
  spf: c.scores.technical > 60,
  dkim: c.scores.technical > 75,
  dmarc: c.scores.technical > 80,
  ipDomainMismatch: c.scores.technical < 50,
  sharedInfra: c.id === "co_009",
  warnings:
    c.emailDomain === "gmail.com"
      ? ["Free email domain in use"]
      : c.websiteStatus === "Suspicious"
        ? ["Suspicious TLD detected", "No HTTPS"]
        : [],
}));

export const issues: Issue[] = [
  { id: "is_01", title: "Missing Privacy Policy", companyId: "co_004", landingPageId: "lp_04", category: "Landing Page", severity: "Critical", status: "Open", fix: "Add a linked Privacy Policy in footer", owner: "Devon Lee", due: "2026-05-15", approved: false },
  { id: "is_02", title: "Free email domain (gmail.com)", companyId: "co_004", category: "Identity", severity: "High", status: "Open", fix: "Migrate to company-domain email", owner: "Maya Chen", due: "2026-05-20", approved: false },
  { id: "is_03", title: "Address mismatch (PO Box)", companyId: "co_009", category: "Address", severity: "Critical", status: "Blocked", fix: "Provide physical commercial address with utility bill", owner: "Riley Park", due: "2026-05-12", approved: false },
  { id: "is_04", title: "Lease expiring in 30 days", companyId: "co_002", category: "Document", severity: "Medium", status: "In Review", fix: "Upload renewed lease before expiry", owner: "Devon Lee", due: "2026-06-15", approved: false },
  { id: "is_05", title: "DBA without trademark evidence", companyId: "co_006", brandId: "br_06", category: "Vendor", severity: "Medium", status: "In Review", fix: "Upload DBA filing or trademark certificate", owner: "Maya Chen", due: "2026-05-25", approved: false },
  { id: "is_06", title: "ApexHIIT DBA not on legal filings", companyId: "co_012", brandId: "br_12", category: "Identity", severity: "Medium", status: "Open", fix: "File DBA for ApexHIIT", owner: "Devon Lee", due: "2026-06-01", approved: false },
  { id: "is_07", title: "Suspicious TLD (.xyz)", companyId: "co_009", category: "Technical", severity: "High", status: "Open", fix: "Move to .com or another reputable TLD", owner: "Maya Chen", due: "2026-05-30", approved: false },
];

export function scoreColor(s: number): "success" | "warning" | "destructive" | "info" {
  if (s >= 85) return "success";
  if (s >= 70) return "info";
  if (s >= 50) return "warning";
  return "destructive";
}

export function statusVariant(s: Status): "success" | "warning" | "destructive" | "info" | "secondary" {
  if (["Approved", "Safe", "Ready"].includes(s)) return "success";
  if (["Needs Review", "Warning", "In Progress"].includes(s)) return "warning";
  if (["Blocked", "Critical", "Not Ready"].includes(s)) return "destructive";
  return "secondary";
}

export const kpis = {
  total: companies.length,
  ready: companies.filter((c) => ["Approved", "Ready", "Safe"].includes(c.status)).length,
  needsReview: companies.filter((c) => ["Needs Review", "Warning", "In Progress"].includes(c.status)).length,
  blocked: companies.filter((c) => ["Blocked", "Critical", "Not Ready"].includes(c.status)).length,
  avgCompliance: Math.round(companies.reduce((a, c) => a + c.scores.compliance, 0) / companies.length),
  avgVendor: Math.round(companies.reduce((a, c) => a + c.scores.vendor, 0) / companies.length),
  criticalIssues: issues.filter((i) => i.severity === "Critical").length,
  expiringDocs: documents.filter((d) => d.status === "Expiring Soon" || d.status === "Expired").length,
  landingScans: landingPages.length,
  consentFails: consentChecks.filter((c) => c.status !== "Approved").length,
};
