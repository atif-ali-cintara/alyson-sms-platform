import { Search, User, Settings, Shield, LogOut, ChevronDown } from "lucide-react";
import { NotificationsDropdown } from "@/products/analyst/components/notifications-dropdown";
import { useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { api } from "@/products/analyst/lib/api";
import { toast } from "sonner";
import { useUser } from "@/products/analyst/context/user-context";
import { ROLE_LABELS } from "@/products/analyst/lib/user-types";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
} from "@/components/ui/dropdown-menu";
import { useQuery } from "@tanstack/react-query";

export function TopBar() {
  const [q, setQ] = useState("");
  const [results, setResults] = useState<{
    campaigns: { id: string; name: string }[];
    phoneNumbers: { id: string; number: string }[];
    creatives: { id: string; copy: string }[];
  } | null>(null);
  const navigate = useNavigate();
  const { user, isAdmin, switchUser } = useUser();

  const { data: allUsers = [] } = useQuery({
    queryKey: ["users"],
    queryFn: api.listUsers,
    enabled: isAdmin,
  });

  const search = async (query: string) => {
    setQ(query);
    if (query.length < 2) {
      setResults(null);
      return;
    }
    try {
      const data = await api.search(query);
      setResults(data);
    } catch {
      toast.error("Search unavailable");
    }
  };

  const initials = user?.initials ?? "AO";

  return (
    <header
      className="bg-card border-b border-border flex items-center gap-4 justify-between sticky top-0 z-10"
      style={{ height: "var(--shell-header-h)", paddingInline: "var(--shell-header-px)" }}
    >
      <div className="flex-1 flex items-center relative">
        <div
          className="w-full flex items-center gap-2.5 bg-card border border-border px-4"
          style={{ height: "var(--search-h)", maxWidth: "var(--search-max-w)", borderRadius: "6px" }}
        >
          <Search className="h-[18px] w-[18px] text-[#9AA1AC]" />
          <input
            className="flex-1 outline-none bg-transparent text-sm placeholder:text-[#9AA1AC]"
            placeholder="Search campaigns, phone numbers, creatives…"
            value={q}
            onChange={(e) => void search(e.target.value)}
          />
          <kbd className="text-[11px] font-medium bg-muted border border-border rounded-md px-1.5 py-0.5 text-muted-foreground">
            ⌘K
          </kbd>
        </div>
        {results && (results.campaigns.length > 0 || results.phoneNumbers.length > 0 || results.creatives.length > 0) && (
          <div className="absolute top-full left-0 mt-1 w-full max-w-[var(--search-max-w)] rounded-md border border-border bg-card shadow-lg z-20 p-2 text-sm">
            {results.campaigns.slice(0, 3).map((c) => (
              <Link key={c.id} to="/campaigns/$id" params={{ id: c.id }} className="block px-2 py-1.5 hover:bg-accent rounded" onClick={() => setResults(null)}>
                Campaign · {c.name}
              </Link>
            ))}
            {results.phoneNumbers.slice(0, 2).map((p) => (
              <Link key={p.id} to="/phone-numbers" className="block px-2 py-1.5 hover:bg-accent rounded" onClick={() => setResults(null)}>
                Number · {p.number}
              </Link>
            ))}
            {results.creatives.slice(0, 2).map((cr) => (
              <Link key={cr.id} to="/creative" className="block px-2 py-1.5 hover:bg-accent rounded truncate" onClick={() => setResults(null)}>
                Creative · {cr.copy.slice(0, 40)}…
              </Link>
            ))}
          </div>
        )}
      </div>
      <div className="flex items-center gap-3">
        <span className="inline-flex items-center gap-1.5 h-6 px-2 text-xs font-medium rounded-full bg-success/10 text-success border border-success/20">
          <span className="h-1.5 w-1.5 rounded-full bg-success animate-pulse" />
          Pipeline live
        </span>
        <NotificationsDropdown />

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              className="h-8 w-8 rounded-full bg-gradient-to-br from-primary to-primary/60 flex items-center justify-center text-primary-foreground text-xs font-semibold ring-2 ring-transparent hover:ring-primary/30 transition-all focus:outline-none focus:ring-primary/40"
              aria-label="Account menu"
            >
              {initials}
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuLabel>
              <div className="font-semibold">{user?.name ?? "User"}</div>
              <div className="text-xs font-normal text-muted-foreground">{user?.email}</div>
              <div className="text-xs font-normal text-primary mt-0.5">{user ? ROLE_LABELS[user.role] : ""}</div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => void navigate({ to: "/account" })}>
              <User className="h-4 w-4 mr-2" />
              Account settings
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => void navigate({ to: "/settings" })}>
              <Settings className="h-4 w-4 mr-2" />
              App settings
            </DropdownMenuItem>
            {isAdmin && (
              <DropdownMenuItem onClick={() => void navigate({ to: "/account", search: { tab: "admin" } })}>
                <Shield className="h-4 w-4 mr-2" />
                Admin · Manage users
              </DropdownMenuItem>
            )}
            {isAdmin && allUsers.length > 1 && (
              <>
                <DropdownMenuSeparator />
                <DropdownMenuSub>
                  <DropdownMenuSubTrigger>
                    <ChevronDown className="h-4 w-4 mr-2" />
                    Switch user (demo)
                  </DropdownMenuSubTrigger>
                  <DropdownMenuSubContent>
                    {allUsers.filter((u) => u.role !== "system").map((u) => (
                      <DropdownMenuItem key={u.id} onClick={() => switchUser(u.id)}>
                        <span className="font-medium">{u.initials}</span>
                        <span className="ml-2">{u.name}</span>
                        <span className="ml-auto text-xs text-muted-foreground">{ROLE_LABELS[u.role]}</span>
                      </DropdownMenuItem>
                    ))}
                  </DropdownMenuSubContent>
                </DropdownMenuSub>
              </>
            )}
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={() => {
                toast.info("Signed out (demo)", { description: "Session cleared locally." });
              }}
            >
              <LogOut className="h-4 w-4 mr-2" />
              Sign out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
