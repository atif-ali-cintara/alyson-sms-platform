// AI-driven capacity report generator. Calls Lovable AI Gateway server-side.

import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const InputSchema = z.object({
  startDate: z.string(),
  endDate: z.string(),
  platforms: z.array(
    z.object({
      name: z.string(),
      dailyUsed: z.number(),
      dailyCap: z.number(),
      monthlyUsed: z.number(),
      monthlyCap: z.number(),
      status: z.string(),
      cpm: z.number(),
    }),
  ),
  totals: z.object({
    sends: z.number(),
    delivered: z.number(),
    unsubs: z.number(),
    bounces: z.number(),
    revenue: z.number(),
    cost: z.number(),
  }),
  pacing: z.object({
    sendsToDate: z.number(),
    daysElapsed: z.number(),
    daysInMonth: z.number(),
    projected: z.number(),
    target: z.number(),
  }),
  compliance: z.object({
    unsubRate: z.number(),
    bounceRate: z.number(),
    stopReplies: z.number(),
    litigators: z.number(),
  }),
});

export const generateCapacityReport = createServerFn({ method: "POST" })
  .inputValidator((d) => InputSchema.parse(d))
  .handler(async ({ data }) => {
    const apiKey = process.env.LOVABLE_API_KEY;
    if (!apiKey) {
      return {
        narrative:
          "AI report generation is unavailable (LOVABLE_API_KEY not configured). Showing data summary only.",
        error: "missing_key" as const,
      };
    }

    const prompt = `You are an SMS deliverability analyst. Write a concise daily capacity report (markdown, ~250 words) for the period ${data.startDate} to ${data.endDate}.

Cover three sections with H3 headings: "Platform Status", "Pacing Analysis", "Compliance Outlook".

Use these inputs:
Platforms: ${JSON.stringify(data.platforms)}
Totals: ${JSON.stringify(data.totals)}
Pacing: ${JSON.stringify(data.pacing)} (project = sendsToDate / daysElapsed * daysInMonth)
Compliance: ${JSON.stringify(data.compliance)}

Rules:
- Flag any platform whose monthlyUsed/monthlyCap > 0.9 as at-risk.
- Call out unsubscribe rate >2.5%, bounce >1%, CPM >$10 explicitly.
- Mention pacing variance vs target as a percentage.
- End with 2-3 bulleted "Recommended actions".
- No preamble, no closing pleasantries.`;

    try {
      const res = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
        method: "POST",
        headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "google/gemini-3-flash-preview",
          messages: [
            { role: "system", content: "You are a precise SMS capacity analyst. Output markdown only." },
            { role: "user", content: prompt },
          ],
        }),
      });

      if (!res.ok) {
        const text = await res.text();
        console.error("AI gateway error", res.status, text);
        if (res.status === 429) return { narrative: "Rate limit reached. Please retry in a moment.", error: "rate_limit" as const };
        if (res.status === 402) return { narrative: "AI credits exhausted. Top up workspace credits to continue.", error: "payment" as const };
        return { narrative: "AI report generation failed.", error: "gateway" as const };
      }

      const json = (await res.json()) as { choices?: { message?: { content?: string } }[] };
      const narrative = json.choices?.[0]?.message?.content ?? "No report content returned.";
      return { narrative, error: null };
    } catch (e) {
      console.error("generateCapacityReport failed", e);
      return { narrative: "AI report generation failed.", error: "exception" as const };
    }
  });
