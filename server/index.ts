import { config } from "dotenv";
config();

import { serve } from "@hono/node-server";
import { Hono } from "hono";
import { cors } from "hono/cors";
import * as data from "./data.js";
import * as users from "./users.js";
import * as notifications from "./notifications.js";

await data.ensureSeeded();

const app = new Hono().basePath("/api");
app.use("*", cors({ origin: "*" }));

async function actorFromRequest(c: { req: { header: (n: string) => string | undefined } }) {
  const id = Number(c.req.header("X-User-Id") ?? "1");
  return (await users.getUserById(id)) ?? (await users.getUserById(1))!;
}

app.get("/health", (c) =>
  c.json({ ok: true, backend: data.getBackend() }),
);

app.get("/users/me", async (c) => {
  const user = await actorFromRequest(c);
  return c.json({ user, privileges: users.getPrivileges(user.role) });
});

app.patch("/users/me", async (c) => {
  const actor = await actorFromRequest(c);
  const body = await c.req.json<{
    name?: string;
    email?: string;
    title?: string;
    department?: string;
    timezone?: string;
    notifyEmail?: boolean;
    notifyInApp?: boolean;
  }>();
  const updated = await users.updateUser(actor.id, body, actor);
  return c.json({ user: updated, privileges: users.getPrivileges(updated!.role) });
});

app.get("/users", async (c) => {
  const actor = await actorFromRequest(c);
  if (!users.isAdmin(actor)) return c.json({ error: "Admin access required" }, 403);
  const list = await users.getUsers();
  return c.json(list.map((u) => ({ ...u, privileges: users.getPrivileges(u.role) })));
});

app.patch("/users/:id", async (c) => {
  const actor = await actorFromRequest(c);
  if (!users.isAdmin(actor)) return c.json({ error: "Admin access required" }, 403);
  const id = Number(c.req.param("id"));
  const body = await c.req.json<{
    name?: string;
    email?: string;
    role?: users.UserRole;
    title?: string;
    department?: string;
    timezone?: string;
    notifyEmail?: boolean;
    notifyInApp?: boolean;
  }>();
  try {
    const updated = await users.updateUser(id, body, actor);
    if (!updated) return c.json({ error: "User not found" }, 404);
    return c.json({ user: updated, privileges: users.getPrivileges(updated.role) });
  } catch (e) {
    return c.json({ error: e instanceof Error ? e.message : "Update failed" }, 400);
  }
});

app.get("/notifications", async (c) => {
  const actor = await actorFromRequest(c);
  const list = await notifications.getNotifications(actor.id);
  const unread = list.filter((n) => !n.read).length;
  return c.json({ notifications: list, unread });
});

app.patch("/notifications/:id/read", async (c) => {
  const actor = await actorFromRequest(c);
  const id = Number(c.req.param("id"));
  const updated = await notifications.markNotificationRead(id, actor.id);
  if (!updated) return c.json({ error: "Notification not found" }, 404);
  return c.json(updated);
});

app.post("/notifications/read-all", async (c) => {
  const actor = await actorFromRequest(c);
  const count = await notifications.markAllNotificationsRead(actor.id);
  return c.json({ ok: true, count });
});

app.get("/overview", async (c) => {
  const from = c.req.query("from");
  const to = c.req.query("to");
  return c.json(await data.getOverview({ from, to }));
});

app.get("/clients", async (c) => c.json(await data.getClients()));

app.get("/campaigns", async (c) => {
  const status = c.req.query("status");
  const vertical = c.req.query("vertical");
  return c.json(await data.getCampaigns({ status, vertical }));
});

app.post("/campaigns", async (c) => {
  const body = await c.req.json<{
    campaignName: string;
    clientId: number;
    vertical: string;
    platformId: number;
    phoneNumberId: number;
    creativeId: number;
    audience?: string;
    landingPage?: string;
  }>();
  if (!body.campaignName || !body.clientId) {
    return c.json({ error: "campaignName and clientId are required" }, 400);
  }
  const campaign = await data.createCampaign(body);
  return c.json(campaign, 201);
});

app.get("/campaigns/:id", async (c) => {
  const campaign = await data.getCampaignById(c.req.param("id"));
  if (!campaign) return c.json({ error: "Not found" }, 404);
  return c.json(campaign);
});

app.patch("/campaigns/:id", async (c) => {
  const body = await c.req.json<{ status?: string }>();
  const campaign = await data.updateCampaignStatus(c.req.param("id"), body.status ?? "paused");
  return c.json(campaign);
});

app.delete("/campaigns/:id", async (c) => {
  if (data.getBackend() === "supabase") {
    const { sbDeleteCampaign } = await import("./supabase-repo.js");
    await sbDeleteCampaign(c.req.param("id"));
  } else {
    const { getDb } = await import("./db.js");
    const db = getDb();
    db.prepare("DELETE FROM campaign_sends WHERE campaign_id = ?").run(c.req.param("id"));
    db.prepare("DELETE FROM campaigns WHERE campaign_id = ?").run(c.req.param("id"));
  }
  return c.json({ ok: true });
});

app.post("/campaigns/:id/pause", async (c) => {
  const campaign = await data.updateCampaignStatus(c.req.param("id"), "paused");
  return c.json(campaign);
});

app.post("/campaigns/:id/rotate-number", async (c) => {
  const id = c.req.param("id");
  const phones = await data.getPhoneNumbers();
  const next = phones.find((p) => p.status === "Active");
  if (data.getBackend() === "supabase" && next) {
    const numId = Number(next.id.replace("pn_", ""));
    await import("./supabase-repo.js").then((m) => m.sbUpdateCampaign(id, { phone_number_id: numId }));
  }
  const campaign = await data.getCampaignById(id);
  return c.json({ ok: true, campaign });
});

app.post("/campaigns/:id/test-creative", async (c) => {
  const body = await c.req.json<{ creativeId?: number }>().catch(() => ({}));
  return c.json({ ok: true, message: `Test send scheduled with creative ${body.creativeId ?? 1}` });
});

app.get("/phone-numbers", async (c) => c.json(await data.getPhoneNumbers()));
app.get("/platforms", async (c) => c.json(await data.getPlatforms()));
app.get("/creatives", async (c) => c.json(await data.getCreatives()));

app.get("/recommendations", async (c) => c.json(await data.getRecommendations()));

app.patch("/recommendations/:id", async (c) => {
  const body = await c.req.json<{ status: string }>();
  const items = await data.patchRecommendation(c.req.param("id"), body.status);
  const item = items.find((r) => r.id === c.req.param("id"));
  return c.json(item ?? items[0]);
});

app.post("/recommendations/approve-bulk", async (c) => {
  const items = await data.getRecommendations();
  const risk = c.req.query("risk") ?? "low";
  for (const r of items.filter((x) => x.status === "Pending" && x.risk.toLowerCase() === risk)) {
    await data.patchRecommendation(r.id, "Approved");
  }
  return c.json(await data.getRecommendations());
});

app.get("/compliance", async (c) => {
  const campaignId = c.req.query("campaignId") ?? "c_1";
  return c.json(await data.getCompliance(campaignId));
});

app.post("/compliance/checks", async (c) => {
  const body = await c.req.json<{ campaignId?: string }>();
  const campaignId = body.campaignId ?? "c_1";
  if (data.getBackend() === "supabase") {
    const { getSupabase } = await import("./supabase.js");
    await getSupabase().from("compliance_check_results").insert({
      campaign_id: campaignId,
      creative_id: 2,
      stop_rate_risk: "medium",
      carrier_filtering_risk: "medium",
      overall_status: "warning",
      can_send: "needs_review",
      required_fixes: ["Re-run consent QA.", "Verify STOP language."],
    });
  }
  return c.json(await data.getCompliance(campaignId));
});

app.post("/compliance/approve-send", async (c) => {
  const body = await c.req.json<{ campaignId?: string }>();
  const campaignId = body.campaignId ?? "c_1";
  if (data.getBackend() === "supabase") {
    const { getSupabase } = await import("./supabase.js");
    await getSupabase().from("compliance_check_results").update({ can_send: "yes", overall_status: "approved" }).eq("campaign_id", campaignId);
  }
  return c.json(await data.getCompliance(campaignId));
});

app.post("/copilot/chat", async (c) => {
  const body = await c.req.json<{ message?: string }>();
  const overview = await data.getOverview();
  const q = String(body.message ?? "").toLowerCase();
  let text = `Delivery ${overview.kpis.deliveryRate}%, net profit $${overview.kpis.netProfit}.`;
  if (q.includes("today")) text = `Review ${(await data.getRecommendations()).filter((r) => r.status === "Pending").length} pending recommendations.`;
  return c.json({ role: "ai", text, metrics: [] });
});

app.get("/settings", async (c) => c.json(await data.getSettings()));
app.put("/settings", async (c) => c.json(await data.updateSettings(await c.req.json())));

app.get("/reports", async (c) => c.json(await data.getReports()));

app.get("/reports/summary", async (c) => {
  const from = c.req.query("from");
  const to = c.req.query("to");
  return c.json(await data.getReportingSummary({ from, to }));
});

app.post("/reports/custom", async (c) => {
  const body = await c.req.json<import("./report-types.js").CustomReportConfig>();
  if (!body.title?.trim() || !body.dateFrom || !body.dateTo) {
    return c.json({ error: "title, dateFrom, and dateTo are required" }, 400);
  }
  const report = await data.createCustomReport(body);
  return c.json(report, 201);
});

app.get("/reports/:id/download", async (c) => {
  const id = Number(c.req.param("id"));
  const format = (c.req.query("format") ?? "csv") as "csv" | "json" | "pdf";
  const from = c.req.query("from");
  const to = c.req.query("to");
  try {
    const content = await data.downloadReport(id, format, { from, to });
    const type = format === "json" ? "application/json" : format === "pdf" ? "application/pdf" : "text/csv";
    const ext = format;
    return c.text(content, 200, {
      "Content-Type": type,
      "Content-Disposition": `attachment; filename="report-${id}.${ext}"`,
    });
  } catch {
    return c.json({ error: "Report not found" }, 404);
  }
});

app.get("/export/overview", async (c) => {
  const format = (c.req.query("format") ?? "csv") as "csv" | "json" | "pdf";
  const from = c.req.query("from");
  const to = c.req.query("to");
  const overview = await data.getOverview({ from, to });
  const content = data.exportOverview(overview, format);
  const type = format === "json" ? "application/json" : format === "pdf" ? "application/pdf" : "text/csv";
  const ext = format === "json" ? "json" : format === "pdf" ? "pdf" : "csv";
  return c.text(content, 200, {
    "Content-Type": type,
    "Content-Disposition": `attachment; filename="overview-export.${ext}"`,
  });
});

app.get("/search", async (c) => {
  const q = (c.req.query("q") ?? "").toLowerCase();
  const campaigns = (await data.getCampaigns()).filter((x) => x.name.toLowerCase().includes(q) || x.client.toLowerCase().includes(q));
  const phoneNumbers = (await data.getPhoneNumbers()).filter((x) => x.number.includes(q));
  const creatives = (await data.getCreatives()).filter((x) => x.copy.toLowerCase().includes(q));
  return c.json({ campaigns, phoneNumbers, creatives });
});

const port = Number(process.env.PORT ?? 3001);
console.log(`API [${data.getBackend()}] http://localhost:${port}`);
serve({ fetch: app.fetch, port });
