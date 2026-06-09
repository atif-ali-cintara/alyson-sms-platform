import { createServerFn } from "@tanstack/react-start";
import { generateText } from "ai";
import { z } from "zod";
import { createLovableAiGatewayProvider } from "./ai-gateway.server";
import { RULES } from "./compliance";

const InputSchema = z.object({
  text: z.string().min(1).max(2000),
  sendStage: z.number().int().min(1).max(4).optional(),
  offerType: z.string().max(100).optional(),
  brand: z.string().max(200).optional(),
  issues: z.array(z.string().max(400)).max(20).optional(),
  channel: z.enum(["SMS", "Email", "Google Ads"]).optional(),
});

const OutputSchema = z.object({
  rewrites: z
    .array(z.object({ text: z.string(), whatChanged: z.string() }))
    .min(1)
    .max(3),
});

function extractJson(raw: string): unknown {
  let s = raw.replace(/```json\s*/gi, "").replace(/```\s*/g, "").trim();
  const start = s.search(/[{[]/);
  const end = Math.max(s.lastIndexOf("}"), s.lastIndexOf("]"));
  if (start === -1 || end === -1) throw new Error("AI response had no JSON");
  s = s.slice(start, end + 1).replace(/,\s*([}\]])/g, "$1");
  return JSON.parse(s);
}

export const rewriteCreative = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => InputSchema.parse(input))
  .handler(async ({ data }) => {
    const key = process.env.LOVABLE_API_KEY;
    if (!key) throw new Error("Missing LOVABLE_API_KEY");

    const rulesBlock = RULES.map(
      (r) => `- [${r.law} · ${r.severity}] ${r.title}: ${r.description}`,
    ).join("\n");

    const channel = data.channel ?? "SMS";

    const channelSystem: Record<string, string> = {
      SMS: `You are an SMS compliance copywriter for US homeowner real-estate outreach.
Rewrite the user's SMS creative so it satisfies TCPA, CTIA, FTC, CAN-SPAM, 10DLC and state mini-TCPA rules.

HARD RULES:
- Keep total expanded length under 155 characters (placeholders #fname#=6, #firstname#=8, #location#=12, #address_line1#=24, #customField1#=23, #link#=23).
- Always include opt-out language (e.g. "Reply STOP to opt out") on stage-1 sends; keep it on later stages when space allows.
- Identify the sender / brand when the original does.
- Only use these placeholders: #fname#, #firstname#, #lname#, #address_line1#, #location#, #city#, #state#, #link#, #customField1#. Do not invent new tokens.
- Never invent a literal URL — keep the existing #customField1# or #link# placeholder.
- Avoid SHAFT-C content, deceptive/guarantee claims, urgency/scarcity ("last chance", "act now"), over-specific claims ("guaranteed buyer"), public URL shorteners, ALL-CAPS runs, !!! / ???, emojis, and industry-sensitive terms (foreclosure, debt, auction).
- Do not reference automated/prerecorded outreach.
- Keep the message intent and offer type intact; do not change the angle.

COMPLIANCE RULES REFERENCE:
${rulesBlock}`,
      Email: `You are an Email compliance copywriter for US/Canada homeowner real-estate outreach.
Rewrite the user's email creative so it satisfies CAN-SPAM and CASL.

INPUT FORMAT: Original includes "Subject:", "Preheader:", body text, and "CTA:" lines. Preserve that same structure in each rewrite.

HARD RULES:
- Subject line ≤ 60 chars, no spam triggers (FREE, WIN, GUARANTEED, $$, !!!, ALL CAPS), no deceptive Re:/Fwd:.
- Body must reference an unsubscribe option (e.g. "Unsubscribe anytime" / "Manage preferences").
- Include a footer note "[Physical address in footer]" if the original lacks an address.
- Use descriptive link/CTA copy — never "click here".
- Keep merge tags as {{first_name}}, {{city}}, etc.; do not invent new ones.
- Avoid guarantees, urgency/scarcity, and deceptive claims.
- Keep the offer intent intact.`,
      "Google Ads": `You are a Google Ads compliance copywriter for US homeowner real-estate outreach.
Rewrite the user's Responsive Search Ad so it satisfies Google Ads policies and Restricted Content rules.

INPUT FORMAT: Original lists Headlines and Descriptions and a Final URL. Each rewrite "text" field MUST follow this exact structure:
Headlines:
- <headline 1>
- <headline 2>
- <headline 3>

Descriptions:
- <description 1>
- <description 2>

Final URL: <https url>

HARD RULES:
- Each headline ≤ 30 characters; provide at least 3 unique headlines.
- Each description ≤ 90 characters; provide at least 2.
- Final URL must start with https://; keep the original domain.
- No restricted vocabulary: guarantee, cure, miracle, risk-free, 100% safe, firearm, gambling, CBD/THC.
- No unsupported superlatives ("best", "#1", "cheapest", "top rated").
- No trigger words: "click here", "free money", "act now", "urgent", "last chance".
- No repeated punctuation (!!, ??), no ALL CAPS words.
- Keep keyword/offer intent intact.`,
    };

    const system = `${channelSystem[channel]}

Return 3 distinct compliant rewrites. For each, briefly state what you changed (missing unsubscribe added, urgency removed, headline trimmed, etc.).`;

    const userMsg = [
      `Original ${channel} creative:\n${data.text}`,
      data.sendStage ? `Send stage: ${data.sendStage}` : null,
      data.offerType ? `Offer type: ${data.offerType}` : null,
      data.brand ? `Brand: ${data.brand}` : null,
      data.issues && data.issues.length
        ? `Detected issues to fix:\n- ${data.issues.join("\n- ")}`
        : null,
    ]
      .filter(Boolean)
      .join("\n");

    const gateway = createLovableAiGatewayProvider(key);

    try {
      const { text } = await generateText({
        model: gateway("google/gemini-3-flash-preview"),
        system: system + `\n\nReturn ONLY valid JSON, no prose, no markdown fences. Shape:\n{"rewrites":[{"text":"...","whatChanged":"..."}, ... up to 3]}`,
        prompt: userMsg,
      });
      const parsed = OutputSchema.parse(extractJson(text));
      return parsed;
    } catch (err) {
      const status = (err as { status?: number; statusCode?: number })?.status ??
        (err as { statusCode?: number })?.statusCode;
      if (status === 429) throw new Error("AI rate limit reached. Please retry shortly.");
      if (status === 402) throw new Error("AI credits exhausted. Add credits in workspace settings.");
      throw err;
    }
  });
