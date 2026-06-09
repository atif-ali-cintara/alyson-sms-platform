import { getDb } from "./db.js";
import { getBackend } from "./data.js";
import { getSupabase } from "./supabase.js";

export type UserRole = "admin" | "operator" | "analyst" | "system";

export type AppUser = {
  id: number;
  email: string;
  name: string;
  role: UserRole;
  title: string;
  department: string;
  timezone: string;
  notifyEmail: boolean;
  notifyInApp: boolean;
  initials: string;
};

const ROLE_PRIVILEGES: Record<UserRole, string[]> = {
  admin: [
    "manage_users",
    "manage_app_settings",
    "approve_compliance",
    "manage_campaigns",
    "approve_recommendations",
    "export_reports",
    "view_all_data",
  ],
  operator: [
    "manage_campaigns",
    "approve_recommendations",
    "export_reports",
    "view_all_data",
  ],
  analyst: ["view_all_data", "export_reports"],
  system: ["view_all_data"],
};

function mapRow(r: Record<string, unknown>): AppUser {
  const name = String(r.name ?? "");
  const initials =
    String(r.initials ?? "") ||
    name
      .split(" ")
      .map((w) => w[0])
      .join("")
      .slice(0, 2)
      .toUpperCase();
  return {
    id: Number(r.user_id),
    email: String(r.email ?? ""),
    name,
    role: String(r.role ?? "analyst") as UserRole,
    title: String(r.title ?? ""),
    department: String(r.department ?? ""),
    timezone: String(r.timezone ?? "America/New_York"),
    notifyEmail: Boolean(r.notify_email ?? 1),
    notifyInApp: Boolean(r.notify_in_app ?? 1),
    initials,
  };
}

export function getPrivileges(role: UserRole): string[] {
  return ROLE_PRIVILEGES[role] ?? [];
}

export function isAdmin(user: AppUser): boolean {
  return user.role === "admin";
}

export async function getUserById(id: number): Promise<AppUser | null> {
  if (getBackend() === "supabase") {
    const { data, error } = await getSupabase().from("users").select("*").eq("user_id", id).maybeSingle();
    if (error || !data) return null;
    return mapRow(data as Record<string, unknown>);
  }
  const row = getDb().prepare("SELECT * FROM users WHERE user_id = ?").get(id) as Record<string, unknown> | undefined;
  return row ? mapRow(row) : null;
}

export async function getUsers(): Promise<AppUser[]> {
  if (getBackend() === "supabase") {
    const { data, error } = await getSupabase().from("users").select("*").order("name");
    if (error) throw error;
    return (data ?? []).map((r) => mapRow(r as Record<string, unknown>));
  }
  const rows = getDb().prepare("SELECT * FROM users ORDER BY name").all() as Record<string, unknown>[];
  return rows.map(mapRow);
}

export async function updateUser(
  id: number,
  patch: Partial<{
    name: string;
    email: string;
    role: UserRole;
    title: string;
    department: string;
    timezone: string;
    notifyEmail: boolean;
    notifyInApp: boolean;
  }>,
  actor?: AppUser,
): Promise<AppUser | null> {
  if (patch.role && actor && !isAdmin(actor) && actor.id !== id) {
    throw new Error("Only admins can change user roles");
  }
  if (patch.role && actor && !isAdmin(actor) && actor.id === id) {
    throw new Error("You cannot change your own role");
  }

  const fields: string[] = [];
  const values: unknown[] = [];

  if (patch.name !== undefined) {
    fields.push("name = ?");
    values.push(patch.name);
  }
  if (patch.email !== undefined) {
    fields.push("email = ?");
    values.push(patch.email);
  }
  if (patch.role !== undefined) {
    fields.push("role = ?");
    values.push(patch.role);
  }
  if (patch.title !== undefined) {
    fields.push("title = ?");
    values.push(patch.title);
  }
  if (patch.department !== undefined) {
    fields.push("department = ?");
    values.push(patch.department);
  }
  if (patch.timezone !== undefined) {
    fields.push("timezone = ?");
    values.push(patch.timezone);
  }
  if (patch.notifyEmail !== undefined) {
    fields.push("notify_email = ?");
    values.push(patch.notifyEmail ? 1 : 0);
  }
  if (patch.notifyInApp !== undefined) {
    fields.push("notify_in_app = ?");
    values.push(patch.notifyInApp ? 1 : 0);
  }

  if (fields.length === 0) return getUserById(id);

  if (getBackend() === "supabase") {
    const sbPatch: Record<string, unknown> = { updated_at: new Date().toISOString() };
    if (patch.name !== undefined) sbPatch.name = patch.name;
    if (patch.email !== undefined) sbPatch.email = patch.email;
    if (patch.role !== undefined) sbPatch.role = patch.role;
    if (patch.title !== undefined) sbPatch.title = patch.title;
    if (patch.department !== undefined) sbPatch.department = patch.department;
    if (patch.timezone !== undefined) sbPatch.timezone = patch.timezone;
    if (patch.notifyEmail !== undefined) sbPatch.notify_email = patch.notifyEmail;
    if (patch.notifyInApp !== undefined) sbPatch.notify_in_app = patch.notifyInApp;
    const { error } = await getSupabase().from("users").update(sbPatch).eq("user_id", id);
    if (error) throw error;
    return getUserById(id);
  }

  values.push(id);
  getDb()
    .prepare(`UPDATE users SET ${fields.join(", ")}, updated_at = datetime('now') WHERE user_id = ?`)
    .run(...values);
  return getUserById(id);
}

export async function seedUsersIfEmpty() {
  const users = await getUsers();
  if (users.length > 0) return;

  const defaults = [
    { email: "anya@alyson.ai", name: "Anya O.", role: "admin", title: "Head of SMS Ops", department: "Operations", initials: "AO" },
    { email: "marcus@alyson.ai", name: "Marcus P.", role: "operator", title: "Campaign Manager", department: "Growth", initials: "MP" },
    { email: "lila@alyson.ai", name: "Lila K.", role: "analyst", title: "SMS Analyst", department: "Analytics", initials: "LK" },
    { email: "compliance@alyson.ai", name: "Compliance Bot", role: "system", title: "Automated", department: "System", initials: "CB" },
  ];

  if (getBackend() === "supabase") {
    await getSupabase().from("users").insert(
      defaults.map((u) => ({
        ...u,
        timezone: "America/New_York",
        notify_email: true,
        notify_in_app: true,
      })),
    );
  } else {
    const db = getDb();
    const stmt = db.prepare(
      `INSERT INTO users (email, name, role, title, department, timezone, notify_email, notify_in_app, initials)
       VALUES (?, ?, ?, ?, ?, 'America/New_York', 1, 1, ?)`,
    );
    for (const u of defaults) stmt.run(u.email, u.name, u.role, u.title, u.department, u.initials);
  }
}
