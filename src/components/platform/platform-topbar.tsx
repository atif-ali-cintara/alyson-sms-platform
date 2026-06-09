import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { ChevronDown, LayoutGrid, LogOut, User } from "lucide-react";
import { useAuth } from "@/lib/auth/context";
import { ALYSON_PRODUCTS, getProductFromPath } from "@/lib/platform/products";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

export function PlatformTopbar() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const active = getProductFromPath(pathname);
  const { user, signOut } = useAuth();
  const navigate = useNavigate();

  return (
    <header
      className="sticky top-0 z-50 flex h-14 shrink-0 items-center gap-3 border-b border-border bg-card px-4"
      style={{ height: "var(--shell-header-h, 3.5rem)" }}
    >
      <Link to="/" className="flex items-center gap-2.5 shrink-0">
        <img src="/alyson-logo.svg" alt="Alyson" className="h-8 w-8 rounded-md" width={32} height={32} />
        <div className="hidden sm:block leading-tight">
          <div className="text-sm font-semibold text-foreground">Alyson</div>
          <div className="text-[10px] uppercase tracking-wider text-muted-foreground">SMS Platform</div>
        </div>
      </Link>

      <DropdownMenu>
        <DropdownMenuTrigger className="ml-2 flex items-center gap-2 rounded-md border border-border bg-background px-3 py-1.5 text-sm hover:bg-muted/50 transition-colors">
          {active ? (
            <>
              <active.icon className="h-4 w-4 text-primary" />
              <span className="font-medium">{active.name}</span>
            </>
          ) : (
            <>
              <LayoutGrid className="h-4 w-4 text-muted-foreground" />
              <span className="font-medium">All Products</span>
            </>
          )}
          <ChevronDown className="h-4 w-4 text-muted-foreground" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="w-72">
          <DropdownMenuLabel>Switch product</DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem asChild>
            <Link to="/" className="flex items-center gap-2">
              <LayoutGrid className="h-4 w-4" />
              Product Hub
            </Link>
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          {ALYSON_PRODUCTS.map((p) => (
            <DropdownMenuItem key={p.id} asChild>
              <Link to={p.href} className="flex items-start gap-2 py-2">
                <div className={cn("mt-0.5 rounded-md p-1.5", p.color)}>
                  <p.icon className="h-4 w-4" />
                </div>
                <div>
                  <div className="font-medium">{p.name}</div>
                  <div className="text-xs text-muted-foreground">{p.tagline}</div>
                </div>
              </Link>
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>

      <div className="ml-auto flex items-center gap-2">
        <DropdownMenu>
          <DropdownMenuTrigger className="flex items-center gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-muted/50">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 text-primary">
              <User className="h-4 w-4" />
            </div>
            <span className="hidden md:inline text-sm">{user?.name ?? "User"}</span>
            <ChevronDown className="h-4 w-4 text-muted-foreground" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuLabel>{user?.email}</DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={() => {
                signOut();
                void navigate({ to: "/auth/login" });
              }}
            >
              <LogOut className="mr-2 h-4 w-4" />
              Sign out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
