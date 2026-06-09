import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { ALYSON_PRODUCTS, PLATFORM_TAGLINE } from "@/lib/platform/products";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_platform/")({
  head: () => ({
    meta: [
      { title: "Alyson SMS Platform" },
      { name: "description", content: "Unified hub for all Alyson SMS products." },
    ],
  }),
  component: ProductHub,
});

function ProductHub() {
  return (
    <div className="mx-auto max-w-6xl px-6 py-10">
      <div className="mb-10 text-center">
        <img src="/alyson-logo.svg" alt="Alyson" className="mx-auto h-16 w-16 rounded-xl" />
        <h1 className="mt-4 text-3xl font-bold tracking-tight">Welcome to Alyson</h1>
        <p className="mt-2 text-muted-foreground">{PLATFORM_TAGLINE}</p>
        <p className="mt-1 text-sm text-muted-foreground">
          One login. Six products. Shared compliance intelligence across your SMS stack.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {ALYSON_PRODUCTS.map((product) => (
          <Link
            key={product.id}
            to={product.href}
            className="group rounded-xl border border-border bg-card p-5 shadow-sm transition-all hover:border-primary/30 hover:shadow-md"
          >
            <div className="flex items-start justify-between gap-3">
              <div className={cn("rounded-lg p-2.5", product.color)}>
                <product.icon className="h-5 w-5" />
              </div>
              <ArrowRight className="h-4 w-4 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" />
            </div>
            <h2 className="mt-4 text-lg font-semibold">{product.name}</h2>
            <p className="text-xs font-medium uppercase tracking-wider text-primary">{product.tagline}</p>
            <p className="mt-2 text-sm text-muted-foreground leading-relaxed">{product.description}</p>
          </Link>
        ))}
      </div>

      <div className="mt-12 rounded-xl border border-dashed border-border bg-muted/30 p-6">
        <h3 className="font-semibold">Shared compliance layer</h3>
        <p className="mt-2 text-sm text-muted-foreground leading-relaxed">
          Compliance Agent powers entity readiness (companies, vendors, landing pages). Creative Compliance
          runs TCPA/CTIA message rules. SMS Analyst gates campaigns before send using both. Capacity Planner
          triages inbound replies. All products share the same Alyson identity and design system.
        </p>
      </div>
    </div>
  );
}
