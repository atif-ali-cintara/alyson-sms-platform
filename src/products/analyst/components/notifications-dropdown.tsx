import {
  Bell,
  CheckCheck,
  Lightbulb,
  ShieldAlert,
  Megaphone,
  FileText,
  Smartphone,
  Info,
} from "lucide-react";
import { Link, useNavigate } from "@tanstack/react-router";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useNotifications, useMarkNotificationRead, useMarkAllNotificationsRead } from "@/products/analyst/lib/queries";
import type { AppNotification, NotificationType } from "@/products/analyst/lib/notification-types";
import { cn } from "@/products/analyst/lib/utils";

const TYPE_ICONS: Record<NotificationType, typeof Bell> = {
  recommendation: Lightbulb,
  compliance: ShieldAlert,
  campaign: Megaphone,
  report: FileText,
  phone: Smartphone,
  system: Info,
};

const TYPE_COLORS: Record<NotificationType, string> = {
  recommendation: "text-amber-600 bg-amber-500/10",
  compliance: "text-destructive bg-destructive/10",
  campaign: "text-primary bg-primary/10",
  report: "text-blue-600 bg-blue-500/10",
  phone: "text-emerald-600 bg-emerald-500/10",
  system: "text-muted-foreground bg-muted",
};

function formatRelativeTime(iso: string) {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60_000);
  if (mins < 60) return `${Math.max(1, mins)}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

function NotificationRow({
  item,
  onOpen,
}: {
  item: AppNotification;
  onOpen: (n: AppNotification) => void;
}) {
  const Icon = TYPE_ICONS[item.type] ?? Bell;
  const color = TYPE_COLORS[item.type] ?? TYPE_COLORS.system;

  return (
    <DropdownMenuItem
      className={cn(
        "flex items-start gap-3 p-3 cursor-pointer focus:bg-accent",
        !item.read && "bg-primary/5",
      )}
      onClick={() => onOpen(item)}
    >
      <span className={cn("mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full", color)}>
        <Icon className="h-4 w-4" />
      </span>
      <span className="flex-1 min-w-0 space-y-0.5">
        <span className={cn("block text-sm leading-snug", !item.read && "font-semibold")}>{item.title}</span>
        <span className="block text-xs text-muted-foreground line-clamp-2">{item.body}</span>
        <span className="block text-[10px] text-muted-foreground">{formatRelativeTime(item.createdAt)}</span>
      </span>
      {!item.read && <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-primary" />}
    </DropdownMenuItem>
  );
}

export function NotificationsDropdown() {
  const navigate = useNavigate();
  const { data, isLoading } = useNotifications();
  const markRead = useMarkNotificationRead();
  const markAllRead = useMarkAllNotificationsRead();

  const notifications = data?.notifications ?? [];
  const unread = data?.unread ?? 0;

  const handleOpen = (n: AppNotification) => {
    if (!n.read) markRead.mutate(n.id);
    if (n.href) void navigate({ to: n.href });
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          className="h-8 w-8 rounded-md hover:bg-accent flex items-center justify-center relative focus:outline-none focus:ring-2 focus:ring-primary/30"
          aria-label={`Notifications${unread > 0 ? `, ${unread} unread` : ""}`}
        >
          <Bell className="h-4 w-4 text-muted-foreground" />
          {unread > 0 && (
            <span className="absolute -top-0.5 -right-0.5 min-w-[14px] h-3.5 px-0.5 rounded-full bg-destructive text-[9px] font-bold text-destructive-foreground flex items-center justify-center">
              {unread > 9 ? "9+" : unread}
            </span>
          )}
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-80 sm:w-96 p-0">
        <div className="flex items-center justify-between px-3 py-2.5 border-b border-border">
          <DropdownMenuLabel className="p-0 font-semibold text-sm">Notifications</DropdownMenuLabel>
          {unread > 0 && (
            <button
              type="button"
              className="text-xs text-primary hover:underline flex items-center gap-1 font-medium"
              onClick={(e) => {
                e.preventDefault();
                markAllRead.mutate();
              }}
            >
              <CheckCheck className="h-3 w-3" />
              Mark all read
            </button>
          )}
        </div>
        <div className="max-h-[min(360px,60vh)] overflow-y-auto">
          {isLoading && (
            <p className="px-4 py-6 text-sm text-muted-foreground text-center">Loading…</p>
          )}
          {!isLoading && notifications.length === 0 && (
            <p className="px-4 py-6 text-sm text-muted-foreground text-center">No notifications</p>
          )}
          {!isLoading &&
            notifications.map((n) => <NotificationRow key={n.id} item={n} onOpen={handleOpen} />)}
        </div>
        <DropdownMenuSeparator className="m-0" />
        <DropdownMenuItem asChild className="justify-center text-sm text-primary font-medium py-2.5">
          <Link to="/recommendations">View all activity</Link>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
