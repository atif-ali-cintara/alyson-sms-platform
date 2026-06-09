#!/usr/bin/env node
/**
 * Integrates cloned Alyson product repos into the unified platform.
 * Run from alyson-sms-platform/: node scripts/integrate-products.mjs
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PLATFORM = path.resolve(__dirname, "..");
const ROOT = path.resolve(PLATFORM, "..");

const PRODUCTS = [
  {
    id: "analyst",
    source: "alyson-smart-sms-analyst",
    routePrefix: "/apps/analyst",
    importPrefix: "@/products/analyst",
    skipRoot: true,
    copyDirs: [
      { from: "src/components", to: "src/products/analyst/components", exclude: ["ui"] },
      { from: "src/lib", to: "src/products/analyst/lib" },
      { from: "src/context", to: "src/products/analyst/context" },
      { from: "server", to: "server" },
    ],
    routeDir: "src/routes/apps/analyst",
  },
  {
    id: "compliance",
    source: "alyson-compliance-agent",
    routePrefix: "/apps/compliance",
    importPrefix: "@/products/compliance",
    copyDirs: [
      { from: "src/components", to: "src/products/compliance/components", exclude: ["ui"] },
      { from: "src/lib", to: "src/products/compliance/lib" },
      { from: "src/assets", to: "src/products/compliance/assets" },
    ],
    routeDir: "src/routes/apps/compliance",
  },
  {
    id: "autopilot",
    source: "alyson-ai-sms-autopilot",
    routePrefix: "/apps/autopilot",
    importPrefix: "@/products/autopilot",
    copyDirs: [
      { from: "src/components", to: "src/products/autopilot/components", exclude: ["ui"] },
      { from: "src/lib", to: "src/products/autopilot/lib" },
      { from: "src/assets", to: "src/products/autopilot/assets" },
      { from: "src/pipeline-server.ts", to: "src/products/autopilot/pipeline-server.ts", file: true },
    ],
    routeDir: "src/routes/apps/autopilot",
  },
  {
    id: "creative",
    source: "creativecompliance-dashboard",
    routePrefix: "/apps/creative",
    importPrefix: "@/products/creative",
    copyDirs: [
      { from: "src/components", to: "src/products/creative/components", exclude: ["ui"] },
      { from: "src/lib", to: "src/products/creative/lib" },
      { from: "src/assets", to: "src/products/creative/assets" },
    ],
    routeDir: "src/routes/apps/creative",
  },
  {
    id: "capacity",
    source: "alyson-sms-capacity-planner",
    routePrefix: "/apps/capacity",
    importPrefix: "@/products/capacity",
    copyDirs: [
      { from: "src/components", to: "src/products/capacity/components", exclude: ["ui"] },
      { from: "src/lib", to: "src/products/capacity/lib" },
      { from: "src/assets", to: "src/products/capacity/assets" },
      { from: "src/integrations", to: "src/products/capacity/integrations" },
      { from: "src/lib/capacityReport.functions.ts", to: "src/products/capacity/lib/capacityReport.functions.ts", file: true },
    ],
    routeDir: "src/routes/apps/capacity",
  },
  {
    id: "domains",
    source: "domain-management-ai",
    routePrefix: "/apps/domains",
    importPrefix: "@/products/domains",
    copyDirs: [
      { from: "src/lib", to: "src/products/domains/lib" },
    ],
    routeDir: "src/routes/apps/domains",
  },
];

function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

function copyRecursive(src, dest, exclude = []) {
  if (!fs.existsSync(src)) return;
  const stat = fs.statSync(src);
  if (stat.isFile()) {
    ensureDir(path.dirname(dest));
    fs.copyFileSync(src, dest);
    return;
  }
  ensureDir(dest);
  for (const entry of fs.readdirSync(src)) {
    if (exclude.includes(entry)) continue;
    copyRecursive(path.join(src, entry), path.join(dest, entry), exclude);
  }
}

function transformRouteContent(content, product) {
  let out = content;

  // Update createFileRoute paths
  out = out.replace(
    /createFileRoute\(\s*["']([^"']+)["']\s*\)/g,
    (_, routePath) => {
      const normalized =
        routePath === "/" ? product.routePrefix : `${product.routePrefix}${routePath}`;
      return `createFileRoute("${normalized}")`;
    },
  );

  // Remap @/ imports to product-specific (except ui and platform)
  out = out.replace(/from\s+["']@\/(components|lib|context|assets|integrations)([^"']*)["']/g, (_, dir, rest) => {
    if (dir === "components" && rest.startsWith("/ui")) return `from "@/components/ui${rest.slice(3)}"`;
    return `from "${product.importPrefix}/${dir}${rest}"`;
  });

  // Fix Link/navigate `to` paths within routes
  out = out.replace(/\bto:\s*["'](\/[^"']*)["']/g, (_, p) => {
    if (p.startsWith(product.routePrefix)) return `to: "${p}"`;
    if (p === "/") return `to: "${product.routePrefix}"`;
    return `to: "${product.routePrefix}${p}"`;
  });
  out = out.replace(/\bto=["'](\/[^"']*)["']/g, (_, p) => {
    if (p.startsWith(product.routePrefix)) return `to="${p}"`;
    if (p === "/") return `to="${product.routePrefix}"`;
    return `to="${product.routePrefix}${p}"`;
  });

  return out;
}

function integrateProduct(product) {
  const sourceRoot = path.join(ROOT, product.source);
  console.log(`\n→ Integrating ${product.id} from ${product.source}`);

  for (const spec of product.copyDirs) {
    const src = path.join(sourceRoot, spec.from);
    const dest = path.join(PLATFORM, spec.to);
    if (spec.file) {
      if (fs.existsSync(src)) copyRecursive(src, dest);
    } else {
      copyRecursive(src, dest, spec.exclude ?? []);
    }
  }

  const srcRoutes = path.join(sourceRoot, "src/routes");
  const destRoutes = path.join(PLATFORM, product.routeDir);
  ensureDir(destRoutes);

  if (!fs.existsSync(srcRoutes)) return;

  for (const file of fs.readdirSync(srcRoutes)) {
    if (file === "__root.tsx") continue;
    const srcFile = path.join(srcRoutes, file);
    if (!fs.statSync(srcFile).isFile()) continue;
    let content = fs.readFileSync(srcFile, "utf8");
    content = transformRouteContent(content, product);
    fs.writeFileSync(path.join(destRoutes, file), content);
  }
}

// Shared compliance lib from creative
const sharedComplianceSrc = path.join(ROOT, "creativecompliance-dashboard/src/lib/compliance.ts");
const sharedComplianceDest = path.join(PLATFORM, "src/lib/compliance/engine.ts");
ensureDir(path.dirname(sharedComplianceDest));
if (fs.existsSync(sharedComplianceSrc)) {
  let c = fs.readFileSync(sharedComplianceSrc, "utf8");
  c = c.replace(/from\s+["']\.\/mock-data["']/g, 'from "@/products/creative/lib/mock-data"');
  fs.writeFileSync(sharedComplianceDest, c);
  console.log("\n→ Shared compliance engine copied to src/lib/compliance/engine.ts");
}

// Copy compliance-agent mock data for shared entity model
const complianceMock = path.join(ROOT, "alyson-compliance-agent/src/lib/mock-data.ts");
const complianceMockDest = path.join(PLATFORM, "src/lib/compliance/entity-data.ts");
if (fs.existsSync(complianceMock)) {
  fs.copyFileSync(complianceMock, complianceMockDest);
}

// Copy logo to assets
const logoSrc = path.join(PLATFORM, "public/alyson-logo.svg");
const logoDest = path.join(PLATFORM, "src/assets/alyson-logo.svg");
ensureDir(path.dirname(logoDest));
if (fs.existsSync(logoSrc)) fs.copyFileSync(logoSrc, logoDest);

for (const product of PRODUCTS) {
  integrateProduct(product);
}

// Move existing analyst routes from src/routes to apps/analyst if still at root
const analystRootRoutes = [
  "account.tsx", "campaigns.$id.tsx", "campaigns.index.tsx", "compliance.tsx",
  "copilot.tsx", "creative.tsx", "index.tsx", "phone-numbers.tsx", "platforms.tsx",
  "recommendations.tsx", "reports.tsx", "settings.tsx",
];
const analystDest = path.join(PLATFORM, "src/routes/apps/analyst");
ensureDir(analystDest);
for (const f of analystRootRoutes) {
  const src = path.join(PLATFORM, "src/routes", f);
  const dest = path.join(analystDest, f);
  if (fs.existsSync(src) && !fs.existsSync(dest)) {
    let content = fs.readFileSync(src, "utf8");
    content = transformRouteContent(content, PRODUCTS[0]);
    fs.writeFileSync(dest, content);
    fs.unlinkSync(src);
  }
}

// Move analyst-specific components/lib to products/analyst if not done
const analystProduct = PRODUCTS[0];
for (const spec of analystProduct.copyDirs) {
  const src = path.join(PLATFORM, spec.from);
  const dest = path.join(PLATFORM, spec.to);
  if (fs.existsSync(src) && !fs.existsSync(dest)) {
    copyRecursive(src, dest, spec.exclude ?? []);
  }
}

console.log("\n✓ Product integration complete");
