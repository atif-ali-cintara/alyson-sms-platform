#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const PLATFORM = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const PRODUCTS_DIR = path.join(PLATFORM, "src/products");

const PRODUCT_IDS = fs.readdirSync(PRODUCTS_DIR).filter((d) =>
  fs.statSync(path.join(PRODUCTS_DIR, d)).isDirectory(),
);

function walk(dir, files = []) {
  for (const e of fs.readdirSync(dir)) {
    const p = path.join(dir, e);
    if (fs.statSync(p).isDirectory()) walk(p, files);
    else if (/\.(tsx?|ts)$/.test(e)) files.push(p);
  }
  return files;
}

function fixFile(filePath, productId) {
  let content = fs.readFileSync(filePath, "utf8");
  const prefix = `@/products/${productId}`;
  const original = content;

  // Platform shared paths — keep as-is
  // Fix product-local imports
  content = content.replace(/from\s+["']@\/lib\/([^"']+)["']/g, (_, rest) => {
    if (rest === "utils") return `from "${prefix}/lib/utils"`;
    return `from "${prefix}/lib/${rest}"`;
  });
  content = content.replace(/from\s+["']@\/components\/(?!ui\/)([^"']+)["']/g, (_, rest) => {
    return `from "${prefix}/components/${rest}"`;
  });
  content = content.replace(/from\s+["']@\/context\/([^"']+)["']/g, (_, rest) => {
    return `from "${prefix}/context/${rest}"`;
  });
  content = content.replace(/from\s+["']@\/assets\/([^"']+)["']/g, (_, rest) => {
    return `from "${prefix}/assets/${rest}"`;
  });
  content = content.replace(/from\s+["']@\/integrations\/([^"']+)["']/g, (_, rest) => {
    return `from "${prefix}/integrations/${rest}"`;
  });

  // Creative: use shared compliance engine
  if (productId === "creative") {
    content = content.replace(
      /from\s+["']@\/products\/creative\/lib\/compliance["']/g,
      'from "@/lib/compliance/engine"',
    );
  }

  if (content !== original) fs.writeFileSync(filePath, content);
}

for (const id of PRODUCT_IDS) {
  const dir = path.join(PRODUCTS_DIR, id);
  for (const f of walk(dir)) fixFile(f, id);
}

// Fix route files that import pipeline-server etc
const routesDir = path.join(PLATFORM, "src/routes/apps");
for (const id of PRODUCT_IDS) {
  const appRoutes = path.join(routesDir, id);
  if (!fs.existsSync(appRoutes)) continue;
  for (const f of walk(appRoutes)) {
    let content = fs.readFileSync(f, "utf8");
    const prefix = `@/products/${id}`;
    const original = content;
    content = content.replace(/from\s+["']@\/lib\/([^"']+)["']/g, `from "${prefix}/lib/$1"`);
    content = content.replace(/from\s+["']@\/pipeline-server["']/g, `from "${prefix}/pipeline-server"`);
    content = content.replace(/from\s+["']@\/components\/(?!ui\/)([^"']+)["']/g, `from "${prefix}/components/$1"`);
    if (content !== original) fs.writeFileSync(f, content);
  }
}

console.log("✓ Product imports fixed");
