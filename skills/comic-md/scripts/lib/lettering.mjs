// Lettering: place captions, balloons, tails and sound effects inside one
// panel. Every box is clamped to the panel's safe area, so nothing can leave
// the panel. The layout shrinks the type, then the characters, before it
// gives up and reports the panel as crowded.

import { widthEm, wrap, plain } from './text.mjs';
import { drawFigure, lum } from './scenes.mjs';

const R = (n) => Math.round(n * 100) / 100;
const clamp = (v, lo, hi) => Math.min(Math.max(v, lo), Math.max(lo, hi));

// [figure height as a share of panel height, type scale]. Tried in order.
const ATTEMPTS = [[0.46, 1], [0.46, 0.92], [0.4, 0.92], [0.4, 0.84], [0.34, 0.84], [0.34, 0.76], [0.28, 0.76], [0.28, 0.68], [0.24, 0.62]];

const BURST = 1.17;
const ratioCache = new Map();
/** How tall the head top stands above the base, as a share of the figure height. */
function headRatio(kind, pal) {
  if (!ratioCache.has(kind)) {
    const f = drawFigure(kind, 0, 1, 1, '#000', pal, {});
    ratioCache.set(kind, 1 - f.headTop);
  }
  return ratioCache.get(kind);
}

/** The x position, as a share of panel width, of each speaker. */
function slots(names, explicit, rtl) {
  const n = names.length;
  const auto = (i) => (n === 1 ? 0.5 : 0.5 + (i - (n - 1) / 2) * (n === 2 ? 0.4 : n === 3 ? 0.3 : 0.24));
  return names.map((name, i) => {
    const at = explicit.get(name);
    if (at === 'left') return 0.27;
    if (at === 'right') return 0.73;
    if (at === 'center') return 0.5;
    return rtl ? 1 - auto(i) : auto(i);
  });
}

/** Wrap and measure a balloon's text at a font size. Sizes are millimetres. */
function measureBalloon(text, fs, theme, maxTextW, type) {
  const f = theme.charW;
  const caps = theme.caps;
  const lh = theme.lh;
  const total = widthEm(text, f, caps);
  const maxEm = Math.max(3, maxTextW / fs);
  let lines = Math.max(Math.ceil(total / maxEm), Math.round(Math.sqrt(total / (2.3 * lh))), 1);
  let w = wrap(text, Math.min(maxEm, (total / lines) * 1.1 + 0.8), f, caps);
  // Fewer lines can still fit within the maximum width.
  for (let guard = 0; guard < 4 && w.lines.length > lines + 1 && w.widest < maxEm * 0.98; guard++) {
    lines++;
    w = wrap(text, Math.min(maxEm, (total / lines) * 1.1 + 0.8), f, caps);
  }
  const tw = Math.min(maxTextW, w.widest * fs * 1.05 + fs * 0.2);
  const th = w.lines.length * lh * fs;
  // A burst's spikes reach BURST times its inner radius; size it so the spikes stay in the box.
  const k = type === 'shout' ? 1.5 * BURST : type === 'thought' ? 1.42 : 1.34;
  const pad = fs * 0.3;
  const rx = (tw / 2) * k + pad;
  const ry = (th / 2) * (type === 'shout' ? 1.6 * BURST : type === 'thought' ? 1.46 : 1.4) + pad;
  return { tw, th, rx, ry, lines: w.lines.length };
}

const overlaps = (a, b, gap = 0) => a.x < b.x + b.w + gap && b.x < a.x + a.w + gap && a.y < b.y + b.h + gap && b.y < a.y + a.h + gap;

/** Deterministic wobble for burst edges. */
function wob(i, seed) {
  const x = Math.sin(i * 12.9898 + seed * 78.233) * 43758.5453;
  return x - Math.floor(x);
}

function burstPoints(cx, cy, rx, ry, seed) {
  const n = 18;
  const pts = [];
  for (let i = 0; i < n * 2; i++) {
    const a = (i / (n * 2)) * Math.PI * 2;
    const spike = i % 2 === 0;
    const k = spike ? 1 + wob(i, seed) * 0.16 : 0.8 + wob(i + 40, seed) * 0.06;
    pts.push([cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]);
  }
  return pts;
}

const pt = (p) => `${R(p[0])} ${R(p[1])}`;

/** Shapes for one balloon. Returns the outline layer and the fill layer. */
function balloonShapes(b, theme) {
  const { cx, cy, rx, ry, type, tip, seed } = b;
  const body = (extra = '') => {
    if (type === 'shout') return `<polygon points="${burstPoints(cx, cy, rx / BURST, ry / BURST, seed).map((p) => `${R(p[0])},${R(p[1])}`).join(' ')}"${extra}/>`;
    if (type === 'thought') {
      let s = `<ellipse cx="${R(cx)}" cy="${R(cy)}" rx="${R(rx * 0.92)}" ry="${R(ry * 0.92)}"${extra}/>`;
      const rc = Math.min(rx, ry) * 0.36;
      for (let i = 0; i < 11; i++) {
        const a = (i / 11) * Math.PI * 2 + 0.2;
        s += `<circle cx="${R(cx + rx * 0.78 * Math.cos(a))}" cy="${R(cy + ry * 0.78 * Math.sin(a))}" r="${R(rc)}"${extra}/>`;
      }
      return s;
    }
    return `<ellipse cx="${R(cx)}" cy="${R(cy)}" rx="${R(rx)}" ry="${R(ry)}"${extra}/>`;
  };
  let tail = () => '';
  if (tip) {
    const dx = tip.x - cx;
    const dy = tip.y - cy;
    const th0 = Math.atan2(dy / ry, dx / rx);
    const edge = (th) => [cx + rx * Math.cos(th), cy + ry * Math.sin(th)];
    const inside = Math.hypot(dx / rx, dy / ry) < 1.05;
    if (!inside && type === 'thought') {
      const e = edge(th0);
      const len = Math.hypot(tip.x - e[0], tip.y - e[1]);
      const radii = [ry * 0.22, ry * 0.15, ry * 0.095];
      const ts = [0.2, 0.52, 0.86];
      tail = (extra) => radii.map((r, i) => `<circle cx="${R(e[0] + (tip.x - e[0]) * ts[i])}" cy="${R(e[1] + (tip.y - e[1]) * ts[i])}" r="${R(Math.min(r, len * 0.16))}"${extra}/>`).join('');
    } else if (!inside) {
      const halfW = Math.min(ry * 0.3, 2.3 * (b.k || 1));
      const spread = Math.min(0.32, halfW / rx) * (type === 'shout' ? 0.8 : 1);
      const b1 = edge(th0 - spread);
      const b2 = edge(th0 + spread);
      const len = Math.hypot(tip.x - (b1[0] + b2[0]) / 2, tip.y - (b1[1] + b2[1]) / 2) || 1;
      const nx = -(tip.y - cy) / (Math.hypot(dx, dy) || 1);
      const ny = (tip.x - cx) / (Math.hypot(dx, dy) || 1);
      const bend = len * 0.1 * (b.bend || 1);
      const c1 = [(b1[0] + tip.x) / 2 + nx * bend, (b1[1] + tip.y) / 2 + ny * bend];
      const c2 = [(b2[0] + tip.x) / 2 + nx * bend * 0.4, (b2[1] + tip.y) / 2 + ny * bend * 0.4];
      tail = (extra) => `<path d="M${pt(b1)}Q${pt(c1)} ${pt([tip.x, tip.y])}Q${pt(c2)} ${pt(b2)}Z"${extra}/>`;
    }
  }
  const sw = theme.sw;
  const dash = type === 'whisper' ? ` stroke-dasharray="${R(sw * 2.2)} ${R(sw * 1.6)}"` : '';
  const outline = type === 'whisper'
    ? `<g fill="none" stroke="${theme.pal.ink}" stroke-width="${R(sw * 2)}"${dash} stroke-linejoin="round">${body()}${tail('')}</g>`
    : `<g fill="${theme.pal.ink}" stroke="${theme.pal.ink}" stroke-width="${R(sw * 2)}" stroke-linejoin="round">${body()}${tail('')}</g>`;
  const fill = `<g fill="${theme.balloonFill}">${body()}${tail('')}</g>`;
  return { outline, fill };
}

const FACE_WIDTH = 0.58;
const FACE_SHARE_OF_VISIBLE = 0.6;

function faceBox({ hx, headTop, fh }, panelHeight) {
  const w = fh * FACE_WIDTH;
  return { x: hx - w / 2, y: headTop, w, h: (panelHeight - headTop) * FACE_SHARE_OF_VISIBLE };
}

function coveredShare(face, box) {
  const w = Math.min(face.x + face.w, box.x + box.w) - Math.max(face.x, box.x);
  const h = Math.min(face.y + face.h, box.y + box.h) - Math.max(face.y, box.y);
  return w > 0 && h > 0 ? (w * h) / (face.w * face.h) : 0;
}

/**
 * Letter one panel.
 * panel: { items, ... }; size: { w, h } in mm; ctx: { theme, k, rtl, figures (bool),
 * cast, speakerIndex(name) }.
 * Returns { svg, html, figureSvg, boxes, scale, crowded }.
 */
export function letterPanel(panel, size, ctx) {
  const { theme, k, rtl } = ctx;
  const pw = size.w;
  const ph = size.h;
  const m = theme.safe * k;
  const gap = 1.1 * k;
  const items = (panel.items || []).filter((it) => it.type !== 'note');
  const say = items.filter((it) => ['say', 'thought', 'shout', 'whisper'].includes(it.type));
  const names = [];
  const explicit = new Map();
  for (const it of say) {
    if (it.off) continue;
    if (!names.includes(it.speaker)) names.push(it.speaker);
    if (it.at && !explicit.has(it.speaker)) explicit.set(it.speaker, it.at);
  }
  const xs = slots(names, explicit, rtl);
  const drawFigures = ctx.figures && names.length > 0;
  const firstSay = items.findIndex((it) => ['say', 'thought', 'shout', 'whisper'].includes(it.type));
  const captions = items.map((it, i) => ({ it, i })).filter(({ it }) => it.type === 'caption');
  const topCaps = captions.filter(({ it, i }) => (it.place ? it.place !== 'bottom' : firstSay === -1 || i < firstSay));
  const botCaps = captions.filter((c) => !topCaps.includes(c));
  const sfxItems = items.filter((it) => it.type === 'sfx');

  const attempt = ([figShare, scale], force) => {
    const fs = theme.fs * k * scale;
    const boxes = [];
    const out = { cap: [], bal: [], sfx: [] };
    const capFs = fs * theme.capFs;
    const capPad = fs * 0.55;
    const makeCap = (it) => {
      const maxW = (pw - 2 * m) * (pw < 55 * k ? 1 : 0.86);
      const wr = wrap(plain(it.text), (maxW - 2 * capPad) / capFs, theme.capW, theme.capCaps);
      const w = Math.min(maxW, wr.widest * capFs * 1.06 + 2 * capPad + capFs * 0.2);
      const h = wr.lines.length * theme.lh * capFs + 2 * capPad * 0.9;
      return { it, w, h };
    };
    // Captions.
    let yTop = m;
    for (const { it } of topCaps) {
      const c = makeCap(it);
      const align = it.at || (rtl ? 'right' : 'left');
      c.x = align === 'left' ? m : align === 'right' ? pw - m - c.w : (pw - c.w) / 2;
      c.y = yTop;
      yTop += c.h + gap;
      out.cap.push(c);
      boxes.push(c);
    }
    let yBot = ph - m;
    for (const { it } of botCaps) {
      const c = makeCap(it);
      const align = it.at || (rtl ? 'right' : 'left');
      c.x = align === 'left' ? m : align === 'right' ? pw - m - c.w : (pw - c.w) / 2;
      c.y = yBot - c.h;
      yBot = c.y - gap;
      out.cap.push(c);
      boxes.push(c);
    }
    // Characters.
    const figs = new Map();
    let headMax = 0;
    if (drawFigures) {
      names.forEach((name, i) => {
        const kind = ctx.cast[name] || 'person';
        const target = ph * figShare * (names.length >= 3 ? 0.88 : 1);
        let fh = target / headRatio(kind, theme.pal);
        fh = Math.min(fh, pw * 0.62 * (names.length > 2 ? 0.8 : 1) / 0.66 * (names.length > 1 ? 0.8 : 1.15));
        const head = fh * headRatio(kind, theme.pal);
        const hx = clamp(xs[i] * pw, fh * 0.34, pw - fh * 0.34);
        figs.set(name, { kind, fh, hx, headTop: ph - head, colorIndex: ctx.speakerIndex(name) });
        headMax = Math.max(headMax, head);
      });
    }
    const aimY = (name) => (figs.get(name) ? figs.get(name).headTop - 0.9 * k : ph * 0.64);
    const aimX = (name, i) => (figs.get(name) ? figs.get(name).hx : xs[names.indexOf(name)] * pw);
    const zoneBottom = Math.min(yBot, (drawFigures ? ph - headMax : ph * 0.66) - 2.2 * k);
    // Balloons.
    let prev = null;
    let ok = true;
    const maxTextW = Math.max(8 * k, (pw - 2 * m) / 1.4 - fs * 0.5);
    let seed = 1;
    for (const it of say) {
      const type = it.type;
      const mb = measureBalloon(plain(it.text), fs, theme, Math.min(maxTextW, 46 * k + fs * 4), type);
      const w = Math.min(mb.rx * 2, pw - 2 * m);
      const h = mb.ry * 2;
      const speakerX = it.off
        ? (it.at === 'right' || (!it.at && rtl) ? pw - m * 0.5 : m * 0.5)
        : aimX(it.speaker);
      const ideal = it.off ? (it.at === 'right' || (!it.at && rtl) ? pw * 0.68 : pw * 0.32) : speakerX;
      const b = { it, type, w, h, rx: w / 2, ry: h / 2, tw: mb.tw, th: mb.th, seed: seed++ };
      b.x = clamp(ideal - w / 2, m, pw - m - w);
      let y = prev ? Math.max(yTop, prev.y + (Math.abs(prev.x + prev.w / 2 - (b.x + w / 2)) < (prev.w + w) / 2 ? prev.h + gap : prev.h * 0.32)) : yTop;
      for (let guard = 0; guard < 12; guard++) {
        const hit = boxes.find((o) => overlaps({ x: b.x, y, w, h }, o, gap * 0.6));
        if (!hit) break;
        y = hit.y + hit.h + gap;
      }
      if (y + h > zoneBottom) {
        ok = false;
        if (!force) return { ok };
        y = clamp(y, m, ph - m - h);
      }
      b.y = y;
      b.cx = b.x + w / 2;
      b.cy = b.y + h / 2;
      const target = it.off ? { x: speakerX, y: b.cy + h * 0.3 } : { x: aimX(it.speaker), y: aimY(it.speaker) };
      b.target = target;
      out.bal.push(b);
      boxes.push(b);
      prev = b;
    }
    // Let the stack sink toward the characters, so tails stay short.
    if (ok && out.bal.length) {
      const slack = zoneBottom - Math.max(...out.bal.map((b) => b.y + b.h));
      const shift = Math.max(0, slack * 0.6);
      for (const b of out.bal) {
        b.y += shift;
        b.cy += shift;
      }
    }
    // Tails stop short of any other balloon in their way.
    for (const b of out.bal) {
      let tx = b.target.x;
      let ty = b.target.y;
      if (!b.it.off) tx = clamp(tx + (b.cx - tx) * 0.12, m * 0.4, pw - m * 0.4);
      ty = clamp(ty, m * 0.4, ph - m * 0.4);
      const others = out.bal.filter((o) => o !== b).concat(out.cap);
      let stop = 1;
      for (let t = 0.1; t <= 1.0001; t += 0.04) {
        const px = b.cx + (tx - b.cx) * t;
        const py = b.cy + (ty - b.cy) * t;
        if (others.some((o) => px > o.x - gap && px < o.x + o.w + gap && py > o.y - gap && py < o.y + o.h + gap)) {
          stop = t - 0.04;
          break;
        }
      }
      b.tip = { x: b.cx + (tx - b.cx) * stop, y: b.cy + (ty - b.cy) * stop };
      b.bend = (b.tip.x - b.cx) * (rtl ? -1 : 1) >= 0 ? 1 : -1;
    }
    // Sound effects go in the free space.
    const faces = [...figs.values()].map((fig) => faceBox(fig, ph));
    let flip = 1;
    let tiny = false;
    for (const it of sfxItems) {
      const sizeK = it.size === 'big' ? 3.5 : it.size === 'small' ? 1.9 : 2.7;
      let S = fs * sizeK * (theme.sfxScale || 1);
      const text = plain(it.text);
      const tilt = theme.tilt * flip;
      flip = -flip;
      const rad = Math.abs(tilt) * (Math.PI / 180);
      let w;
      let h;
      let bw;
      let bh;
      const dims = () => {
        w = widthEm(text, theme.sfxW, true) * S * 1.08 + S * 0.24;
        h = S * 1.05;
        bw = w * Math.cos(rad) + h * Math.sin(rad);
        bh = w * Math.sin(rad) + h * Math.cos(rad);
      };
      dims();
      for (let guard = 0; (bw > pw - 2 * m || bh > ph - 2 * m) && guard < 120; guard++) {
        S *= 0.92;
        dims();
      }
      if (S < fs * 0.9) tiny = true;
      const cols = it.at === 'left' ? [0.2] : it.at === 'right' ? [0.8] : it.at === 'center' ? [0.5] : rtl ? [0.25, 0.75, 0.5] : [0.75, 0.25, 0.5];
      const rows = it.place === 'top' ? [0.12] : it.place === 'bottom' ? [0.88] : it.place === 'middle' ? [0.5] : [0.5, 0.18, 0.82, 0.34, 0.66, 1];
      let best = null;
      for (const rr of rows) {
        for (const cc of cols) {
          const x = clamp(cc * pw - bw / 2, m, pw - m - bw);
          const y = clamp(rr * ph - bh / 2, m, ph - m - bh);
          const cand = { x, y, w: bw, h: bh };
          const hits = boxes.filter((o) => overlaps(cand, o, gap * 0.5)).length;
          const area = boxes.reduce((s, o) => s + (overlaps(cand, o, 0) ? 1 : 0), 0);
          const faceCover = faces.reduce((sum, face) => sum + coveredShare(face, cand), 0);
          const score = hits * 10 + area + faceCover * 4;
          if (!best || score < best.score) best = { ...cand, score };
          if (!score) break;
        }
        if (best && best.score === 0) break;
      }
      const e = { it, x: best.x, y: best.y, w: best.w, h: best.h, S, tilt, rw: w, rh: h };
      out.sfx.push(e);
      boxes.push(e);
    }
    return { ok, out, figs, scale, fs, capFs, capPad, tiny };
  };

  let used = null;
  for (const a of ATTEMPTS) {
    const r = attempt(a, false);
    if (r.ok) {
      used = { ...r, att: a };
      break;
    }
  }
  let crowded = false;
  if (!used) {
    // Past the readable range: keep shrinking until everything fits inside the panel.
    crowded = true;
    for (let s = 0.56; s >= 0.1 && !used; s -= 0.06) {
      const a = [0.24, s];
      const r = attempt(a, false);
      if (r.ok) used = { ...r, att: a };
    }
    used ||= { ...attempt([0.24, 0.1], true), att: [0.24, 0.1] };
  } else if (used.att[1] < 0.68 || used.tiny) crowded = true;
  const { out, figs, fs, capFs, capPad } = used;

  // Compose the output.
  const bals = out.bal;
  let svg = '';
  let fillLayer = '';
  let html = '';
  for (const b of bals) {
    const sh = balloonShapes({ ...b, tip: b.tip, k }, theme);
    svg += sh.outline;
    fillLayer += sh.fill;
    const tw = b.tw * 1.08;
    html += `<div class="bt t-${b.type}" dir="auto" style="left:${R(b.cx - tw / 2)}mm;top:${R(b.cy - b.th / 2)}mm;width:${R(tw)}mm;height:${R(b.th)}mm;--fs:${R(fs)}mm"><span>${ctx.inline(b.it.text)}</span></div>`;
  }
  for (const c of out.cap) {
    html += `<div class="cap" dir="auto" style="left:${R(c.x)}mm;top:${R(c.y)}mm;width:${R(c.w)}mm;height:${R(c.h)}mm;--fs:${R(capFs)}mm;padding:${R(capPad * 0.9)}mm ${R(capPad)}mm"><span>${ctx.inline(c.it.text)}</span></div>`;
  }
  for (const s of out.sfx) {
    html += `<div class="sfx" dir="auto" style="left:${R(s.x + s.w / 2 - s.rw / 2)}mm;top:${R(s.y + s.h / 2 - s.rh / 2)}mm;width:${R(s.rw)}mm;height:${R(s.rh)}mm;--fs:${R(s.S)}mm;transform:rotate(${R(s.tilt)}deg)"><span>${ctx.inline(s.it.text)}</span></div>`;
  }

  let figureSvg = '';
  const placed = [];
  if (drawFigures) {
    for (const name of names) {
      const f = figs.get(name);
      const col = theme.pal.fig[f.colorIndex % theme.pal.fig.length];
      const fig = drawFigure(f.kind, f.hx, ph, f.fh, col, theme.pal, { ...theme.figure, eyeColor: lum(col) < 0.45 ? theme.pal.light : theme.pal.ink });
      figureSvg += fig.svg;
      placed.push({ name, x: f.hx, headTop: fig.headTop });
    }
  }
  const boxes = [
    ...bals.map((b) => ({ kind: 'balloon', x: b.x, y: b.y, w: b.w, h: b.h })),
    ...bals.filter((b) => b.tip).map((b) => ({ kind: 'tail', x: b.tip.x, y: b.tip.y, w: 0, h: 0 })),
    ...out.cap.map((c) => ({ kind: 'caption', x: c.x, y: c.y, w: c.w, h: c.h })),
    ...out.sfx.map((s) => ({ kind: 'sfx', x: s.x, y: s.y, w: s.w, h: s.h })),
  ];
  return { svg: svg + fillLayer, html, figureSvg, boxes, scale: used.att[1], crowded, figures: placed };
}
