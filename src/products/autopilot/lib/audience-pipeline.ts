/** Mirrors n8n "FINAL - SMS Sending" through blacklist → normalize → shorten address → affiliate prepop → Palisade validate batch. */

import { normalizeCsvHeader, parseCsv } from "./audience-csv";

export type AudiencePipelineInput = {
  csvText: string;
  dropId: string;
  source: string;
  campaign: string;
  medium: string;
  trackingLink?: string;
};

export type PipelineEnv = {
  blacklistApiKey: string;
  palisadeApiKey: string;
};

export type PipelineRow = {
  phone: string;
  fname: string;
  lname: string;
  email: string;
  address_line_1: string;
  city: string;
  state: string;
  zip_code: string;
  drop_id: string;
  Source: string;
  Campaign: string;
  Medium: string;
  /** Before Palisade batch validate */
  affiliate_prepop_url_raw?: string;
  /** After Palisade fixed URL */
  actual_link_with_prepop?: string;
  validation_errors?: string;
  validation_fixes?: string;
  /** Optional second-stage URL when trackingLink is supplied */
  secondary_prepop_url?: string;
  /** Reasons this row failed early (invalid phone, blacklist API error, etc.) */
  pipeline_notes?: string[];
};

export type AudiencePipelineResult = {
  stats: {
    uploaded: number;
    invalidPhone: number;
    blacklistSkippedNoKey: boolean;
    blacklistApiErrors: number;
    blacklistedRemoved: number;
    afterBlacklist: number;
    prepopSkippedNoUrls: boolean;
    prepopBatchErrors: number;
    prepopValidated: number;
    secondaryLinkBuilt: number;
  };
  warnings: string[];
  sampleRows: PipelineRow[];
  /** Full processed rows (capped server-side for payload size) */
  rows: PipelineRow[];
};

const MAX_ROWS = 10_000;
const SAMPLE = 40;
const RESPONSE_ROW_CAP = 2_500;
const PREPOP_CHUNK = 120;

/** Matches n8n "Generate Links with Pre-pop" host & IDs (source param overridden per row). */
const AFFILIATE_URL_PREFIX =
  "https://go.americanendeavorrealty.com/aff_ad?campaign_id=278&hostNameId=20927&aff_id=276";

export function cleanUsPhone(raw: string): string {
  const d = raw.replace(/\D/g, "");
  return d.slice(-10);
}

/** Port of n8n "Adjust address length" node */
export function adjustAddressLength(row: PipelineRow): string {
  const streetAbbrev: Record<string, string> = {
    street: "St",
    avenue: "Ave",
    boulevard: "Blvd",
    drive: "Dr",
    circle: "Cir",
    lane: "Ln",
    road: "Rd",
    court: "Ct",
    place: "Pl",
    terrace: "Ter",
    parkway: "Pkwy",
    trail: "Trl",
  };
  const stateAbbrev: Record<string, string> = {
    alabama: "AL",
    alaska: "AK",
    arizona: "AZ",
    arkansas: "AR",
    california: "CA",
    colorado: "CO",
    connecticut: "CT",
    delaware: "DE",
    florida: "FL",
    georgia: "GA",
    hawaii: "HI",
    idaho: "ID",
    illinois: "IL",
    indiana: "IN",
    iowa: "IA",
    kansas: "KS",
    kentucky: "KY",
    louisiana: "LA",
    maine: "ME",
    maryland: "MD",
    massachusetts: "MA",
    michigan: "MI",
    minnesota: "MN",
    mississippi: "MS",
    missouri: "MO",
    montana: "MT",
    nebraska: "NE",
    nevada: "NV",
    "new_hampshire": "NH",
    "new_jersey": "NJ",
    "new_mexico": "NM",
    "new_york": "NY",
    "north_carolina": "NC",
    "north_dakota": "ND",
    ohio: "OH",
    oklahoma: "OK",
    oregon: "OR",
    pennsylvania: "PA",
    "rhode_island": "RI",
    "south_carolina": "SC",
    "south_dakota": "SD",
    tennessee: "TN",
    texas: "TX",
    utah: "UT",
    vermont: "VT",
    virginia: "VA",
    washington: "WA",
    "west_virginia": "WV",
    wisconsin: "WI",
    wyoming: "WY",
  };

  let addr = row.address_line_1 || "";
  if (!addr) return "";

  addr = addr.toString().trim();
  addr = addr.replace(/(\d+)([A-Za-z])/g, "$1 $2");

  for (const [full, short] of Object.entries(streetAbbrev)) {
    addr = addr.replace(new RegExp(`\\b${full}\\b`, "gi"), short);
  }
  for (const [full, short] of Object.entries(stateAbbrev)) {
    addr = addr.replace(new RegExp(`\\b${full}\\b`, "gi"), short);
  }
  addr = addr.replace(/\bunited\b\s*$/gi, "");
  addr = addr.replace(/\b\d{5}(?:-\d{4})?\b\s*$/, "");
  addr = addr.replace(/\s+/g, " ").trim();

  if (addr.length > 21) {
    let trimmed = addr.substring(0, 21);
    if (trimmed.includes(" ")) trimmed = trimmed.substring(0, trimmed.lastIndexOf(" "));
    addr = trimmed.trim();
  }
  return addr;
}

function pickField(row: Record<string, string>, keys: string[]): string {
  for (const k of keys) {
    const nk = normalizeCsvHeader(k);
    if (row[nk] !== undefined && row[nk] !== "") return row[nk];
  }
  return "";
}

function rowFromCsvRecord(raw: Record<string, string>, meta: Omit<AudiencePipelineInput, "csvText">): PipelineRow | null {
  const phoneRaw = pickField(raw, ["phone", "phones", "mobile", "cell", "phone_number"]);
  const phone = cleanUsPhone(phoneRaw);
  if (phone.length !== 10) return null;

  const fname = pickField(raw, ["fname", "first_name", "firstname", "first name", "fname "]);
  const lname = pickField(raw, ["lname", "last_name", "lastname", "last name"]);
  const email = pickField(raw, ["email", "e_mail"]);
  const address_line_1 = pickField(raw, ["address_line_1", "address", "street", "address1"]);
  const city = pickField(raw, ["city"]);
  const state = pickField(raw, ["state", "st"]);
  const zip_code = pickField(raw, ["zip_code", "zip", "postal_code", "zipcode"]);

  return {
    phone,
    fname,
    lname,
    email,
    address_line_1,
    city,
    state,
    zip_code,
    drop_id: meta.dropId,
    Source: meta.source,
    Campaign: meta.campaign,
    Medium: meta.medium,
  };
}

function buildAffiliatePrepopUrl(row: PipelineRow): string {
  const src = encodeURIComponent(row.Source || "aff-cc");
  return (
    `${AFFILIATE_URL_PREFIX}&source=${src}&aff_sub=${encodeURIComponent(row.drop_id)}` +
    `&aff_unique2=${encodeURIComponent(row.fname)}` +
    `&aff_sub3=${encodeURIComponent(row.lname)}` +
    `&aff_unique5=${encodeURIComponent(row.address_line_1)}` +
    `&aff_sub4=${encodeURIComponent(row.city)}` +
    `&aff_sub5=${encodeURIComponent(row.state)}` +
    `&aff_unique1=${encodeURIComponent(row.zip_code)}` +
    `&aff_unique4=${encodeURIComponent(row.phone)}` +
    `&aff_unique3=${encodeURIComponent(row.email)}`
  );
}

function buildSecondaryPrepopLink(row: PipelineRow, trackingLink: string, utmCampaign: string): string {
  const tl = trackingLink.trim().replace(/[?&]$/, "");
  const join = tl.includes("?") ? "&" : "?";
  const address = `${row.address_line_1}, ${row.city}, ${row.state} ${row.zip_code}`;
  return (
    `${tl}${join}` +
    `utm_source=${encodeURIComponent(row.Source)}` +
    `&utm_medium=${encodeURIComponent(row.Medium)}` +
    `&utm_campaign=${encodeURIComponent(utmCampaign)}` +
    `&utm_term=${encodeURIComponent(row.drop_id)}` +
    `&address=${encodeURIComponent(address)}` +
    `&phone=${encodeURIComponent(row.phone)}` +
    `&name=${encodeURIComponent(`${row.fname} ${row.lname}`.trim())}` +
    `&email=${encodeURIComponent(row.email)}` +
    `&interested_in_agent=TRUE`
  );
}

function suppressionHit(json: unknown): boolean {
  if (json == null || typeof json !== "object") return false;
  const o = json as Record<string, unknown>;
  const keys = ["supression", "suppression", "Supression", "Suppression"];
  for (const k of keys) {
    const v = o[k];
    if (Array.isArray(v)) return v.length > 0;
    if (typeof v === "string" && v.trim()) return true;
    if (v != null && typeof v === "object" && Object.keys(v as object).length > 0) return true;
  }
  const flagged = o.blacklisted ?? o.is_blacklisted ?? o.dnc;
  if (flagged === true) return true;
  return false;
}

async function blacklistLookup(phone: string, apiKey: string): Promise<{ ok: boolean; suppressed: boolean }> {
  const url = `https://api.blacklistalliance.net/bulklookup?key=${encodeURIComponent(apiKey)}&ver=v1&resp=json`;
  const res = await fetch(url, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ phone }),
  });
  if (!res.ok) return { ok: false, suppressed: false };
  let json: unknown;
  try {
    json = await res.json();
  } catch {
    return { ok: false, suppressed: false };
  }
  return { ok: true, suppressed: suppressionHit(json) };
}

async function mapPool<T, R>(items: T[], concurrency: number, fn: (item: T, index: number) => Promise<R>): Promise<R[]> {
  const ret: R[] = new Array(items.length);
  let i = 0;
  async function worker() {
    while (i < items.length) {
      const idx = i++;
      ret[idx] = await fn(items[idx], idx);
    }
  }
  const workers = Array.from({ length: Math.min(concurrency, items.length) }, () => worker());
  await Promise.all(workers);
  return ret;
}

type PrepopBatchResult = { fixedPrepopUrl?: string; errors?: string[]; fixes?: string[] };

async function prepopValidateBatch(urls: string[], palisadeApiKey: string): Promise<PrepopBatchResult[]> {
  if (urls.length === 0) return [];

  const headers: Record<string, string> = { "content-type": "application/json" };
  if (palisadeApiKey) headers.authorization = `Bearer ${palisadeApiKey}`;

  const res = await fetch("https://api.palisade.ai/checkout/prepop/v2/validate/batch", {
    method: "POST",
    headers,
    body: JSON.stringify({ urls }),
  });

  if (!res.ok) {
    throw new Error(`Palisade HTTP ${res.status}`);
  }
  const json = (await res.json()) as { data?: { results?: unknown[] }; results?: unknown[] };
  const rawResults = json?.data?.results ?? json?.results;
  if (!Array.isArray(rawResults)) throw new Error("Palisade: unexpected response shape");
  return rawResults.map((item): PrepopBatchResult => {
    if (!item || typeof item !== "object") return {};
    const o = item as Record<string, unknown>;
    const fixed =
      (typeof o.fixedPrepopUrl === "string" && o.fixedPrepopUrl) ||
      (typeof o.fixed_prepop_url === "string" && o.fixed_prepop_url) ||
      (typeof o.fixedUrl === "string" && o.fixedUrl) ||
      undefined;
    const errors = Array.isArray(o.errors) ? (o.errors as string[]) : undefined;
    const fixes = Array.isArray(o.fixes) ? (o.fixes as string[]) : undefined;
    return { fixedPrepopUrl: fixed, errors, fixes };
  });
}

export async function runAudiencePipeline(input: AudiencePipelineInput, env: PipelineEnv): Promise<AudiencePipelineResult> {
  const warnings: string[] = [];
  const { headers, rows: rawRows } = parseCsv(input.csvText);
  if (!headers.length) {
    return emptyResult("CSV has no header row.");
  }

  let uploaded = rawRows.length;
  if (uploaded > MAX_ROWS) {
    warnings.push(`Only the first ${MAX_ROWS} rows are processed (file had ${uploaded}).`);
    uploaded = MAX_ROWS;
  }
  const slice = rawRows.slice(0, MAX_ROWS);

  const meta = {
    dropId: input.dropId.trim(),
    source: input.source.trim() || "aff-cc",
    campaign: input.campaign.trim() || "R-CPL-001",
    medium: input.medium.trim() || "affiliate",
  };

  const invalidNotes: PipelineRow[] = [];
  const candidates: PipelineRow[] = [];

  for (const r of slice) {
    const mapped = rowFromCsvRecord(r, meta);
    if (!mapped) {
      invalidNotes.push({
        phone: "",
        fname: "",
        lname: "",
        email: "",
        address_line_1: "",
        city: "",
        state: "",
        zip_code: "",
        drop_id: meta.dropId,
        Source: meta.source,
        Campaign: meta.campaign,
        Medium: meta.medium,
        pipeline_notes: ["invalid_or_missing_phone"],
      });
      continue;
    }
    candidates.push(mapped);
  }

  const invalidPhone = invalidNotes.length;

  let blacklistSkippedNoKey = false;
  let blacklistApiErrors = 0;
  let blacklistedRemoved = 0;
  let afterBlacklistRows: PipelineRow[] = [];

  if (!env.blacklistApiKey) {
    blacklistSkippedNoKey = true;
    warnings.push("Blacklist Alliance skipped: set BLACKLIST_ALLIANCE_API_KEY in the worker environment.");
    afterBlacklistRows = candidates;
  } else {
    const results = await mapPool(candidates, 12, async (row) => {
      const { ok, suppressed } = await blacklistLookup(row.phone, env.blacklistApiKey);
      return { row, ok, suppressed };
    });

    for (const { row, ok, suppressed } of results) {
      if (!ok) {
        blacklistApiErrors++;
        afterBlacklistRows.push({
          ...row,
          pipeline_notes: [...(row.pipeline_notes ?? []), "blacklist_api_error_treated_as_pass"],
        });
        continue;
      }
      if (suppressed) blacklistedRemoved++;
      else afterBlacklistRows.push(row);
    }
    if (blacklistApiErrors)
      warnings.push(`${blacklistApiErrors} blacklist lookups failed; those rows were kept (review logs).`);
  }

  const adjusted: PipelineRow[] = afterBlacklistRows.map((row) => {
    const shortened = adjustAddressLength(row);
    return { ...row, address_line_1: shortened };
  });

  const withUrls = adjusted.map((row) => {
    const affiliate_prepop_url_raw = buildAffiliatePrepopUrl(row);
    return { ...row, affiliate_prepop_url_raw };
  });

  let prepopSkippedNoUrls = false;
  let prepopBatchErrors = 0;
  let prepopValidated = 0;

  let processedRows: PipelineRow[] = withUrls as PipelineRow[];

  if (withUrls.length === 0) {
    prepopSkippedNoUrls = true;
    warnings.push("No rows left before Palisade.");
  } else {
    try {
      const merged: PipelineRow[] = [];
      for (let i = 0; i < withUrls.length; i += PREPOP_CHUNK) {
        const chunkRows = withUrls.slice(i, i + PREPOP_CHUNK);
        const chunkUrls = chunkRows.map((r) => r.affiliate_prepop_url_raw!);
        const batch = await prepopValidateBatch(chunkUrls, env.palisadeApiKey);
        for (let j = 0; j < chunkRows.length; j++) {
          const fixed = batch[j];
          const baseRow = chunkRows[j];
          if (fixed?.fixedPrepopUrl) prepopValidated++;
          merged.push({
            ...baseRow,
            actual_link_with_prepop: fixed?.fixedPrepopUrl ?? baseRow.affiliate_prepop_url_raw,
            validation_errors: fixed?.errors?.join(", ") || "None",
            validation_fixes: fixed?.fixes?.join(", ") || "None",
          });
        }
      }
      processedRows = merged as PipelineRow[];
    } catch (e) {
      prepopBatchErrors++;
      const msg = e instanceof Error ? e.message : String(e);
      warnings.push(`Palisade batch failed (${msg}). Returning raw affiliate URLs without validation.`);
      processedRows = withUrls.map((row) => ({
        ...row,
        actual_link_with_prepop: row.affiliate_prepop_url_raw,
        validation_errors: msg,
        validation_fixes: "None",
      }));
    }
  }

  let secondaryLinkBuilt = 0;
  const tl = input.trackingLink?.trim();
  if (tl && processedRows.length) {
    for (const row of processedRows) {
      row.secondary_prepop_url = buildSecondaryPrepopLink(row, tl, meta.campaign);
      secondaryLinkBuilt++;
    }
  }

  const outRows = processedRows.slice(0, RESPONSE_ROW_CAP);

  return {
    stats: {
      uploaded: slice.length,
      invalidPhone,
      blacklistSkippedNoKey,
      blacklistApiErrors,
      blacklistedRemoved,
      afterBlacklist: afterBlacklistRows.length,
      prepopSkippedNoUrls,
      prepopBatchErrors,
      prepopValidated,
      secondaryLinkBuilt,
    },
    warnings,
    sampleRows: outRows.slice(0, SAMPLE),
    rows: outRows,
  };
}

function emptyResult(note: string): AudiencePipelineResult {
  return {
    stats: {
      uploaded: 0,
      invalidPhone: 0,
      blacklistSkippedNoKey: false,
      blacklistApiErrors: 0,
      blacklistedRemoved: 0,
      afterBlacklist: 0,
      prepopSkippedNoUrls: true,
      prepopBatchErrors: 0,
      prepopValidated: 0,
      secondaryLinkBuilt: 0,
    },
    warnings: [note],
    sampleRows: [],
    rows: [],
  };
}
