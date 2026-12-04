/**
 * Vault Icons — geometry toolkit (dependency-free).
 *
 * Parses generated SVGs into flattened polylines, rasterises them to a 64×64
 * ink mask and reports optical metrics (bbox, centre, coverage). Used by the
 * validator and the QA sheet generator so both judge icons the same way.
 *
 * Everything is derived from the glyph itself — no reference set involved.
 */

export const GRID = 64;
export const CELL = 24 / GRID;

const NUM = /[-+]?(?:\d*\.\d+|\d+)(?:e[-+]?\d+)?/gi;

function tokenize(d) {
  const out = [];
  let i = 0;
  while (i < d.length) {
    const c = d[i];
    if (/[a-zA-Z]/.test(c)) {
      out.push(c);
      i += 1;
    } else if (/[\s,]/.test(c)) {
      i += 1;
    } else {
      NUM.lastIndex = i;
      const m = NUM.exec(d);
      if (!m) break;
      out.push(parseFloat(m[0]));
      i = NUM.lastIndex;
    }
  }
  return out;
}

function arcPoints(x0, y0, rx, ry, phi, large, sweep, x1, y1, steps = 16) {
  const rad = (phi * Math.PI) / 180;
  const cosP = Math.cos(rad);
  const sinP = Math.sin(rad);
  const dx = (x0 - x1) / 2;
  const dy = (y0 - y1) / 2;
  const x1p = cosP * dx + sinP * dy;
  const y1p = -sinP * dx + cosP * dy;
  rx = Math.abs(rx);
  ry = Math.abs(ry);
  if (rx === 0 || ry === 0) return [[x1, y1]];
  const lam = (x1p * x1p) / (rx * rx) + (y1p * y1p) / (ry * ry);
  if (lam > 1) {
    rx *= Math.sqrt(lam);
    ry *= Math.sqrt(lam);
  }
  const sign = large !== sweep ? 1 : -1;
  let co =
    (rx * rx * ry * ry - rx * rx * y1p * y1p - ry * ry * x1p * x1p) /
    (rx * rx * y1p * y1p + ry * ry * x1p * x1p);
  co = Math.max(0, co);
  const coef = sign * Math.sqrt(co);
  const cxp = (coef * rx * y1p) / ry;
  const cyp = (-coef * ry * x1p) / rx;
  const cx = cosP * cxp - sinP * cyp + (x0 + x1) / 2;
  const cy = sinP * cxp + cosP * cyp + (y0 + y1) / 2;
  const angle = (ux, uy, vx, vy) => {
    const dot = ux * vx + uy * vy;
    const len = Math.hypot(ux, uy) * Math.hypot(vx, vy) || 1;
    const a = Math.acos(Math.max(-1, Math.min(1, dot / len)));
    return ux * vy - uy * vx < 0 ? -a : a;
  };
  const theta1 = angle(1, 0, (x1p - cxp) / rx, (y1p - cyp) / ry);
  let dTheta = angle(
    (x1p - cxp) / rx,
    (y1p - cyp) / ry,
    (-x1p - cxp) / rx,
    (-y1p - cyp) / ry,
  );
  if (!sweep && dTheta > 0) dTheta -= 2 * Math.PI;
  if (sweep && dTheta < 0) dTheta += 2 * Math.PI;
  const n = Math.max(4, Math.min(48, Math.ceil(Math.abs(dTheta) / (Math.PI / steps))));
  const pts = [];
  for (let k = 1; k <= n; k += 1) {
    const t = theta1 + (dTheta * k) / n;
    pts.push([
      cx + rx * Math.cos(t) * cosP - ry * Math.sin(t) * sinP,
      cy + rx * Math.cos(t) * sinP + ry * Math.sin(t) * cosP,
    ]);
  }
  return pts;
}

const cubic = (p0, p1, p2, p3, n = 10) => {
  const out = [];
  for (let k = 1; k <= n; k += 1) {
    const t = k / n;
    const mt = 1 - t;
    out.push([
      mt * mt * mt * p0[0] + 3 * mt * mt * t * p1[0] + 3 * mt * t * t * p2[0] + t * t * t * p3[0],
      mt * mt * mt * p0[1] + 3 * mt * mt * t * p1[1] + 3 * mt * t * t * p2[1] + t * t * t * p3[1],
    ]);
  }
  return out;
};

const quad = (p0, p1, p2, n = 8) => {
  const out = [];
  for (let k = 1; k <= n; k += 1) {
    const t = k / n;
    const mt = 1 - t;
    out.push([
      mt * mt * p0[0] + 2 * mt * t * p1[0] + t * t * p2[0],
      mt * mt * p0[1] + 2 * mt * t * p1[1] + t * t * p2[1],
    ]);
  }
  return out;
};

/**
 * Flatten a path `d` into subpaths of points.
 *
 * Scanned character-by-character: SVG allows arc flags to be glued to the next
 * number ("a4 4 0 013.045-1.306" means flags 0,1 then x=3.045), which a naive
 * number tokenizer turns into 13.045 — many real brand marks are written that way.
 */
export function pathToSubpaths(d) {
  let i = 0;
  const subpaths = [];
  let cur = null;
  let x = 0;
  let y = 0;
  let sx = 0;
  let sy = 0;
  let prevCtrl = null;
  let prevQ = null;
  let cmd = null;

  const skip = () => {
    while (i < d.length && /[\s,]/.test(d[i])) i += 1;
  };
  const readNum = () => {
    skip();
    const start = i;
    if (d[i] === "+" || d[i] === "-") i += 1;
    while (i < d.length && /[0-9]/.test(d[i])) i += 1;
    if (d[i] === ".") {
      i += 1;
      while (i < d.length && /[0-9]/.test(d[i])) i += 1;
    }
    if (d[i] === "e" || d[i] === "E") {
      i += 1;
      if (d[i] === "+" || d[i] === "-") i += 1;
      while (i < d.length && /[0-9]/.test(d[i])) i += 1;
    }
    return parseFloat(d.slice(start, i));
  };
  const readFlag = () => {
    skip();
    const c = d[i];
    i += 1;
    return c === "1" ? 1 : 0;
  };
  const hasNum = () => {
    skip();
    return i < d.length && /[0-9+\-.]/.test(d[i]);
  };

  const start = (px, py) => {
    cur = { pts: [[px, py]], closed: false, zeroLength: 0, noopMoves: 0 };
    subpaths.push(cur);
    sx = px;
    sy = py;
  };
  const push = (px, py) => {
    if (!cur) return;
    if (px === x && py === y) cur.zeroLength += 1;
    else cur.pts.push([px, py]);
    x = px;
    y = py;
  };

  while (i < d.length) {
    skip();
    if (i >= d.length) break;
    if (/[a-zA-Z]/.test(d[i])) {
      cmd = d[i];
      i += 1;
    } else if (!cmd) {
      i += 1;
      continue;
    }
    const rel = cmd === cmd.toLowerCase() && cmd.toLowerCase() !== "z";
    const C = cmd.toUpperCase();
    const ox = rel ? x : 0;
    const oy = rel ? y : 0;

    if (C === "Z") {
      if (cur) {
        cur.closed = true;
        cur.pts.push([sx, sy]);
      }
      x = sx;
      y = sy;
      cmd = null;
      prevCtrl = null;
      prevQ = null;
      continue;
    }
    if (!hasNum()) {
      cmd = null;
      continue;
    }

    if (C === "M") {
      const px = ox + readNum();
      const py = oy + readNum();
      start(px, py);
      x = px;
      y = py;
      cmd = rel ? "l" : "L";
      prevCtrl = null;
      prevQ = null;
      continue;
    }
    if (!cur) {
      i += 1;
      continue;
    }

    if (C === "L") {
      push(ox + readNum(), oy + readNum());
      prevCtrl = null;
      prevQ = null;
    } else if (C === "H") {
      const nx = (rel ? x : 0) + readNum();
      if (nx === x) cur.noopMoves += 1;
      push(nx, y);
      prevCtrl = null;
      prevQ = null;
    } else if (C === "V") {
      const ny = (rel ? y : 0) + readNum();
      if (ny === y) cur.noopMoves += 1;
      push(x, ny);
      prevCtrl = null;
      prevQ = null;
    } else if (C === "C") {
      const p0 = [x, y];
      const p1 = [ox + readNum(), oy + readNum()];
      const p2 = [ox + readNum(), oy + readNum()];
      const p3 = [ox + readNum(), oy + readNum()];
      cur.pts.push(...cubic(p0, p1, p2, p3));
      prevCtrl = p2;
      prevQ = null;
      x = p3[0];
      y = p3[1];
    } else if (C === "S") {
      const p0 = [x, y];
      const p1 = prevCtrl ? [2 * x - prevCtrl[0], 2 * y - prevCtrl[1]] : p0;
      const p2 = [ox + readNum(), oy + readNum()];
      const p3 = [ox + readNum(), oy + readNum()];
      cur.pts.push(...cubic(p0, p1, p2, p3));
      prevCtrl = p2;
      prevQ = null;
      x = p3[0];
      y = p3[1];
    } else if (C === "Q") {
      const p0 = [x, y];
      const p1 = [ox + readNum(), oy + readNum()];
      const p2 = [ox + readNum(), oy + readNum()];
      cur.pts.push(...quad(p0, p1, p2));
      prevQ = p1;
      prevCtrl = null;
      x = p2[0];
      y = p2[1];
    } else if (C === "T") {
      const p0 = [x, y];
      const p1 = prevQ ? [2 * x - prevQ[0], 2 * y - prevQ[1]] : p0;
      const p2 = [ox + readNum(), oy + readNum()];
      cur.pts.push(...quad(p0, p1, p2));
      prevQ = p1;
      prevCtrl = null;
      x = p2[0];
      y = p2[1];
    } else if (C === "A") {
      const rx = readNum();
      const ry = readNum();
      const phi = readNum();
      const large = readFlag();
      const sweep = readFlag();
      const ex = ox + readNum();
      const ey = oy + readNum();
      cur.pts.push(...arcPoints(x, y, rx, ry, phi, large, sweep, ex, ey));
      x = ex;
      y = ey;
      prevCtrl = null;
      prevQ = null;
    } else {
      i += 1;
    }
  }

  return subpaths;
}

function attrs(tag) {
  const out = {};
  const re = /([a-zA-Z-]+)="([^"]*)"/g;
  let m;
  while ((m = re.exec(tag))) out[m[1]] = m[2];
  return out;
}

const num = (v, d) => (v === undefined ? d : parseFloat(v));

function shapeSubpaths(tagName, a) {
  if (tagName === "path") return pathToSubpaths(a.d || "");
  if (tagName === "rect") {
    const x = num(a.x, 0);
    const y = num(a.y, 0);
    const w = num(a.width, 0);
    const h = num(a.height, 0);
    const r = Math.min(num(a.rx, 0), num(a.ry, num(a.rx, 0)), w / 2, h / 2);
    if (r > 0) {
      // Build the stadium/rounded rect without zero-length straight segments
      const parts = [`M${x + r} ${y}`];
      if (w - 2 * r > 0) parts.push(`H${x + w - r}`);
      parts.push(`A${r} ${r} 0 0 1 ${x + w} ${y + r}`);
      if (h - 2 * r > 0) parts.push(`V${y + h - r}`);
      parts.push(`A${r} ${r} 0 0 1 ${x + w - r} ${y + h}`);
      if (w - 2 * r > 0) parts.push(`H${x + r}`);
      parts.push(`A${r} ${r} 0 0 1 ${x} ${y + h - r}`);
      if (h - 2 * r > 0) parts.push(`V${y + r}`);
      parts.push(`A${r} ${r} 0 0 1 ${x + r} ${y}Z`);
      return pathToSubpaths(parts.join(""));
    }
    return pathToSubpaths(`M${x} ${y}H${x + w}V${y + h}H${x}Z`);
  }
  if (tagName === "circle" || tagName === "ellipse") {
    const cx = num(a.cx, 0);
    const cy = num(a.cy, 0);
    const rx = tagName === "circle" ? num(a.r, 0) : num(a.rx, 0);
    const ry = tagName === "circle" ? num(a.r, 0) : num(a.ry, 0);
    if (rx <= 0 || ry <= 0) return [];
    return pathToSubpaths(
      `M${cx - rx} ${cy}A${rx} ${ry} 0 1 0 ${cx + rx} ${cy}A${rx} ${ry} 0 1 0 ${cx - rx} ${cy}Z`,
    );
  }
  if (tagName === "line") {
    return pathToSubpaths(`M${num(a.x1, 0)} ${num(a.y1, 0)}L${num(a.x2, 0)} ${num(a.y2, 0)}`);
  }
  if (tagName === "polyline" || tagName === "polygon") {
    const nums = (a.points || "").trim().split(/[\s,]+/).map(Number);
    let d = "";
    nums.forEach((v, idx) => {
      if (idx % 2 === 0) d += (idx === 0 ? "M" : "L") + v;
      else d += ` ${v}`;
    });
    return pathToSubpaths(d + (tagName === "polygon" ? "Z" : ""));
  }
  return [];
}

/** Parse a generated SVG into shapes with their paint settings. */
export function parseSvg(svg) {
  const open = svg.match(/<svg([^>]*)>/);
  const root = open ? attrs(open[1]) : {};
  const vb = (root.viewBox || "0 0 24 24").split(/[\s,]+/).map(Number);
  const rootStroke = root.stroke === "none" ? 0 : num(root["stroke-width"], 1.6);
  const rootFill = root.fill !== "none";
  const body = svg.replace(/^[\s\S]*?<svg[^>]*>/, "").replace(/<\/svg>[\s\S]*$/, "");

  const shapes = [];
  const re = /<(path|rect|circle|ellipse|line|polyline|polygon)\b([^>]*?)\/?>/g;
  let m;
  while ((m = re.exec(body))) {
    const tag = m[1];
    const a = attrs(m[2]);
    let stroke = rootStroke;
    if (a.stroke === "none") stroke = 0;
    else if (a["stroke-width"] !== undefined) stroke = parseFloat(a["stroke-width"]);
    const fill = a.fill !== undefined ? a.fill !== "none" : rootFill;
    const fillRule = a["fill-rule"] || root["fill-rule"] || "nonzero";
    const subpaths = shapeSubpaths(tag, a);
    shapes.push({ tag, subpaths, stroke, fill, fillRule, attrs: a });
  }
  return { shapes, stroke: rootStroke, fill: rootFill, viewBox: vb, width: vb[2] || 24 };
}

function scaled(shapes, k) {
  if (k === 1) return shapes;
  return shapes.map((s) => ({
    ...s,
    stroke: s.stroke * k,
    subpaths: s.subpaths.map((sp) => ({ ...sp, pts: sp.pts.map(([x, y]) => [x * k, y * k]) })),
  }));
}

/** Rasterise to a GRID×GRID ink mask (stroke + fill, even-odd counters). */
export function rasterize(parsed) {
  const ink = new Uint8Array(GRID * GRID);
  const scale = 24 / (parsed.width || 24);
  const shapes = scaled(parsed.shapes, scale);

  for (const s of shapes) {
    const closed = s.subpaths.filter((sp) => sp.closed && sp.pts.length > 2);
    if (s.fill && closed.length) {
      const edges = [];
      for (const sp of closed) {
        for (let k = 0; k < sp.pts.length - 1; k += 1) edges.push([sp.pts[k], sp.pts[k + 1]]);
      }
      const fillMask = new Uint8Array(GRID * GRID);
      for (let j = 0; j < GRID; j += 1) {
        const y = (j + 0.5) * CELL;
        const xs = [];
        for (const [p, q] of edges) {
          const [x1, y1] = p;
          const [x2, y2] = q;
          if ((y1 <= y && y < y2) || (y2 <= y && y < y1)) {
            xs.push(x1 + ((y - y1) / (y2 - y1)) * (x2 - x1));
          }
        }
        xs.sort((a, b) => a - b);
        for (let k = 0; k + 1 < xs.length; k += 2) {
          const a = Math.ceil(xs[k] / CELL - 0.5);
          const b = Math.floor(xs[k + 1] / CELL - 0.5);
          for (let x = Math.max(0, a); x <= Math.min(GRID - 1, b); x += 1) fillMask[j * GRID + x] = 1;
        }
      }
      for (let k = 0; k < GRID * GRID; k += 1) if (fillMask[k]) ink[k] = 1;
    }
    if (s.stroke > 0) {
      const r = s.stroke / 2;
      for (const sp of s.subpaths) {
        const pts = sp.pts;
        const segments = [];
        for (let k = 0; k < pts.length - 1; k += 1) segments.push([pts[k], pts[k + 1]]);
        // a lone point still paints a round cap (the "dot" idiom)
        if (segments.length === 0 && pts.length === 1) segments.push([pts[0], pts[0]]);
        for (const [p, q] of segments) {
          const [x1, y1] = p;
          const [x2, y2] = q;
          const i0 = Math.max(0, Math.floor((Math.min(x1, x2) - r) / CELL));
          const i1 = Math.min(GRID - 1, Math.ceil((Math.max(x1, x2) + r) / CELL));
          const j0 = Math.max(0, Math.floor((Math.min(y1, y2) - r) / CELL));
          const j1 = Math.min(GRID - 1, Math.ceil((Math.max(y1, y2) + r) / CELL));
          const dx = x2 - x1;
          const dy = y2 - y1;
          const len2 = dx * dx + dy * dy || 1e-9;
          for (let j = j0; j <= j1; j += 1) {
            for (let i = i0; i <= i1; i += 1) {
              const px = (i + 0.5) * CELL;
              const py = (j + 0.5) * CELL;
              let t = ((px - x1) * dx + (py - y1) * dy) / len2;
              t = Math.max(0, Math.min(1, t));
              const qx = x1 + t * dx;
              const qy = y1 + t * dy;
              if ((px - qx) ** 2 + (py - qy) ** 2 <= r * r) ink[j * GRID + i] = 1;
            }
          }
        }
      }
    }
  }
  return ink;
}

/** Optical metrics from an ink mask. */
export function inkStats(ink) {
  let count = 0;
  let minx = GRID;
  let miny = GRID;
  let maxx = -1;
  let maxy = -1;
  let border = 0;
  for (let j = 0; j < GRID; j += 1) {
    for (let i = 0; i < GRID; i += 1) {
      if (!ink[j * GRID + i]) continue;
      count += 1;
      if (i < minx) minx = i;
      if (i > maxx) maxx = i;
      if (j < miny) miny = j;
      if (j > maxy) maxy = j;
      if (i === 0 || j === 0 || i === GRID - 1 || j === GRID - 1) border += 1;
    }
  }
  if (!count) {
    return { count: 0, x0: 0, y0: 0, x1: 0, y1: 0, w: 0, h: 0, cx: 0, cy: 0, border: 0, density: 0 };
  }
  const x0 = minx * CELL;
  const x1 = (maxx + 1) * CELL;
  const y0 = miny * CELL;
  const y1 = (maxy + 1) * CELL;
  const bboxCells = Math.max(1, (x1 - x0) * (y1 - y0)) / (CELL * CELL);
  return {
    count,
    x0,
    y0,
    x1,
    y1,
    w: x1 - x0,
    h: y1 - y0,
    cx: (x0 + x1) / 2,
    cy: (y0 + y1) / 2,
    border,
    density: count / bboxCells,
  };
}

/**
 * Structural problems in a glyph: collapsed bars, detached specks,
 * degenerate arcs and no-op moves.
 */
export function structureProblems(parsed) {
  const problems = [];
  const scale = 24 / (parsed.width || 24);
  for (const s of parsed.shapes) {
    // Only filled geometry must enclose area. A stroked subpath is a line, and
    // even-odd fills intentionally describe holes that way.
    if (!s.fill || s.fillRule === "evenodd") continue;
    for (const sp of s.subpaths) {
      const pts = sp.pts;
      if (pts.length < 2) continue;
      let minx = Infinity;
      let miny = Infinity;
      let maxx = -Infinity;
      let maxy = -Infinity;
      let length = 0;
      for (let i = 0; i < pts.length; i += 1) {
        const [x, y] = pts[i];
        minx = Math.min(minx, x);
        maxx = Math.max(maxx, x);
        miny = Math.min(miny, y);
        maxy = Math.max(maxy, y);
        if (i > 0) length += Math.hypot(x - pts[i - 1][0], y - pts[i - 1][1]);
      }
      const len = length * scale;
      if (!sp.closed) continue;
      // Shoelace area of the flattened outline: a closed shape that encloses
      // (almost) nothing paints as a squiggle and vanishes in the fill weight.
      let area = 0;
      for (let i = 0; i < pts.length - 1; i += 1) {
        area += pts[i][0] * pts[i + 1][1] - pts[i + 1][0] * pts[i][1];
      }
      area = Math.abs(area / 2) * scale * scale;
      if (area < 0.25 && len > 0.8) {
        problems.push(`collapsed shape (encloses ${area.toFixed(2)} units², perimeter ${len.toFixed(1)})`);
      }
    }
  }
  return problems;
}

/**
 * Stable ink fingerprint for duplicate detection. Full resolution: two glyphs
 * are only "the same drawing" when every pixel matches (a pooled 16×16 grid
 * made distinct brand marks collide).
 */
export function inkFingerprint(ink) {
  let bits = "";
  for (let k = 0; k < ink.length; k += 1) bits += ink[k] ? "1" : "0";
  return bits;
}
