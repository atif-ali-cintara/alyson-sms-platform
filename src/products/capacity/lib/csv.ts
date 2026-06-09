// Lightweight CSV utilities — parse / serialize / download in the browser.

export type CsvRow = Record<string, string>;

export function parseCsv(text: string): CsvRow[] {
  const rows: string[][] = [];
  let cur: string[] = [];
  let val = "";
  let inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inQuotes) {
      if (c === '"' && text[i + 1] === '"') { val += '"'; i++; }
      else if (c === '"') inQuotes = false;
      else val += c;
    } else {
      if (c === '"') inQuotes = true;
      else if (c === ",") { cur.push(val); val = ""; }
      else if (c === "\n") { cur.push(val); rows.push(cur); cur = []; val = ""; }
      else if (c === "\r") { /* skip */ }
      else val += c;
    }
  }
  if (val.length > 0 || cur.length > 0) { cur.push(val); rows.push(cur); }
  if (rows.length === 0) return [];
  const headers = rows[0].map((h) => h.trim());
  return rows.slice(1)
    .filter((r) => r.some((c) => c.trim().length > 0))
    .map((r) => {
      const o: CsvRow = {};
      headers.forEach((h, i) => (o[h] = (r[i] ?? "").trim()));
      return o;
    });
}

export function toCsv(rows: Record<string, string | number>[], headers?: string[]): string {
  if (rows.length === 0) return (headers ?? []).join(",") + "\n";
  const cols = headers ?? Object.keys(rows[0]);
  const escape = (v: string | number | undefined) => {
    const s = v == null ? "" : String(v);
    if (/[",\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
    return s;
  };
  const lines = [cols.join(",")];
  for (const r of rows) lines.push(cols.map((c) => escape(r[c])).join(","));
  return lines.join("\n") + "\n";
}

export function downloadCsv(filename: string, content: string) {
  const blob = new Blob([content], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function downloadText(filename: string, content: string, mime = "text/plain;charset=utf-8") {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

// Normalize phone to digits only for de-duplication.
export function normalizePhone(p: string): string {
  return (p || "").replace(/[^\d]/g, "");
}

export type ScrubInput = {
  phone: string;
  firstName?: string;
  lastName?: string;
  city?: string;
  address?: string;
  status?: string;
};

export type ScrubResult = {
  kept: ScrubInput[];
  removed: (ScrubInput & { reason: string })[];
  stats: { total: number; kept: number; optOut: number; litigator: number; duplicate: number; invalid: number };
};

const LITIGATOR_KEYWORDS = ["sue", "attorney", "tcpa", "lawyer", "lawsuit", "legal action"];
const OPTOUT_VALUES = new Set(["stop", "opt-out", "optout", "unsubscribed", "do not contact"]);

export function scrubAudience(rows: ScrubInput[], suppressionPhones: Set<string> = new Set()): ScrubResult {
  const kept: ScrubInput[] = [];
  const removed: (ScrubInput & { reason: string })[] = [];
  const seen = new Set<string>();
  let optOut = 0, litigator = 0, duplicate = 0, invalid = 0;

  for (const r of rows) {
    const phone = normalizePhone(r.phone);
    if (!phone || phone.length < 10) {
      invalid++; removed.push({ ...r, reason: "Invalid phone number" }); continue;
    }
    if (seen.has(phone)) {
      duplicate++; removed.push({ ...r, reason: "Duplicate phone" }); continue;
    }
    const status = (r.status || "").toLowerCase();
    if (OPTOUT_VALUES.has(status) || suppressionPhones.has(phone)) {
      optOut++; removed.push({ ...r, reason: "Opt-out / suppression" }); seen.add(phone); continue;
    }
    if (LITIGATOR_KEYWORDS.some((k) => status.includes(k))) {
      litigator++; removed.push({ ...r, reason: "Litigator flag" }); seen.add(phone); continue;
    }
    seen.add(phone);
    kept.push({ ...r, phone });
  }

  return {
    kept,
    removed,
    stats: { total: rows.length, kept: kept.length, optOut, litigator, duplicate, invalid },
  };
}

// Map a CSV row (any case) into a ScrubInput.
export function mapCsvRow(row: CsvRow): ScrubInput {
  const get = (...keys: string[]): string => {
    for (const k of keys) {
      for (const real of Object.keys(row)) {
        if (real.toLowerCase().replace(/[\s_-]/g, "") === k.toLowerCase().replace(/[\s_-]/g, ""))
          return row[real];
      }
    }
    return "";
  };
  return {
    phone: get("phone", "phonenumber", "mobile"),
    firstName: get("firstname", "first"),
    lastName: get("lastname", "last"),
    city: get("city"),
    address: get("address", "addressline1", "address1"),
    status: get("status"),
  };
}
