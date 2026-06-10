import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { runAudiencePipeline, cleanUsPhone, adjustAddressLength } from "@/products/autopilot/lib/audience-pipeline";
import { parseCsv } from "@/products/autopilot/lib/audience-csv";
import { supabase, isSupabaseConfigured } from "@/products/autopilot/lib/supabase-server";
import { formatAutopilotDbError } from "@/products/autopilot/lib/supabase-setup-hint";

const pipelineInputSchema = z.object({
  csvText: z.string().max(12 * 1024 * 1024),
  dropId: z.string().min(1),
  source: z.string().optional(),
  campaign: z.string().optional(),
  medium: z.string().optional(),
  trackingLink: z.string().optional(),
});

/** Runs CSV audience through blacklist → address shorten → affiliate prepop → Palisade validate (matches n8n path before Klaviyo). */
export const runAudiencePipelineFn = createServerFn({ method: "POST" })
  .inputValidator(pipelineInputSchema)
  .handler(async ({ data }) => {
    const blacklistApiKey = process.env.BLACKLIST_ALLIANCE_API_KEY ?? "";
    const palisadeApiKey = process.env.PALISADE_API_KEY ?? "";
    return runAudiencePipeline(
      {
        csvText: data.csvText,
        dropId: data.dropId,
        source: data.source ?? "aff-cc",
        campaign: data.campaign ?? "R-CPL-001",
        medium: data.medium ?? "affiliate",
        trackingLink: data.trackingLink,
      },
      { blacklistApiKey, palisadeApiKey },
    );
  });

/** Which outbound integrations have keys configured on the server (no secrets exposed). */
export const getIntegrationStatusFn = createServerFn({ method: "GET" }).handler(async () => ({
  blacklistAlliance: Boolean(process.env.BLACKLIST_ALLIANCE_API_KEY?.trim()),
  palisadePrepop: true, // Palisade endpoint requires no auth (matches n8n workflow)
  klaviyoSms: false,
}));

export type BlacklistRow = {
  phone: string;
  name: string;
  /** "clean" = passed, "suppressed" = on blacklist, "invalid" = bad phone format, "error" = API call failed */
  status: "clean" | "suppressed" | "invalid" | "error";
  rawPhone: string;
};

export type BlacklistCheckResult = {
  total: number;
  clean: number;
  suppressed: number;
  invalid: number;
  apiErrors: number;
  noApiKey: boolean;
  rows: BlacklistRow[];
};

/** Focused check: parse CSV → clean phones → hit Blacklist Alliance → return per-row results. */
export const runBlacklistCheckFn = createServerFn({ method: "POST" })
  .inputValidator(z.object({ csvText: z.string().max(12 * 1024 * 1024) }))
  .handler(async ({ data }): Promise<BlacklistCheckResult> => {
    const apiKey = process.env.BLACKLIST_ALLIANCE_API_KEY ?? "";

    const { rows: rawRows } = parseCsv(data.csvText);

    // Resolve phone column from common header names
    const phoneKey = (row: Record<string, string>) => {
      const keys = Object.keys(row);
      return (
        keys.find((k) => /^phone/i.test(k)) ??
        keys.find((k) => /phone/i.test(k)) ??
        keys.find((k) => /mobile/i.test(k)) ??
        keys.find((k) => /cell/i.test(k)) ??
        keys[0]
      );
    };

    const nameKey = (row: Record<string, string>, which: "first" | "last") => {
      const keys = Object.keys(row);
      if (which === "first")
        return keys.find((k) => /first.?name|fname/i.test(k)) ?? keys.find((k) => /^name/i.test(k));
      return keys.find((k) => /last.?name|lname/i.test(k));
    };

    // Build rows, validate phones
    const parsed: { phone: string; rawPhone: string; name: string }[] = rawRows.slice(0, 5000).map((row) => {
      const pk = phoneKey(row) ?? "";
      const raw = row[pk] ?? "";
      const fk = nameKey(row, "first") ?? "";
      const lk = nameKey(row, "last") ?? "";
      const name = [row[fk], row[lk]].filter(Boolean).join(" ").trim() || "—";
      return { rawPhone: raw, phone: cleanUsPhone(raw), name };
    });

    const result: BlacklistRow[] = [];
    let clean = 0, suppressed = 0, invalid = 0, apiErrors = 0;

    if (!apiKey) {
      // No key: mark everything as unknown but return the rows
      for (const p of parsed) {
        const status = p.phone.length !== 10 ? "invalid" : "error";
        if (status === "invalid") invalid++; else apiErrors++;
        result.push({ phone: p.phone, rawPhone: p.rawPhone, name: p.name, status });
      }
      return { total: parsed.length, clean, suppressed, invalid, apiErrors, noApiKey: true, rows: result };
    }

    // Concurrent blacklist lookups (8 at a time to stay polite)
    const CONCURRENCY = 8;
    const queue = [...parsed];
    let qi = 0;

    async function worker() {
      while (qi < queue.length) {
        const idx = qi++;
        const { phone, rawPhone, name } = queue[idx];
        if (phone.length !== 10) {
          invalid++;
          result[idx] = { phone, rawPhone, name, status: "invalid" };
          continue;
        }
        try {
          const url = `https://api.blacklistalliance.net/bulklookup?key=${encodeURIComponent(apiKey)}&ver=v1&resp=json`;
          const res = await fetch(url, {
            method: "POST",
            headers: { "content-type": "application/x-www-form-urlencoded" },
            body: new URLSearchParams({ phone }),
          });
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          const json = (await res.json()) as Record<string, unknown>;
          // Blacklist Alliance returns suppression info in various keys
          const hit = (() => {
            for (const k of ["supression", "suppression", "Supression", "Suppression"]) {
              const v = json[k];
              if (Array.isArray(v) && v.length > 0) return true;
              if (typeof v === "string" && v.trim()) return true;
              if (v != null && typeof v === "object" && Object.keys(v as object).length > 0) return true;
            }
            return json.blacklisted === true || json.is_blacklisted === true || json.dnc === true;
          })();
          if (hit) { suppressed++; result[idx] = { phone, rawPhone, name, status: "suppressed" }; }
          else { clean++; result[idx] = { phone, rawPhone, name, status: "clean" }; }
        } catch {
          apiErrors++;
          result[idx] = { phone, rawPhone, name, status: "error" };
        }
      }
    }

    await Promise.all(Array.from({ length: Math.min(CONCURRENCY, parsed.length) }, () => worker()));

    return { total: parsed.length, clean, suppressed, invalid, apiErrors, noApiKey: false, rows: result };
  });

// ── Static values from n8n workflow ──────────────────────────────────────────
export const STATIC_SOURCE = "aff-cc";
export const STATIC_CAMPAIGN = "R-CPL-001";
export const STATIC_MEDIUM = "affiliate";

export type ProcessedRow = {
  phone: string;
  fname: string;
  lname: string;
  email: string;
  raw_address: string;
  adjusted_address: string;
  city: string;
  state: string;
  zip: string;
  source: string;
  campaign: string;
  medium: string;
  offer_type: string;
};

export type ProcessingResult = {
  total: number;
  addressesAdjusted: number;
  rows: ProcessedRow[];
};

/**
 * Takes the original CSV text and the set of clean phone numbers (from blacklist check),
 * filters to only those phones, then applies n8n static values + address shortening.
 */
export const processCleanRowsFn = createServerFn({ method: "POST" })
  .inputValidator(z.object({
    csvText: z.string().max(12 * 1024 * 1024),
    cleanPhones: z.array(z.string()).max(10000),
  }))
  .handler(async ({ data }): Promise<ProcessingResult> => {
    const { rows: rawRows } = parseCsv(data.csvText);
    const cleanSet = new Set(data.cleanPhones);

    const phoneKey = (row: Record<string, string>) => {
      const keys = Object.keys(row);
      return (
        keys.find((k) => /^phone/i.test(k)) ??
        keys.find((k) => /phone/i.test(k)) ??
        keys.find((k) => /mobile/i.test(k)) ??
        keys.find((k) => /cell/i.test(k)) ??
        keys[0]
      );
    };
    const pick = (row: Record<string, string>, ...patterns: RegExp[]) => {
      const keys = Object.keys(row);
      for (const p of patterns) {
        const k = keys.find((key) => p.test(key));
        if (k && row[k]) return row[k];
      }
      return "";
    };

    const result: ProcessedRow[] = [];
    let addressesAdjusted = 0;

    for (const row of rawRows) {
      const pk = phoneKey(row) ?? "";
      const rawPhone = row[pk] ?? "";
      const phone = cleanUsPhone(rawPhone);
      if (!cleanSet.has(phone)) continue;

      const fname = pick(row, /^fname$/i, /first.?name/i, /^name/i);
      const lname = pick(row, /^lname$/i, /last.?name/i);
      const email = pick(row, /^email/i, /e.?mail/i);
      const raw_address = pick(row, /^address_line_1$/i, /^address$/i, /^street/i, /^address1/i);
      const city = pick(row, /^city$/i);
      const state = pick(row, /^state$/i, /^st$/i);
      const zip = pick(row, /^zip_code$/i, /^zip$/i, /^postal/i);
      const offer_type = pick(row, /^offer.?type$/i, /^offer$/i);

      const pipelineRow = {
        phone, fname, lname, email,
        address_line_1: raw_address, city, state, zip_code: zip,
        drop_id: "", Source: STATIC_SOURCE, Campaign: STATIC_CAMPAIGN, Medium: STATIC_MEDIUM,
      };
      const adjusted_address = adjustAddressLength(pipelineRow);
      if (adjusted_address !== raw_address) addressesAdjusted++;

      result.push({
        phone, fname, lname, email,
        raw_address, adjusted_address,
        city, state, zip,
        source: STATIC_SOURCE,
        campaign: STATIC_CAMPAIGN,
        medium: STATIC_MEDIUM,
        offer_type,
      });
    }

    return { total: result.length, addressesAdjusted, rows: result };
  });

// ── Prepop validation (mirrors n8n: Generate Links → Prepop → Validation → Edit Fields) ─

export type PrepopRow = {
  phone: string;
  offer_type: string;
  /** PIIs before Palisade corrected them */
  fname_before: string; lname_before: string;
  address_before: string; city_before: string; state_before: string; zip_before: string;
  /** PIIs after extracting from Palisade's fixedPrepopUrl */
  fname_after: string; lname_after: string;
  address_after: string; city_after: string; state_after: string; zip_after: string;
  /** The validated affiliate prepop URL */
  prepop_url: string;
  validation_errors: string;
  validation_fixes: string;
  /** true if Palisade changed at least one PII field */
  changed: boolean;
};

export type PrepopValidationResult = {
  total: number;
  updated: number;
  noApiKey: boolean;
  rows: PrepopRow[];
};

/** Mirrors n8n nodes: Generate Links with Pre-pop → Prepop → Validation → Edit Fields */
export const runPrepopValidationFn = createServerFn({ method: "POST" })
  .inputValidator(
    z.object({
      rows: z.array(
        z.object({
          phone: z.string(),
          fname: z.string(),
          lname: z.string(),
          email: z.string(),
          adjusted_address: z.string(),
          city: z.string(),
          state: z.string(),
          zip: z.string(),
          source: z.string(),
          campaign: z.string(),
          medium: z.string(),
          offer_type: z.string().optional().default(""),
        }),
      ),
    }),
  )
  .handler(async ({ data }): Promise<PrepopValidationResult> => {
    // n8n "Prepop" node calls Palisade with NO auth header — matches that exactly.
    // PALISADE_API_KEY is optional; if set it is sent as Bearer token.
    const palisadeApiKey = process.env.PALISADE_API_KEY ?? "";

    // ── Step 1: Build affiliate prepop URLs (mirrors "Generate Links with Pre-pop") ──
    const urls = data.rows.map(
      (r) =>
        `https://go.americanendeavorrealty.com/aff_ad?campaign_id=278&hostNameId=20927&aff_id=276` +
        `&source=${encodeURIComponent(r.source)}` +
        `&aff_sub=` +
        `&aff_unique2=${encodeURIComponent(r.fname)}` +
        `&aff_sub3=${encodeURIComponent(r.lname)}` +
        `&aff_unique5=${encodeURIComponent(r.adjusted_address)}` +
        `&aff_sub4=${encodeURIComponent(r.city)}` +
        `&aff_sub5=${encodeURIComponent(r.state)}` +
        `&aff_unique1=${encodeURIComponent(r.zip)}` +
        `&aff_unique4=${encodeURIComponent(r.phone)}` +
        `&aff_unique3=${encodeURIComponent(r.email)}`,
    );

    // Helper: extract a decoded URL param value (mirrors n8n regex extraction in "Edit Fields")
    function extractParam(url: string, param: string): string {
      const match = url.match(new RegExp(`[?&]${param}=([^&]*)`));
      if (!match) return "";
      try { return decodeURIComponent(match[1].replace(/\+/g, " ")); }
      catch { return match[1]; }
    }

    // ── Step 2: POST all URLs to Palisade in one request (matches n8n "Prepop" node exactly) ──
    const headers: Record<string, string> = { "content-type": "application/json" };
    if (palisadeApiKey) headers.authorization = `Bearer ${palisadeApiKey}`;

    const res = await fetch("https://api.palisade.ai/checkout/prepop/v2/validate/batch", {
      method: "POST",
      headers,
      body: JSON.stringify({ urls }),
    });
    if (!res.ok) throw new Error(`Palisade API error: HTTP ${res.status}`);
    const json = (await res.json()) as { data?: { results?: unknown[] }; results?: unknown[] };
    const raw = json?.data?.results ?? json?.results;
    if (!Array.isArray(raw)) throw new Error("Palisade: unexpected response shape");

    const apiResults: Array<{ fixedPrepopUrl?: string; errors?: string[]; fixes?: string[] }> = raw.map(
      (item) => {
        const o = (item ?? {}) as Record<string, unknown>;
        return {
          fixedPrepopUrl: typeof o.fixedPrepopUrl === "string" ? o.fixedPrepopUrl : undefined,
          errors: Array.isArray(o.errors) ? (o.errors as string[]) : undefined,
          fixes: Array.isArray(o.fixes) ? (o.fixes as string[]) : undefined,
        };
      },
    );

    // ── Steps 3 + 4: Map fixed URLs back, extract corrected PIIs (mirrors "Validation" + "Edit Fields") ──
    let updated = 0;
    const rows: PrepopRow[] = data.rows.map((r, i) => {
      const fixed = apiResults[i];
      const fixedUrl = fixed?.fixedPrepopUrl ?? urls[i];

      const fname_after  = extractParam(fixedUrl, "aff_unique2") || r.fname;
      const lname_after  = extractParam(fixedUrl, "aff_sub3")    || r.lname;
      const address_after = extractParam(fixedUrl, "aff_unique5") || r.adjusted_address;
      const city_after   = extractParam(fixedUrl, "aff_sub4")    || r.city;
      const state_after  = extractParam(fixedUrl, "aff_sub5")    || r.state;
      const zip_after    = extractParam(fixedUrl, "aff_unique1")  || r.zip;

      const changed =
        fname_after !== r.fname || lname_after !== r.lname ||
        address_after !== r.adjusted_address || city_after !== r.city ||
        state_after !== r.state || zip_after !== r.zip;

      if (changed) updated++;

      return {
        phone: r.phone,
        offer_type: r.offer_type ?? "",
        fname_before: r.fname, fname_after,
        lname_before: r.lname, lname_after,
        address_before: r.adjusted_address, address_after,
        city_before: r.city, city_after,
        state_before: r.state, state_after,
        zip_before: r.zip, zip_after,
        prepop_url: fixedUrl,
        validation_errors: fixed?.errors?.join(", ") || "",
        validation_fixes: fixed?.fixes?.join(", ") || "",
        changed,
      };
    });

    return { total: data.rows.length, updated, noApiKey: false, rows };
  });

// ── Creative generation ───────────────────────────────────────────────────────

const CREATIVE_API_URL = "https://xfev4tntqd.execute-api.us-west-2.amazonaws.com/generate-sms";
const CREATIVE_BRAND = "CC Sub Account";

export type CreativeRow = {
  phone: string;
  offer_type: string;
  creative: string;
  /** true if the API returned a non-empty creative */
  success: boolean;
};

export type CreativeResult = {
  total: number;
  success: number;
  rows: CreativeRow[];
};

/**
 * Calls the creative generation API for each row.
 * brand is hardcoded to "CC Sub Account"; offer_type comes from the CSV column.
 * Runs up to 8 requests in parallel (same pattern as blacklist check).
 */
export const runCreativeFn = createServerFn({ method: "POST" })
  .inputValidator(
    z.object({
      rows: z.array(
        z.object({
          phone: z.string(),
          offer_type: z.string(),
        }),
      ),
    }),
  )
  .handler(async ({ data }): Promise<CreativeResult> => {
    const results: CreativeRow[] = new Array(data.rows.length);
    let successCount = 0;

    const CONCURRENCY = 8;
    let qi = 0;

    async function worker() {
      while (qi < data.rows.length) {
        const idx = qi++;
        const { phone, offer_type } = data.rows[idx];
        try {
          const res = await fetch(CREATIVE_API_URL, {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ brand: CREATIVE_BRAND, offer_type }),
          });
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          const json = (await res.json()) as Record<string, unknown>;
          // Accept whichever field the API returns the SMS text in
          const creative =
            (typeof json.creative === "string" ? json.creative : "") ||
            (typeof json.message === "string" ? json.message : "") ||
            (typeof json.sms === "string" ? json.sms : "") ||
            (typeof json.text === "string" ? json.text : "") ||
            (typeof json.body === "string" ? json.body : "") ||
            JSON.stringify(json);
          successCount++;
          results[idx] = { phone, offer_type, creative, success: true };
        } catch (err) {
          results[idx] = {
            phone,
            offer_type,
            creative: `Error: ${err instanceof Error ? err.message : String(err)}`,
            success: false,
          };
        }
      }
    }

    await Promise.all(Array.from({ length: Math.min(CONCURRENCY, data.rows.length) }, () => worker()));

    return { total: data.rows.length, success: successCount, rows: results };
  });

// ── Supabase persistence ──────────────────────────────────────────────────────

export type AudienceContactRow = {
  id: string;
  upload_id: string;
  phone: string;
  fname: string;
  lname: string;
  email: string;
  raw_address: string;
  adjusted_address: string;
  city: string;
  state: string;
  zip: string;
  source: string;
  campaign: string;
  medium: string;
  lifecycle: string;
  suppression: string;
  validation: string;
  created_at: string;
  upload_name: string;
};

/** Save a processed audience to Supabase and return the new upload_id. */
export const saveAudienceFn = createServerFn({ method: "POST" })
  .inputValidator(
    z.object({
      name: z.string().min(1).max(200),
      dropId: z.string().optional(),
      blTotal: z.number(),
      blClean: z.number(),
      blSuppressed: z.number(),
      rows: z.array(
        z.object({
          phone: z.string(),
          fname: z.string(),
          lname: z.string(),
          email: z.string(),
          raw_address: z.string(),
          adjusted_address: z.string(),
          city: z.string(),
          state: z.string(),
          zip: z.string(),
          source: z.string(),
          campaign: z.string(),
          medium: z.string(),
          offer_type: z.string().optional().default(""),
          creative: z.string().optional().default(""),
        }),
      ),
    }),
  )
  .handler(async ({ data }): Promise<{ uploadId: string; saved: number }> => {
    if (!isSupabaseConfigured()) {
      throw new Error(
        "Supabase is not configured. Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env, then restart the dev server.",
      );
    }
    const { data: upload, error: uploadError } = await supabase
      .from("audience_uploads")
      .insert({
        name: data.name,
        drop_id: data.dropId ?? null,
        source: STATIC_SOURCE,
        campaign: STATIC_CAMPAIGN,
        medium: STATIC_MEDIUM,
        total: data.blTotal,
        clean: data.blClean,
        suppressed: data.blSuppressed,
      })
      .select("id")
      .single();

    if (uploadError || !upload) {
      throw new Error(`Failed to create upload record: ${uploadError?.message ?? "unknown"}`);
    }

    const uploadId: string = upload.id;
    const contacts = data.rows.map((r) => ({
      upload_id: uploadId,
      phone: r.phone,
      fname: r.fname,
      lname: r.lname,
      email: r.email,
      raw_address: r.raw_address,
      adjusted_address: r.adjusted_address,
      city: r.city,
      state: r.state,
      zip: r.zip,
      source: r.source,
      campaign: r.campaign,
      medium: r.medium,
      offer_type: r.offer_type ?? "",
      creative: r.creative ?? "",
      lifecycle: "new",
      suppression: "none",
      validation: "pending",
    }));

    const CHUNK = 500;
    for (let i = 0; i < contacts.length; i += CHUNK) {
      const { error } = await supabase.from("audience_contacts").insert(contacts.slice(i, i + CHUNK));
      if (error) throw new Error(`Failed to insert contacts (chunk ${i}): ${error.message}`);
    }

    return { uploadId, saved: contacts.length };
  });

/** Fetch all audience contacts from Supabase for the Audience Library page. */
export const getAudienceFn = createServerFn({ method: "GET" }).handler(
  async (): Promise<AudienceContactRow[]> => {
    if (!isSupabaseConfigured()) return [];

    const { data, error } = await supabase
      .from("audience_contacts")
      .select(
        `id, upload_id, phone, fname, lname, email,
         raw_address, adjusted_address, city, state, zip,
         source, campaign, medium, lifecycle, suppression, validation, created_at,
         audience_uploads!inner(name)`,
      )
      .order("created_at", { ascending: false })
      .limit(5000);

    if (error) throw new Error(formatAutopilotDbError(error.message, "audience_contacts"));

    return (data ?? []).map((r) => ({
      id: r.id,
      upload_id: r.upload_id,
      phone: r.phone,
      fname: r.fname ?? "",
      lname: r.lname ?? "",
      email: r.email ?? "",
      raw_address: r.raw_address ?? "",
      adjusted_address: r.adjusted_address ?? "",
      city: r.city ?? "",
      state: r.state ?? "",
      zip: r.zip ?? "",
      source: r.source ?? "",
      campaign: r.campaign ?? "",
      medium: r.medium ?? "",
      lifecycle: r.lifecycle ?? "new",
      suppression: r.suppression ?? "none",
      validation: r.validation ?? "pending",
      created_at: r.created_at,
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      upload_name: (r as any).audience_uploads?.name ?? "",
    }));
  },
);

/** Delete a campaign upload and all its contacts (cascade). */
export const deleteCampaignFn = createServerFn({ method: "POST" })
  .inputValidator(z.object({ id: z.string().uuid() }))
  .handler(async ({ data }): Promise<{ ok: boolean }> => {
    if (!isSupabaseConfigured()) {
      throw new Error("Supabase is not configured.");
    }
    const { error } = await supabase.from("audience_uploads").delete().eq("id", data.id);
    if (error) throw new Error(`Failed to delete campaign: ${error.message}`);
    return { ok: true };
  });

/** Delete a single audience contact. */
export const deleteContactFn = createServerFn({ method: "POST" })
  .inputValidator(z.object({ id: z.string().uuid() }))
  .handler(async ({ data }): Promise<{ ok: boolean }> => {
    if (!isSupabaseConfigured()) {
      throw new Error("Supabase is not configured.");
    }
    const { error } = await supabase.from("audience_contacts").delete().eq("id", data.id);
    if (error) throw new Error(`Failed to delete contact: ${error.message}`);
    return { ok: true };
  });

export type CampaignUploadRow = {
  id: string;
  name: string;
  drop_id: string | null;
  source: string | null;
  campaign: string | null;
  medium: string | null;
  total: number;
  clean: number;
  suppressed: number;
  created_at: string;
};

/** Fetch all saved audience uploads to show as campaigns on the Campaigns page. */
export const getCampaignsFn = createServerFn({ method: "GET" }).handler(
  async (): Promise<CampaignUploadRow[]> => {
    if (!isSupabaseConfigured()) return [];

    const { data, error } = await supabase
      .from("audience_uploads")
      .select("id, name, drop_id, source, campaign, medium, total, clean, suppressed, created_at")
      .order("created_at", { ascending: false });

    if (error) throw new Error(formatAutopilotDbError(error.message, "audience_uploads"));

    return (data ?? []).map((r) => ({
      id: r.id,
      name: r.name,
      drop_id: r.drop_id ?? null,
      source: r.source ?? null,
      campaign: r.campaign ?? null,
      medium: r.medium ?? null,
      total: r.total ?? 0,
      clean: r.clean ?? 0,
      suppressed: r.suppressed ?? 0,
      created_at: r.created_at,
    }));
  },
);
