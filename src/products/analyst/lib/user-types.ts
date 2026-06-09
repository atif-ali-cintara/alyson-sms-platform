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

export const ROLE_LABELS: Record<UserRole, string> = {
  admin: "Admin",
  operator: "Operator",
  analyst: "Analyst",
  system: "System",
};

export const PRIVILEGE_LABELS: Record<string, string> = {
  manage_users: "Manage users & roles",
  manage_app_settings: "Edit app settings",
  approve_compliance: "Compliance overrides",
  manage_campaigns: "Create & manage campaigns",
  approve_recommendations: "Approve AI recommendations",
  export_reports: "Export reports",
  view_all_data: "View all data",
};
