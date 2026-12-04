/**
 * Fill-weight generator (offline helper, not shipped in the package).
 *
 * Turns stroke-based inner markup into a solid silhouette:
 *   - closed elements (Z / rect / circle / ellipse / polygon) are filled as-is
 *   - open paths are converted into thick segments + round joints (nonzero fill)
 *
 * Usage: node scripts/fillgen.mjs "<inner markup>" [strokeWidth]
 * Prints the fill markup for the *FILLS map.
 */
import { parseSvg } from "./geometry.mjs";

const r2 = (v) => Math.round(v * 100) / 100;

function thickSegments(subpaths, width) {
  const half = width / 2;
  const quads = [];
  const joins = [];
  for (const sp of subpaths) {
    const pts = sp.pts;
    if (pts.length === 1) joins.push(pts[0]);
    for (let i = 0; i < pts.length - 1; i += 1) {
      const [x1, y1] = pts[i];
      const [x2, y2] = pts[i + 1];
      const dx = x2 - x1;
      const dy = y2 - y1;
      const len = Math.hypot(dx, dy);
      // A dot is drawn as a zero-length segment; the round joint below paints it.
      if (len < half) {
        joins.push([x1, y1]);
        continue;
      }
      const nx = (-dy / len) * half;
      const ny = (dx / len) * half;
      quads.push([
        [x1 + nx, y1 + ny],
        [x2 + nx, y2 + ny],
        [x2 - nx, y2 - ny],
        [x1 - nx, y1 - ny],
      ]);
      joins.push([x1, y1]);
      joins.push([x2, y2]);
    }
  }
  let d = "";
  for (const quad of quads) {
    d += `M${quad.map(([x, y]) => `${r2(x)} ${r2(y)}`).join("L")}Z`;
  }
  for (const [x, y] of joins) {
    d += `M${r2(x - half)} ${r2(y)}a${r2(half)} ${r2(half)} 0 1 0 ${r2(half * 2)} 0a${r2(half)} ${r2(half)} 0 1 0 ${r2(-half * 2)} 0Z`;
  }
  return d;
}

const CLOSED_TAGS = new Set(["rect", "circle", "ellipse", "polygon"]);

function pointInPolygon(pt, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i, i += 1) {
    const [xi, yi] = poly[i];
    const [xj, yj] = poly[j];
    if (yi > pt[1] !== yj > pt[1] && pt[0] < ((xj - xi) * (pt[1] - yi)) / (yj - yi) + xi) {
      inside = !inside;
    }
  }
  return inside;
}

export function generateFill(inner, width = 2) {
  const wrapped = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round">${inner}</svg>`;
  const parsed = parseSvg(wrapped);
  const solid = [];
  const open = [];
  // A closed shape that surrounds other geometry is a container: it must be
  // drawn as an outline (ring), otherwise it floods the fill weight.
  const bounds = (sp) => {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const [x, y] of sp.pts) {
      x0 = Math.min(x0, x); x1 = Math.max(x1, x);
      y0 = Math.min(y0, y); y1 = Math.max(y1, y);
    }
    return { x0, y0, x1, y1 };
  };
  const samplePoints = [];
  for (const shape of parsed.shapes) {
    for (const sp of shape.subpaths) {
      for (const pt of sp.pts) samplePoints.push(pt);
    }
  }

  for (const shape of parsed.shapes) {
    const isClosed = CLOSED_TAGS.has(shape.tag) || shape.subpaths.every((sp) => sp.closed);
    if (!isClosed) {
      open.push(...shape.subpaths);
      continue;
    }
    const container = shape.subpaths.some((sp) => {
      if (!sp.closed || sp.pts.length < 4) return false;
      const own = new Set(sp.pts.map((p) => `${p[0]},${p[1]}`));
      return samplePoints.some((pt) => !own.has(`${pt[0]},${pt[1]}`) && pointInPolygon(pt, sp.pts));
    });
    if (container) open.push(...shape.subpaths);
    else solid.push(shape);
  }
  // Rebuild closed shapes from parsed geometry so output stays deterministic.
  const closedD = solid
    .map((shape) =>
      shape.subpaths
        .map((sp) => `M${sp.pts.map(([x, y]) => `${r2(x)} ${r2(y)}`).join("L")}Z`)
        .join(""),
    )
    .join("");
  const openD = open.length ? thickSegments(open, width) : "";
  return (
    (closedD ? `<path d="${closedD}" fill-rule="evenodd"/>` : "") +
    (openD ? `<path d="${openD}" fill-rule="nonzero"/>` : "")
  );
}

if (process.argv[1]?.endsWith("fillgen.mjs")) {
  const inner = process.argv[2] || "";
  const width = Number(process.argv[3] || 2);
  process.stdout.write(generateFill(inner, width) + "\n");
}
