import { getDb } from "./db.js";
import { getBackend } from "./data.js";
import { getSupabase } from "./supabase.js";

export type NotificationType = "recommendation" | "compliance" | "campaign" | "report" | "phone" | "system";

export type AppNotification = {
  id: number;
  type: NotificationType;
  title: string;
  body: string;
  href: string | null;
  read: boolean;
  createdAt: string;
};

function mapRow(r: Record<string, unknown>): AppNotification {
  return {
    id: Number(r.notification_id),
    type: String(r.type ?? "system") as NotificationType,
    title: String(r.title ?? ""),
    body: String(r.body ?? ""),
    href: r.href != null ? String(r.href) : null,
    read: Boolean(r.read ?? 0),
    createdAt: String(r.created_at ?? new Date().toISOString()),
  };
}

const SEED_NOTIFICATIONS: Omit<AppNotification, "id" | "read" | "createdAt">[] = [
  {
    type: "recommendation",
    title: "Rotate sending number",
    body: "AI recommends rotating the number on Summer Debt Relief to reduce stop-rate risk.",
    href: "/recommendations",
  },
  {
    type: "recommendation",
    title: "Switch platform for higher delivery",
    body: "Pending approval: move Health Promo to Platform B for +2.1% delivery.",
    href: "/recommendations",
  },
  {
    type: "recommendation",
    title: "Creative variant suggested",
    body: "New compliant copy variant ready for A/B test on Auto Insurance blast.",
    href: "/recommendations",
  },
  {
    type: "compliance",
    title: "Compliance review required",
    body: "Summer Debt Relief send blocked until TCPA consent QA is resolved.",
    href: "/compliance",
  },
  {
    type: "campaign",
    title: "Campaign performance alert",
    body: "Health Promo CTR dropped 18% vs. 7-day average — review sends.",
    href: "/campaigns/c_2",
  },
  {
    type: "phone",
    title: "Number warm-up complete",
    body: "+1 (555) 014-2201 finished warm-up and is ready for production sends.",
    href: "/phone-numbers",
  },
  {
    type: "report",
    title: "Weekly performance report ready",
    body: "Your custom cross-campaign ROI report finished generating.",
    href: "/reports",
  },
  {
    type: "system",
    title: "Pipeline sync completed",
    body: "All platform metrics refreshed successfully at 06:00 ET.",
    href: null,
  },
];

export async function seedNotificationsIfEmpty() {
  if (getBackend() === "supabase") {
    const sb = getSupabase();
    const { count } = await sb.from("notifications").select("*", { count: "exact", head: true });
    if ((count ?? 0) > 0) return;
    await sb.from("notifications").insert(
      SEED_NOTIFICATIONS.map((n, i) => ({
        user_id: null,
        type: n.type,
        title: n.title,
        body: n.body,
        href: n.href,
        read: i >= SEED_NOTIFICATIONS.length - 2 ? 1 : 0,
        created_at: new Date(Date.now() - (SEED_NOTIFICATIONS.length - i) * 3600_000).toISOString(),
      })),
    );
    return;
  }

  const db = getDb();
  const count = (db.prepare("SELECT COUNT(*) as c FROM notifications").get() as { c: number }).c;
  if (count > 0) return;

  const insert = db.prepare(
    `INSERT INTO notifications (user_id, type, title, body, href, read, created_at)
     VALUES (?, ?, ?, ?, ?, ?, datetime('now', ?))`,
  );
  SEED_NOTIFICATIONS.forEach((n, i) => {
    const hoursAgo = `-${SEED_NOTIFICATIONS.length - i} hours`;
    insert.run(null, n.type, n.title, n.body, n.href, i >= SEED_NOTIFICATIONS.length - 2 ? 1 : 0, hoursAgo);
  });
}

export async function getNotifications(userId: number): Promise<AppNotification[]> {
  if (getBackend() === "supabase") {
    const { data, error } = await getSupabase()
      .from("notifications")
      .select("*")
      .or(`user_id.is.null,user_id.eq.${userId}`)
      .order("created_at", { ascending: false });
    if (error) throw error;
    return (data ?? []).map((r) => mapRow(r as Record<string, unknown>));
  }
  const rows = getDb()
    .prepare(
      `SELECT * FROM notifications WHERE user_id IS NULL OR user_id = ?
       ORDER BY created_at DESC`,
    )
    .all(userId) as Record<string, unknown>[];
  return rows.map(mapRow);
}

export async function markNotificationRead(id: number, userId: number): Promise<AppNotification | null> {
  if (getBackend() === "supabase") {
    const sb = getSupabase();
    const { data: existing } = await sb.from("notifications").select("*").eq("notification_id", id).maybeSingle();
    if (!existing) return null;
    const row = existing as { user_id: number | null };
    if (row.user_id != null && row.user_id !== userId) return null;
    const { data, error } = await sb
      .from("notifications")
      .update({ read: 1 })
      .eq("notification_id", id)
      .select()
      .single();
    if (error || !data) return null;
    return mapRow(data as Record<string, unknown>);
  }
  const db = getDb();
  const row = db.prepare("SELECT * FROM notifications WHERE notification_id = ?").get(id) as
    | Record<string, unknown>
    | undefined;
  if (!row) return null;
  if (row.user_id != null && Number(row.user_id) !== userId) return null;
  db.prepare("UPDATE notifications SET read = 1 WHERE notification_id = ?").run(id);
  return mapRow(db.prepare("SELECT * FROM notifications WHERE notification_id = ?").get(id) as Record<string, unknown>);
}

export async function markAllNotificationsRead(userId: number): Promise<number> {
  if (getBackend() === "supabase") {
    const { data } = await getSupabase()
      .from("notifications")
      .update({ read: 1 })
      .or(`user_id.is.null,user_id.eq.${userId}`)
      .eq("read", 0)
      .select("notification_id");
    return data?.length ?? 0;
  }
  const result = getDb()
    .prepare(`UPDATE notifications SET read = 1 WHERE (user_id IS NULL OR user_id = ?) AND read = 0`)
    .run(userId);
  return result.changes;
}
