#!/usr/bin/env node
/**
 * Vault Icons — QA sheet generator.
 *
 * Renders every icon at the sizes that matter (16 / 24 / 32 / 48) plus the fill
 * weight, grouped by category, and badges each tile with the craft findings
 * from the validator's own geometry checks. Output lands in
 * `generated/qa/index.html` (gitignored) and is meant to be opened in a browser.
 *
 *   pnpm --filter @vaultui/icons build && node scripts/qa-sheet.mjs
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseSvg, rasterize, inkStats, structureProblems, inkFingerprint } from "./geometry.mjs";
import { ASYMMETRIC_BY_DESIGN, BRAND_MARK, CRAFT, INTENTIONAL_DUPLICATES } from "./icon-policy.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "..");
const generated = path.join(root, "generated");
const outFile = path.join(generated, "qa/index.html");

if (!fs.existsSync(path.join(generated, "manifest.json"))) {
  console.error("No manifest. Run `pnpm --filter @vaultui/icons build` first.");
  process.exit(1);
}

const manifest = JSON.parse(fs.readFileSync(path.join(generated, "manifest.json"), "utf8"));

function loadWeight(weight) {
  const dir = path.join(generated, "payload", weight);
  const map = new Map();
  for (const file of fs.readdirSync(dir).filter((f) => f.endsWith(".json")).sort()) {
    const shard = JSON.parse(fs.readFileSync(path.join(dir, file), "utf8"));
    for (const [name, svg] of Object.entries(shard)) map.set(name, svg);
  }
  return map;
}

const regular = loadWeight("regular");
const fill = loadWeight("fill");

const intentional = new Set();
for (const [a, b] of INTENTIONAL_DUPLICATES) {
  intentional.add(`${a}|${b}`);
  intentional.add(`${b}|${a}`);
}

const findings = new Map();
const fingerprints = new Map();

for (const icon of manifest.icons) {
  const svg = regular.get(icon.name);
  if (!svg) continue;
  const mask = rasterize(parseSvg(svg));
  const stats = inkStats(mask);
  const issues = [];
  if (stats.count === 0) issues.push("renders nothing");
  if (stats.border > 0 && !BRAND_MARK.test(icon.name)) issues.push("clipped");
  const isBrand = BRAND_MARK.test(icon.name);
  if (!isBrand) for (const problem of structureProblems(parseSvg(svg))) issues.push(problem);
  const fillSvg = fill.get(icon.name);
  if (fillSvg) {
    if (!isBrand) for (const problem of structureProblems(parseSvg(fillSvg))) issues.push(`fill: ${problem}`);
    if (inkStats(rasterize(parseSvg(fillSvg))).count === 0) issues.push("fill: renders nothing");
  }
  if (stats.count > 0 && !BRAND_MARK.test(icon.name) && Math.max(stats.w, stats.h) < CRAFT.minExtent) {
    issues.push(`undersized ${stats.w.toFixed(1)}×${stats.h.toFixed(1)}`);
  }
  if (
    stats.count > 0 &&
    !ASYMMETRIC_BY_DESIGN.test(icon.name) &&
    !BRAND_MARK.test(icon.name) &&
    (Math.abs(stats.cx - 12) > CRAFT.maxCentreOffset || Math.abs(stats.cy - 12) > CRAFT.maxCentreOffset)
  ) {
    issues.push(`off-centre ${stats.cx.toFixed(1)},${stats.cy.toFixed(1)}`);
  }
  if (stats.count > 0 && !BRAND_MARK.test(icon.name) && stats.density > CRAFT.maxDensity) {
    issues.push(`dense ${(stats.density * 100).toFixed(0)}%`);
  }
  if (issues.length) findings.set(icon.name, issues);
  if (stats.count > 0) {
    const bits = inkFingerprint(mask);
    if (!fingerprints.has(bits)) fingerprints.set(bits, []);
    fingerprints.get(bits).push(icon.name);
  }
}

const duplicateSets = [...fingerprints.values()]
  .filter((names) => names.length > 1)
  .filter((names) => !names.every((n) => names.every((m) => n === m || intentional.has(`${n}|${m}`))));
for (const names of duplicateSets) {
  for (const name of names) {
    const merged = findings.get(name) || [];
    merged.push(`identical to ${names.filter((n) => n !== name).join(", ")}`);
    findings.set(name, merged);
  }
}

const withSize = (svg, size) => svg.replace("<svg", `<svg width="${size}" height="${size}"`);

const tile = (icon) => {
  const svg = regular.get(icon.name) || "";
  const fillSvg = fill.get(icon.name) || "";
  const issues = findings.get(icon.name);
  const level = !issues ? "ok" : issues.some((i) => /nothing|clipped|collapsed/.test(i)) ? "error" : "warn";
  return `<figure class="tile ${level}" title="${(issues || []).join(" · ")}">
    <div class="sizes">
      <span>${withSize(svg, 16)}</span>
      <span>${withSize(svg, 24)}</span>
      <span>${withSize(svg, 32)}</span>
      <span>${withSize(svg, 48)}</span>
    </div>
    <figcaption>
      <span class="name">${icon.name}${issues ? " <b>!</b>" : ""}</span>
      <span class="fill">${withSize(fillSvg, 20)}</span>
    </figcaption>
  </figure>`;
};

const sections = manifest.categories
  .map((category) => {
    const icons = manifest.icons.filter((icon) => icon.category === category.id);
    return `<section>
      <h2>${category.label} <span class="n">${icons.length}</span></h2>
      <div class="grid">${icons.map(tile).join("")}</div>
    </section>`;
  })
  .join("\n");

const flagged = [...findings.entries()];
const errorCount = flagged.filter(([, issues]) => issues.some((i) => /nothing|clipped|collapsed/.test(i))).length;

const html = `<!doctype html><meta charset="utf-8"><title>Vault Icons — QA sheet</title>
<style>
  :root{color-scheme:light}
  body{font:12px/1.4 Inter,system-ui;background:#faf9f8;color:#34312b;margin:0;padding:20px 28px 80px}
  h1{font-size:20px;margin:0 0 2px}
  .sub{color:#7a7465;margin:0 0 16px}
  .stats{display:flex;gap:10px;margin-bottom:24px;flex-wrap:wrap}
  .stat{background:#fff;border:1px solid #e8e6e1;border-radius:9px;padding:8px 12px;min-width:96px}
  .stat b{display:block;font-size:17px}
  .stat span{font-size:10px;text-transform:uppercase;letter-spacing:.06em;color:#7a7465}
  h2{font-size:14px;margin:26px 0 6px}
  h2 .n{font-size:10px;background:#eef0ff;color:#4a53c9;border-radius:999px;padding:2px 7px;margin-left:6px}
  .grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(152px,1fr));gap:8px}
  .tile{margin:0;background:#fff;border:1px solid #e8e6e1;border-radius:9px;padding:8px 8px 6px;overflow:hidden}
  .tile.warn{border-color:#e8a93d;background:#fffdf7}
  .tile.error{border-color:#e56b7a;background:#fff7f8}
  .sizes{display:flex;align-items:center;justify-content:space-between;gap:2px;height:48px;color:#34312b}
  .sizes span{display:flex;align-items:center;justify-content:center}
  figcaption{display:flex;align-items:center;justify-content:space-between;gap:4px;margin-top:6px;padding-top:5px;border-top:1px solid #f4f3f1}
  .name{font-size:9.5px;color:#7a7465;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .fill{display:flex;align-items:center;color:#b0aba0;flex-shrink:0}
  figcaption b{color:#e56b7a}
</style>
<h1>Vault Icons — QA sheet</h1>
<p class="sub">Every icon at 16 / 24 / 32 / 48 px plus the fill weight. Amber = craft warning, red = broken. Hover a tile for the exact finding.</p>
<div class="stats">
  <div class="stat"><b>${manifest.total}</b><span>icons</span></div>
  <div class="stat"><b>${manifest.weights.length}</b><span>weights</span></div>
  <div class="stat"><b>${errorCount}</b><span>errors</span></div>
  <div class="stat"><b>${flagged.length}</b><span>flagged</span></div>
  <div class="stat"><b>${duplicateSets.length}</b><span>dup groups</span></div>
</div>
${sections}
`;

fs.mkdirSync(path.dirname(outFile), { recursive: true });
fs.writeFileSync(outFile, html);
console.log(`QA sheet: ${outFile} (${manifest.total} icons, ${flagged.length} flagged, ${errorCount} errors)`);
