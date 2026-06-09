import { createFileRoute, Link } from "@tanstack/react-router";
import { PageHeader } from "@/products/analyst/components/page-header";
import { Card, CardHeader } from "@/products/analyst/components/card";
import { Badge } from "@/products/analyst/components/badge";
import { CtaButton } from "@/products/analyst/components/cta-button";
import { PageLoading } from "@/products/analyst/components/page-loading";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useUser } from "@/products/analyst/context/user-context";
import { api } from "@/products/analyst/lib/api";
import { ROLE_LABELS, PRIVILEGE_LABELS, type UserRole } from "@/products/analyst/lib/user-types";
import { toast } from "sonner";
import { useState, useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Shield, User, Bell, Users, Check } from "lucide-react";

export const Route = createFileRoute("/apps/analyst/account")({
  component: AccountPage,
  validateSearch: (s: Record<string, unknown>) => ({
    tab: typeof s.tab === "string" ? s.tab : undefined,
  }),
});

const TIMEZONES = [
  "America/New_York",
  "America/Chicago",
  "America/Denver",
  "America/Los_Angeles",
  "Europe/London",
  "Europe/Paris",
  "Asia/Tokyo",
  "UTC",
];

function AccountPage() {
  const { tab: searchTab } = Route.useSearch();
  const defaultTab = searchTab === "admin" ? "admin" : "profile";
  const { user, privileges, isAdmin, isLoading, refreshUser } = useUser();
  const qc = useQueryClient();

  const [profile, setProfile] = useState({
    name: "",
    email: "",
    title: "",
    department: "",
    timezone: "America/New_York",
    notifyEmail: true,
    notifyInApp: true,
  });
  const [saving, setSaving] = useState(false);

  const { data: allUsers = [], isLoading: usersLoading } = useQuery({
    queryKey: ["users"],
    queryFn: api.listUsers,
    enabled: isAdmin,
  });

  useEffect(() => {
    if (user) {
      setProfile({
        name: user.name,
        email: user.email,
        title: user.title,
        department: user.department,
        timezone: user.timezone,
        notifyEmail: user.notifyEmail,
        notifyInApp: user.notifyInApp,
      });
    }
  }, [user]);

  if (isLoading || !user) return <PageLoading label="Loading account…" />;

  const saveProfile = async () => {
    setSaving(true);
    try {
      await api.updateCurrentUser(profile);
      refreshUser();
      toast.success("Profile updated");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Save failed");
    } finally {
      setSaving(false);
    }
  };

  const updateUserRole = async (userId: number, role: UserRole) => {
    try {
      await api.updateUser(userId, { role });
      void qc.invalidateQueries({ queryKey: ["users"] });
      toast.success("Role updated");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Update failed");
    }
  };

  return (
    <>
      <PageHeader
        title="Account"
        subtitle={`Signed in as ${user.name} · ${ROLE_LABELS[user.role]}`}
        actions={
          <CtaButton variant="primary" onClick={() => void saveProfile()} disabled={saving}>
            {saving ? "Saving…" : "Save changes"}
          </CtaButton>
        }
      />
      <div className="px-6 pb-10">
        <Tabs defaultValue={defaultTab} className="space-y-4">
          <TabsList>
            <TabsTrigger value="profile" className="gap-1.5"><User className="h-3.5 w-3.5" />Profile</TabsTrigger>
            <TabsTrigger value="notifications" className="gap-1.5"><Bell className="h-3.5 w-3.5" />Notifications</TabsTrigger>
            <TabsTrigger value="access" className="gap-1.5"><Shield className="h-3.5 w-3.5" />Your access</TabsTrigger>
            {isAdmin && (
              <TabsTrigger value="admin" className="gap-1.5"><Users className="h-3.5 w-3.5" />Admin · Users</TabsTrigger>
            )}
          </TabsList>

          <TabsContent value="profile">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 max-w-4xl">
              <Card>
                <CardHeader title="Profile" subtitle="Your name and contact details visible across the workspace." />
                <div className="p-5 space-y-4">
                  <div className="flex items-center gap-4 pb-4 border-b border-border">
                    <div className="h-14 w-14 rounded-full bg-gradient-to-br from-primary to-primary/60 flex items-center justify-center text-primary-foreground text-lg font-semibold">
                      {user.initials}
                    </div>
                    <div>
                      <div className="font-semibold">{user.name}</div>
                      <Badge tone={user.role === "admin" ? "brand" : "neutral"}>{ROLE_LABELS[user.role]}</Badge>
                    </div>
                  </div>
                  <Field label="Full name" value={profile.name} onChange={(v) => setProfile((p) => ({ ...p, name: v }))} />
                  <Field label="Email" value={profile.email} onChange={(v) => setProfile((p) => ({ ...p, email: v }))} />
                  <Field label="Job title" value={profile.title} onChange={(v) => setProfile((p) => ({ ...p, title: v }))} />
                  <Field label="Department" value={profile.department} onChange={(v) => setProfile((p) => ({ ...p, department: v }))} />
                  <div>
                    <Label>Timezone</Label>
                    <Select value={profile.timezone} onValueChange={(v) => setProfile((p) => ({ ...p, timezone: v }))}>
                      <SelectTrigger className="mt-1.5"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {TIMEZONES.map((tz) => (
                          <SelectItem key={tz} value={tz}>{tz}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </Card>
              <Card>
                <CardHeader title="Workspace links" />
                <div className="p-5 space-y-2 text-sm">
                  <Link to="/apps/analyst/settings" className="block rounded-md border border-border px-3 py-2 hover:bg-accent">
                    App settings — thresholds & workflow rules
                  </Link>
                  <p className="text-xs text-muted-foreground px-1 pt-2">
                    Campaign thresholds and approval rules are managed separately from your personal account.
                  </p>
                </div>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="notifications">
            <Card className="max-w-xl">
              <CardHeader title="Notification preferences" />
              <div className="p-5 space-y-4">
                <ToggleRow
                  label="Email notifications"
                  description="Campaign alerts, compliance warnings, and daily digests."
                  checked={profile.notifyEmail}
                  onCheckedChange={(v) => setProfile((p) => ({ ...p, notifyEmail: v }))}
                />
                <ToggleRow
                  label="In-app notifications"
                  description="Bell icon alerts and recommendation queue updates."
                  checked={profile.notifyInApp}
                  onCheckedChange={(v) => setProfile((p) => ({ ...p, notifyInApp: v }))}
                />
              </div>
            </Card>
          </TabsContent>

          <TabsContent value="access">
            <Card className="max-w-xl">
              <CardHeader title="Your privileges" subtitle={`Granted by your ${ROLE_LABELS[user.role]} role.`} />
              <div className="p-5 space-y-2">
                {privileges.map((p) => (
                  <div key={p} className="flex items-center gap-2 text-sm py-1.5">
                    <Check className="h-4 w-4 text-success shrink-0" />
                    {PRIVILEGE_LABELS[p] ?? p}
                  </div>
                ))}
              </div>
            </Card>
          </TabsContent>

          {isAdmin && (
            <TabsContent value="admin">
              <Card>
                <CardHeader
                  title="User management"
                  subtitle="Assign roles and privileges. Only admins can modify other users."
                />
                {usersLoading ? (
                  <PageLoading label="Loading users…" />
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead className="bg-muted/50 border-b border-border">
                        <tr className="h-10 text-xs uppercase tracking-wider text-muted-foreground">
                          <th className="px-4 text-left">User</th>
                          <th className="px-4 text-left">Email</th>
                          <th className="px-4 text-left">Department</th>
                          <th className="px-4 text-left">Role</th>
                          <th className="px-4 text-left">Privileges</th>
                        </tr>
                      </thead>
                      <tbody>
                        {allUsers.map((u) => (
                          <tr key={u.id} className="border-b border-border last:border-0 h-14 text-sm hover:bg-accent/30">
                            <td className="px-4">
                              <div className="flex items-center gap-2">
                                <span className="h-7 w-7 rounded-full bg-muted flex items-center justify-center text-[10px] font-semibold">
                                  {u.initials}
                                </span>
                                <span className="font-medium">{u.name}</span>
                                {u.id === user.id && <Badge tone="brand">You</Badge>}
                              </div>
                            </td>
                            <td className="px-4 text-muted-foreground">{u.email}</td>
                            <td className="px-4 text-muted-foreground">{u.department}</td>
                            <td className="px-4">
                              <Select
                                value={u.role}
                                onValueChange={(role) => void updateUserRole(u.id, role as UserRole)}
                                disabled={u.id === user.id}
                              >
                                <SelectTrigger className="h-8 w-[130px]"><SelectValue /></SelectTrigger>
                                <SelectContent>
                                  {(Object.keys(ROLE_LABELS) as UserRole[]).filter((r) => r !== "system").map((r) => (
                                    <SelectItem key={r} value={r}>{ROLE_LABELS[r]}</SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            </td>
                            <td className="px-4 text-xs text-muted-foreground max-w-[200px]">
                              {u.privileges.slice(0, 3).map((p) => PRIVILEGE_LABELS[p] ?? p).join(", ")}
                              {u.privileges.length > 3 ? "…" : ""}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </Card>
            </TabsContent>
          )}
        </Tabs>
      </div>
    </>
  );
}

function Field({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <div>
      <Label>{label}</Label>
      <Input value={value} onChange={(e) => onChange(e.target.value)} className="mt-1.5" />
    </div>
  );
}

function ToggleRow({
  label,
  description,
  checked,
  onCheckedChange,
}: {
  label: string;
  description: string;
  checked: boolean;
  onCheckedChange: (v: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-4">
      <div>
        <div className="text-sm font-medium">{label}</div>
        <p className="text-xs text-muted-foreground mt-0.5">{description}</p>
      </div>
      <Switch checked={checked} onCheckedChange={onCheckedChange} />
    </div>
  );
}
