// Placeholder art: flat-colour scenes, character silhouettes and tone overlays,
// all drawn as simple SVG in the theme's palette. A panel with no image never
// looks empty. Coordinates are millimetres; the SVG viewBox is the panel size.

const R = (n) => Math.round(n * 100) / 100;
const rect = (x, y, w, h, fill, extra = '') => `<rect x="${R(x)}" y="${R(y)}" width="${R(w)}" height="${R(h)}" fill="${fill}"${extra ? ' ' + extra : ''}/>`;
const circ = (x, y, r, fill, extra = '') => `<circle cx="${R(x)}" cy="${R(y)}" r="${R(r)}" fill="${fill}"${extra ? ' ' + extra : ''}/>`;
const ell = (x, y, rx, ry, fill, extra = '') => `<ellipse cx="${R(x)}" cy="${R(y)}" rx="${R(rx)}" ry="${R(ry)}" fill="${fill}"${extra ? ' ' + extra : ''}/>`;
const poly = (pts, fill, extra = '') => `<polygon points="${pts.map((p) => `${R(p[0])},${R(p[1])}`).join(' ')}" fill="${fill}"${extra ? ' ' + extra : ''}/>`;
const line = (x1, y1, x2, y2, stroke, sw, extra = '') => `<line x1="${R(x1)}" y1="${R(y1)}" x2="${R(x2)}" y2="${R(y2)}" stroke="${stroke}" stroke-width="${R(sw)}" stroke-linecap="round"${extra ? ' ' + extra : ''}/>`;

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const hex = (c) => {
  const m = /^#([0-9a-f]{6})$/i.exec(c);
  const n = m ? parseInt(m[1], 16) : 0x808080;
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
/** Mix colour a toward colour b by t (0 to 1). */
export function mix(a, b, t) {
  const A = hex(a);
  const B = hex(b);
  return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join('');
}

/** Brightness of a #rrggbb colour, 0 (black) to 1 (white). */
export function lum(c) {
  const [r, g, b] = hex(c);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
}

/** The same palette after dark. */
export function nightPal(p, dark = '#0b1020') {
  const out = { ...p };
  for (const k of ['sky', 'sky2', 'wall', 'wall2', 'floor', 'floor2', 'glass']) out[k] = mix(p[k], dark, 0.62);
  out.light = mix(p.light, '#ffe9a8', 0.55);
  return out;
}

export const SCENES = {
  plain: 'A flat colour field with a big pale sun and a ground line.',
  sky: 'Open sky with clouds and a sun.',
  office: 'An office with a window, a desk, a monitor and a plant.',
  kitchen: 'A kitchen with tiles, cupboards, a stove and a pot.',
  street: 'A street with buildings, a lamp post and a road.',
  crosswalk: 'A road crossing with zebra stripes and a traffic light.',
  city: 'A city skyline with lit windows.',
  space: 'Deep space with stars and a ringed planet.',
  cockpit: 'A ship cockpit with a console and a view of space.',
  classroom: 'A classroom with a chalkboard, a clock and desks.',
  corridor: 'A long corridor with lockers.',
  room: 'A living room with a window, a lamp and a rug.',
  forest: 'A forest in layers, with a path.',
  sea: 'The sea at the horizon, with a boat.',
};
export const SCENE_IDS = Object.keys(SCENES);

function windowsGrid(x, y, w, h, cols, rows, fill, lit, r, litChance = 0.3) {
  let s = '';
  const cw = w / cols;
  const ch = h / rows;
  for (let i = 0; i < cols; i++) {
    for (let j = 0; j < rows; j++) {
      s += rect(x + i * cw + cw * 0.2, y + j * ch + ch * 0.2, cw * 0.6, ch * 0.55, r() < litChance ? lit : fill);
    }
  }
  return s;
}

const BUILDERS = {
  plain(w, h, p) {
    const u = Math.min(w, h);
    const r = rng(11);
    let s = rect(0, 0, w, h, p.sky) + rect(0, h * 0.3, w, h * 0.5, p.sky2, 'opacity="0.55"') + circ(w * 0.7, h * 0.4, u * 0.3, p.sky2) + circ(w * 0.7, h * 0.4, u * 0.2, p.light, 'opacity="0.35"') + circ(w * 0.7, h * 0.4, u * 0.1, p.light);
    for (let i = 0; i < 14; i++) s += circ(r() * w, r() * h * 0.55, u * (0.006 + r() * 0.008), p.light, 'opacity="0.7"');
    s += `<path d="M0 ${R(h * 0.7)}Q${R(w * 0.3)} ${R(h * 0.58)} ${R(w * 0.6)} ${R(h * 0.68)}T${R(w)} ${R(h * 0.62)}L${R(w)} ${R(h)}L0 ${R(h)}z" fill="${p.wall2}"/>`;
    s += poly([[0, h * 0.78], [w, h * 0.62], [w, h], [0, h]], p.floor);
    for (let i = 0; i < 9; i++) {
      const x = r() * w;
      const y = h * (0.8 + r() * 0.18);
      s += line(x, y, x - u * 0.02, y - u * 0.05, p.floor2, u * 0.008) + line(x, y, x + u * 0.005, y - u * 0.06, p.floor2, u * 0.008) + line(x, y, x + u * 0.025, y - u * 0.045, p.floor2, u * 0.008);
    }
    return s;
  },
  sky(w, h, p) {
    const u = Math.min(w, h);
    const cloud = (x, y, s) => circ(x, y, s, p.light) + circ(x + s * 1.1, y + s * 0.2, s * 0.8, p.light) + circ(x - s * 1.0, y + s * 0.25, s * 0.7, p.light) + rect(x - s * 1.6, y + s * 0.45, s * 3.4, s * 0.6, p.light);
    const bird = (x, y, s) => `<path d="M${R(x - s)} ${R(y)}Q${R(x - s * 0.5)} ${R(y - s * 0.7)} ${R(x)} ${R(y)}Q${R(x + s * 0.5)} ${R(y - s * 0.7)} ${R(x + s)} ${R(y)}" fill="none" stroke="${p.dark}" stroke-width="${R(u * 0.008)}" stroke-linecap="round"/>`;
    let s = rect(0, 0, w, h, p.sky) + rect(0, h * 0.28, w, h * 0.27, p.sky2, 'opacity="0.35"') + rect(0, h * 0.55, w, h * 0.45, p.sky2);
    s += circ(w * 0.22, h * 0.25, u * 0.24, p.accent, 'opacity="0.18"') + circ(w * 0.22, h * 0.25, u * 0.16, p.accent);
    s += rect(w * 0.45, h * 0.12, w * 0.5, u * 0.014, p.light, 'opacity="0.5"') + rect(w * 0.6, h * 0.155, w * 0.35, u * 0.01, p.light, 'opacity="0.4"') + rect(0, h * 0.44, w * 0.4, u * 0.012, p.light, 'opacity="0.45"');
    s += cloud(w * 0.62, h * 0.3, u * 0.12) + cloud(w * 0.2, h * 0.5, u * 0.07) + cloud(w * 0.3, h * 0.62, u * 0.09) + cloud(w * 0.85, h * 0.72, u * 0.1) + cloud(w * 0.5, h * 0.9, u * 0.12);
    s += bird(w * 0.52, h * 0.46, u * 0.04) + bird(w * 0.62, h * 0.5, u * 0.03) + bird(w * 0.46, h * 0.53, u * 0.025);
    return s;
  },
  office(w, h, p) {
    const u = Math.min(w, h);
    const r = rng(7);
    let s = rect(0, 0, w, h, p.wall) + rect(0, h * 0.74, w, h * 0.26, p.floor);
    s += rect(w * 0.07, h * 0.1, w * 0.4, h * 0.42, p.dark) + rect(w * 0.085, h * 0.12, w * 0.37, h * 0.38, p.glass);
    s += rect(w * 0.1, h * 0.34, w * 0.07, h * 0.16, p.wall2) + rect(w * 0.19, h * 0.28, w * 0.09, h * 0.22, p.sky2) + rect(w * 0.3, h * 0.37, w * 0.08, h * 0.13, p.wall2) + rect(w * 0.39, h * 0.3, w * 0.07, h * 0.2, p.sky2);
    s += rect(w * 0.268, h * 0.12, u * 0.012, h * 0.38, p.dark);
    s += circ(w * 0.7, h * 0.17, u * 0.07, p.light, `stroke="${p.dark}" stroke-width="${R(u * 0.012)}"`) + line(w * 0.7, h * 0.17, w * 0.7, h * 0.125, p.dark, u * 0.01) + line(w * 0.7, h * 0.17, w * 0.725, h * 0.185, p.dark, u * 0.01);
    s += rect(w * 0.55, h * 0.58, w * 0.45, h * 0.05, p.dark) + rect(w * 0.6, h * 0.63, u * 0.03, h * 0.14, p.dark) + rect(w * 0.93, h * 0.63, u * 0.03, h * 0.14, p.dark);
    s += rect(w * 0.64, h * 0.4, w * 0.2, h * 0.14, p.dark) + rect(w * 0.655, h * 0.415, w * 0.17, h * 0.11, p.glass) + rect(w * 0.73, h * 0.54, w * 0.03, h * 0.04, p.dark);
    s += line(w * 0.67, h * 0.45, w * 0.77, h * 0.45, p.light, u * 0.008) + line(w * 0.67, h * 0.49, w * 0.74, h * 0.49, p.light, u * 0.008);
    s += poly([[w * 0.03, h * 0.9], [w * 0.1, h * 0.9], [w * 0.09, h * 0.99], [w * 0.04, h * 0.99]], p.accent);
    for (let i = 0; i < 5; i++) s += ell(w * (0.065 + (r() - 0.5) * 0.07), h * (0.8 - r() * 0.07), u * 0.025, u * 0.06, p.accent2, `transform="rotate(${R((r() - 0.5) * 70)} ${R(w * 0.065)} ${R(h * 0.9)})"`);
    return s;
  },
  kitchen(w, h, p) {
    const u = Math.min(w, h);
    const t = u * 0.1;
    let s = rect(0, 0, w, h, p.wall);
    for (let x = 0; x < w; x += t) s += line(x, 0, x, h * 0.7, p.wall2, u * 0.005);
    for (let y = 0; y < h * 0.7; y += t) s += line(0, y, w, y, p.wall2, u * 0.005);
    s += rect(0, h * 0.62, w, h * 0.38, p.floor) + rect(0, h * 0.6, w, h * 0.04, p.dark);
    s += rect(w * 0.04, h * 0.04, w * 0.28, h * 0.22, p.floor2) + rect(w * 0.34, h * 0.04, w * 0.28, h * 0.22, p.floor2) + circ(w * 0.31, h * 0.15, u * 0.012, p.light) + circ(w * 0.35, h * 0.15, u * 0.012, p.light);
    s += rect(w * 0.7, h * 0.08, w * 0.24, h * 0.34, p.dark) + rect(w * 0.72, h * 0.1, w * 0.2, h * 0.3, p.glass) + circ(w * 0.82, h * 0.25, u * 0.06, p.accent2);
    s += rect(w * 0.55, h * 0.44, w * 0.38, h * 0.16, p.dark) + rect(w * 0.53, h * 0.42, w * 0.42, h * 0.035, p.accent);
    s += ell(w * 0.74, h * 0.42, u * 0.1, u * 0.025, p.light) + rect(w * 0.64, h * 0.34, u * 0.2, h * 0.08, p.light) + line(w * 0.6, h * 0.355, w * 0.64, h * 0.355, p.light, u * 0.015);
    for (let i = 0; i < 4; i++) s += circ(w * (0.1 + i * 0.09), h * 0.31, u * 0.012, p.dark) + line(w * (0.1 + i * 0.09), h * 0.28, w * (0.1 + i * 0.09), h * 0.31, p.dark, u * 0.006);
    return s;
  },
  street(w, h, p) {
    const u = Math.min(w, h);
    const r = rng(11);
    let s = rect(0, 0, w, h, p.sky) + rect(0, h * 0.5, w, h * 0.5, p.sky2);
    let x = -u * 0.05;
    while (x < w) {
      const bw = u * (0.18 + r() * 0.16);
      const bh = h * (0.28 + r() * 0.3);
      s += rect(x, h * 0.78 - bh, bw, bh, r() > 0.5 ? p.wall : p.wall2);
      s += windowsGrid(x, h * 0.78 - bh, bw, bh * 0.9, 3, Math.max(2, Math.round(bh / (u * 0.1))), p.glass, p.light, r);
      x += bw + u * 0.01;
    }
    s += rect(0, h * 0.78, w, h * 0.22, p.dark) + rect(0, h * 0.74, w, h * 0.05, p.floor2);
    for (let i = 0; i < 6; i++) s += rect(w * (i / 6) + w * 0.03, h * 0.91, w * 0.08, h * 0.02, p.light);
    s += rect(w * 0.82, h * 0.3, u * 0.014, h * 0.5, p.dark) + circ(w * 0.82, h * 0.3, u * 0.04, p.light);
    return s;
  },
  crosswalk(w, h, p) {
    const u = Math.min(w, h);
    let s = rect(0, 0, w, h, p.sky) + poly([[0, h * 0.5], [w * 0.25, h * 0.32], [w * 0.5, h * 0.48], [w * 0.8, h * 0.3], [w, h * 0.44], [w, h * 0.58], [0, h * 0.58]], p.wall2);
    s += rect(0, h * 0.5, w, h * 0.12, p.floor) + rect(0, h * 0.6, w, h * 0.4, p.dark);
    for (let i = 0; i < 7; i++) s += poly([[w * (0.04 + i * 0.14), h * 0.66], [w * (0.12 + i * 0.14), h * 0.66], [w * (0.13 + i * 0.14), h * 0.99], [w * (0.02 + i * 0.14), h * 0.99]], p.light);
    s += rect(w * 0.88, h * 0.1, u * 0.02, h * 0.55, p.dark) + rect(w * 0.84, h * 0.06, u * 0.1, u * 0.24, p.dark);
    s += circ(w * 0.89, h * 0.06 + u * 0.05, u * 0.032, p.accent) + circ(w * 0.89, h * 0.06 + u * 0.12, u * 0.032, p.glass) + circ(w * 0.89, h * 0.06 + u * 0.19, u * 0.032, p.glass);
    s += poly([[w * 0.05, h * 0.5], [w * 0.2, h * 0.5], [w * 0.2, h * 0.28], [w * 0.125, h * 0.2], [w * 0.05, h * 0.28]], p.wall) + rect(w * 0.11, h * 0.36, w * 0.03, h * 0.14, p.dark);
    return s;
  },
  city(w, h, p) {
    const u = Math.min(w, h);
    const r = rng(23);
    let s = rect(0, 0, w, h, p.sky) + rect(0, h * 0.4, w, h * 0.6, p.sky2) + circ(w * 0.75, h * 0.2, u * 0.12, p.light);
    for (let layer = 0; layer < 2; layer++) {
      let x = -u * 0.04;
      while (x < w) {
        const bw = u * (0.12 + r() * 0.14);
        const bh = h * ((layer ? 0.3 : 0.45) + r() * (layer ? 0.3 : 0.28));
        const col = layer ? p.dark : p.wall2;
        s += rect(x, h - bh, bw, bh, col);
        if (layer) s += windowsGrid(x, h - bh + bh * 0.04, bw, bh * 0.9, 3, Math.max(3, Math.round(bh / (u * 0.07))), mix(p.dark, p.wall, 0.15), p.light, r, 0.35);
        x += bw + u * 0.005;
      }
    }
    return s;
  },
  space(w, h, p) {
    const u = Math.min(w, h);
    const r = rng(5);
    let s = rect(0, 0, w, h, p.dark);
    for (let i = 0; i < Math.round(w * h / 22); i++) s += circ(r() * w, r() * h, u * (0.003 + r() * 0.006), p.light, `opacity="${R(0.5 + r() * 0.5)}"`);
    s += circ(w * 0.7, h * 0.4, u * 0.27, p.accent) + ell(w * 0.7, h * 0.4, u * 0.46, u * 0.1, 'none', `stroke="${p.accent2}" stroke-width="${R(u * 0.03)}" transform="rotate(-18 ${R(w * 0.7)} ${R(h * 0.4)})"`);
    s += `<path d="M${R(w * 0.7 - u * 0.27)} ${R(h * 0.4)}a${R(u * 0.27)} ${R(u * 0.27)} 0 0 0 ${R(u * 0.54)} 0z" fill="${mix(p.accent, p.dark, 0.35)}"/>`;
    s += circ(w * 0.18, h * 0.72, u * 0.07, p.wall2);
    return s;
  },
  cockpit(w, h, p) {
    const u = Math.min(w, h);
    const r = rng(9);
    let s = rect(0, 0, w, h, p.dark) + rect(w * 0.08, h * 0.06, w * 0.84, h * 0.5, p.glass);
    for (let i = 0; i < 28; i++) s += circ(w * (0.1 + r() * 0.8), h * (0.08 + r() * 0.46), u * (0.003 + r() * 0.005), p.light);
    s += circ(w * 0.66, h * 0.3, u * 0.16, p.accent) + circ(w * 0.7, h * 0.27, u * 0.05, mix(p.accent, p.light, 0.5));
    s += poly([[0, h], [0, h * 0.7], [w * 0.2, h * 0.58], [w * 0.8, h * 0.58], [w, h * 0.7], [w, h]], p.wall2);
    s += rect(0, h * 0.8, w, h * 0.2, p.dark);
    for (let i = 0; i < 9; i++) s += rect(w * (0.08 + i * 0.1), h * 0.84, w * 0.05, h * 0.04, i % 3 === 0 ? p.accent : i % 3 === 1 ? p.accent2 : p.light);
    s += poly([[0, 0], [w * 0.08, 0], [w * 0.08, h * 0.6], [0, h * 0.72]], p.wall) + poly([[w, 0], [w * 0.92, 0], [w * 0.92, h * 0.6], [w, h * 0.72]], p.wall);
    return s;
  },
  classroom(w, h, p) {
    const u = Math.min(w, h);
    let s = rect(0, 0, w, h, p.wall) + rect(0, h * 0.72, w, h * 0.28, p.floor);
    s += rect(w * 0.1, h * 0.12, w * 0.55, h * 0.36, p.floor2) + rect(w * 0.115, h * 0.14, w * 0.52, h * 0.32, p.dark);
    s += line(w * 0.16, h * 0.22, w * 0.42, h * 0.22, p.light, u * 0.008) + line(w * 0.16, h * 0.29, w * 0.5, h * 0.29, p.light, u * 0.008) + line(w * 0.16, h * 0.36, w * 0.34, h * 0.36, p.light, u * 0.008) + circ(w * 0.54, h * 0.36, u * 0.03, p.accent, 'opacity="0.9"');
    s += circ(w * 0.8, h * 0.17, u * 0.07, p.light, `stroke="${p.dark}" stroke-width="${R(u * 0.012)}"`) + line(w * 0.8, h * 0.17, w * 0.8, h * 0.12, p.dark, u * 0.01) + line(w * 0.8, h * 0.17, w * 0.83, h * 0.19, p.dark, u * 0.01);
    s += rect(w * 0.74, h * 0.3, w * 0.2, h * 0.28, p.dark) + rect(w * 0.755, h * 0.32, w * 0.17, h * 0.24, p.glass);
    for (let i = 0; i < 3; i++) s += rect(w * (0.04 + i * 0.34), h * 0.72, w * 0.26, h * 0.04, p.accent) + rect(w * (0.07 + i * 0.34), h * 0.76, u * 0.02, h * 0.2, p.dark) + rect(w * (0.25 + i * 0.34), h * 0.76, u * 0.02, h * 0.2, p.dark);
    return s;
  },
  corridor(w, h, p) {
    const u = Math.min(w, h);
    const vx = w * 0.5;
    const vy = h * 0.46;
    const bw = w * 0.16;
    const bh = h * 0.18;
    let s = rect(0, 0, w, h, p.wall2);
    s += poly([[0, 0], [w, 0], [vx + bw, vy - bh], [vx - bw, vy - bh]], p.wall);
    s += poly([[0, h], [w, h], [vx + bw, vy + bh], [vx - bw, vy + bh]], p.floor);
    s += poly([[0, 0], [vx - bw, vy - bh], [vx - bw, vy + bh], [0, h]], p.wall2);
    s += poly([[w, 0], [vx + bw, vy - bh], [vx + bw, vy + bh], [w, h]], p.wall2);
    s += rect(vx - bw, vy - bh, bw * 2, bh * 2, p.glass);
    for (let i = 0; i < 4; i++) {
      const t0 = i / 4 + 0.02;
      const t1 = (i + 1) / 4 - 0.04;
      const x0 = t0 * (vx - bw);
      const x1 = t1 * (vx - bw);
      const top = (x) => (x / (vx - bw)) * (vy - bh) + 0;
      const bot = (x) => h - (x / (vx - bw)) * (h - (vy + bh));
      s += poly([[x0, top(x0) + (bot(x0) - top(x0)) * 0.12], [x1, top(x1) + (bot(x1) - top(x1)) * 0.12], [x1, bot(x1) - (bot(x1) - top(x1)) * 0.08], [x0, bot(x0) - (bot(x0) - top(x0)) * 0.08]], p.accent, `stroke="${p.dark}" stroke-width="${R(u * 0.006)}"`);
      const rx0 = w - x0;
      const rx1 = w - x1;
      s += poly([[rx0, top(x0) + (bot(x0) - top(x0)) * 0.12], [rx1, top(x1) + (bot(x1) - top(x1)) * 0.12], [rx1, bot(x1) - (bot(x1) - top(x1)) * 0.08], [rx0, bot(x0) - (bot(x0) - top(x0)) * 0.08]], p.accent2, `stroke="${p.dark}" stroke-width="${R(u * 0.006)}"`);
    }
    s += rect(vx - bw * 0.5, vy - bh * 0.4, bw, bh * 1.2, p.light, 'opacity="0.55"');
    return s;
  },
  room(w, h, p) {
    const u = Math.min(w, h);
    let s = rect(0, 0, w, h, p.wall) + rect(0, h * 0.72, w, h * 0.28, p.floor);
    s += rect(w * 0.12, h * 0.1, w * 0.3, h * 0.4, p.dark) + rect(w * 0.13, h * 0.12, w * 0.28, h * 0.36, p.glass) + rect(w * 0.268, h * 0.12, u * 0.01, h * 0.36, p.dark);
    s += poly([[w * 0.08, h * 0.08], [w * 0.14, h * 0.08], [w * 0.16, h * 0.6], [w * 0.07, h * 0.6]], p.accent) + poly([[w * 0.46, h * 0.08], [w * 0.4, h * 0.08], [w * 0.38, h * 0.6], [w * 0.47, h * 0.6]], p.accent);
    s += rect(w * 0.58, h * 0.14, w * 0.14, h * 0.2, p.wall2, `stroke="${p.dark}" stroke-width="${R(u * 0.012)}"`) + circ(w * 0.65, h * 0.24, u * 0.04, p.accent2);
    s += rect(w * 0.8, h * 0.5, w * 0.012, h * 0.3, p.dark) + poly([[w * 0.76, h * 0.34], [w * 0.84, h * 0.34], [w * 0.87, h * 0.5], [w * 0.73, h * 0.5]], p.light);
    s += ell(w * 0.5, h * 0.88, w * 0.32, h * 0.07, p.accent2) + ell(w * 0.5, h * 0.88, w * 0.2, h * 0.04, p.accent);
    return s;
  },
  forest(w, h, p) {
    const u = Math.min(w, h);
    const r = rng(3);
    let s = rect(0, 0, w, h, p.sky) + circ(w * 0.78, h * 0.2, u * 0.12, p.light);
    const layer = (base, th, col) => {
      let t = '';
      for (let x = -u * 0.05; x < w + u * 0.1; x += u * (0.12 + r() * 0.08)) {
        const tw = u * (0.14 + r() * 0.1);
        const tt = th * (0.7 + r() * 0.6);
        t += poly([[x, base], [x + tw / 2, base - tt], [x + tw, base]], col) + poly([[x + tw * 0.1, base - tt * 0.38], [x + tw / 2, base - tt * 1.02], [x + tw * 0.9, base - tt * 0.38]], col);
      }
      return t + rect(0, base - 1, w, h - base + 1, col);
    };
    s += layer(h * 0.62, h * 0.4, p.wall2) + layer(h * 0.74, h * 0.46, p.wall) + rect(0, h * 0.8, w, h * 0.2, p.floor);
    s += poly([[w * 0.42, h * 0.8], [w * 0.58, h * 0.8], [w * 0.78, h], [w * 0.22, h]], p.floor2);
    for (let i = 0; i < 3; i++) s += poly([[w * (0.12 + i * 0.2), 0], [w * (0.16 + i * 0.2), 0], [w * (0.3 + i * 0.2), h * 0.8], [w * (0.18 + i * 0.2), h * 0.8]], p.light, 'opacity="0.13"');
    for (const [tx, tw] of [[0.03, 0.045], [0.92, 0.055]]) {
      s += rect(w * tx, 0, w * tw, h, p.dark) + rect(w * tx, 0, w * tw * 0.3, h, p.wall, 'opacity="0.35"');
    }
    for (let i = 0; i < 16; i++) {
      const x = r() * w;
      const y = h * (0.82 + r() * 0.16);
      s += ell(x, y, u * (0.012 + r() * 0.012), u * 0.006, p.accent, 'opacity="0.8"') + line(x, y, x, y + u * 0.012, p.dark, u * 0.004);
    }
    return s;
  },
  sea(w, h, p) {
    const u = Math.min(w, h);
    let s = rect(0, 0, w, h * 0.55, p.sky) + circ(w * 0.3, h * 0.42, u * 0.14, p.light) + rect(0, h * 0.55, w, h * 0.45, p.sky2);
    for (let j = 0; j < 6; j++) {
      const y = h * (0.6 + j * 0.07);
      let d = `M0 ${R(y)}`;
      for (let x = 0; x < w; x += u * 0.16) d += `q${R(u * 0.04)} ${R(-u * 0.04)} ${R(u * 0.08)} 0t${R(u * 0.08)} 0`;
      s += `<path d="${d}" fill="none" stroke="${p.light}" stroke-width="${R(u * 0.008)}" opacity="${R(0.35 + j * 0.1)}"/>`;
    }
    s += `<path d="M0 ${R(h * 0.55)}Q${R(w * 0.12)} ${R(h * 0.47)} ${R(w * 0.3)} ${R(h * 0.55)}z" fill="${p.wall2}"/>` + `<path d="M${R(w * 0.86)} ${R(h * 0.55)}Q${R(w * 0.95)} ${R(h * 0.49)} ${R(w)} ${R(h * 0.5)}L${R(w)} ${R(h * 0.55)}z" fill="${p.wall2}"/>`;
    s += rect(w * 0.18, h * 0.55, w * 0.24, u * 0.012, p.light, 'opacity="0.6"') + rect(w * 0.22, h * 0.575, w * 0.16, u * 0.01, p.light, 'opacity="0.5"') + rect(w * 0.2, h * 0.6, w * 0.12, u * 0.008, p.light, 'opacity="0.4"');
    for (const [gx, gy] of [[0.15, 0.2], [0.24, 0.13], [0.4, 0.26]]) {
      s += `<path d="M${R(w * gx - u * 0.03)} ${R(h * gy)}Q${R(w * gx - u * 0.015)} ${R(h * gy - u * 0.025)} ${R(w * gx)} ${R(h * gy)}Q${R(w * gx + u * 0.015)} ${R(h * gy - u * 0.025)} ${R(w * gx + u * 0.03)} ${R(h * gy)}" fill="none" stroke="${p.dark}" stroke-width="${R(u * 0.008)}" stroke-linecap="round"/>`;
    }
    s += rect(0, h * 0.92, w, h * 0.08, p.sky, 'opacity="0.55"') + `<path d="M0 ${R(h * 0.94)}Q${R(w * 0.25)} ${R(h * 0.9)} ${R(w * 0.5)} ${R(h * 0.94)}T${R(w)} ${R(h * 0.94)}L${R(w)} ${R(h)}L0 ${R(h)}z" fill="${p.sky}" opacity="0.8"/>`;
    s += poly([[w * 0.62, h * 0.57], [w * 0.62, h * 0.32], [w * 0.8, h * 0.57]], p.light) + poly([[w * 0.6, h * 0.57], [w * 0.6, h * 0.4], [w * 0.52, h * 0.57]], p.accent) + poly([[w * 0.5, h * 0.575], [w * 0.84, h * 0.575], [w * 0.78, h * 0.63], [w * 0.56, h * 0.63]], p.dark);
    return s;
  },
};

/** The scene as SVG, in the palette. `time: 'night'` darkens it. */
export function drawScene(name, w, h, pal, { time } = {}) {
  const build = BUILDERS[name] || BUILDERS.plain;
  const p = time === 'night' && name !== 'space' && name !== 'cockpit' ? nightPal(pal) : pal;
  return build(w, h, p);
}

// Characters ---------------------------------------------------------------

export const FIGURES = {
  person: 'A head-and-shoulders silhouette.',
  kid: 'A smaller person with a big head and a hair tuft.',
  cat: 'A cat with ears and whiskers.',
  robot: 'A square robot with an antenna.',
  alien: 'An egg-headed alien with big eyes.',
  chef: 'A person in a tall chef hat.',
};
export const FIGURE_KINDS = Object.keys(FIGURES);

/**
 * Draw one character, cropped by the panel's bottom edge.
 * Returns the SVG and where the head is, so a balloon tail can point at it.
 */
export function drawFigure(kind, x, base, fh, color, pal, style = {}) {
  const sw = style.stroke || 0;
  const strokeAttr = sw ? `stroke="${style.strokeColor || pal.ink}" stroke-width="${R(sw)}" stroke-linejoin="round"` : '';
  const eyes = style.eyes !== false;
  const eyeCol = style.eyeColor || pal.ink;
  const hair = style.hair || pal.hair || pal.dark;
  let r = fh * 0.2;
  let bodyH = fh * 0.55;
  let bodyW = fh * 0.66;
  let s = '';
  let hy;
  const lean = style.lean || 0;
  const bx = x;
  const bodyPath = (bw, bh, y0) => `<path d="M${R(bx - bw / 2)} ${R(y0 + 1)}L${R(bx - bw / 2)} ${R(y0 - bh * 0.55)}Q${R(bx - bw / 2)} ${R(y0 - bh)} ${R(bx)} ${R(y0 - bh)}Q${R(bx + bw / 2)} ${R(y0 - bh)} ${R(bx + bw / 2)} ${R(y0 - bh * 0.55)}L${R(bx + bw / 2)} ${R(y0 + 1)}z" fill="${color}" ${strokeAttr}/>`;
  if (kind === 'robot') {
    bodyW = fh * 0.62;
    bodyH = fh * 0.42;
    const hw = fh * 0.46;
    const hh = fh * 0.34;
    hy = base - bodyH - hh * 0.5 - fh * 0.03;
    s += rect(bx - bodyW / 2, base - bodyH, bodyW, bodyH + 1, color, `rx="${R(fh * 0.04)}" ${strokeAttr}`);
    s += rect(bx - bodyW * 0.22, base - bodyH * 0.8, bodyW * 0.44, bodyH * 0.38, pal.accent, `rx="${R(fh * 0.02)}" ${strokeAttr}`);
    s += line(bx, hy - hh / 2, bx, hy - hh / 2 - fh * 0.09, pal.ink, Math.max(sw, fh * 0.015));
    s += circ(bx, hy - hh / 2 - fh * 0.1, fh * 0.035, pal.accent2, strokeAttr);
    s += rect(bx - hw / 2, hy - hh / 2, hw, hh, color, `rx="${R(fh * 0.06)}" ${strokeAttr}`);
    if (eyes) s += rect(bx - hw * 0.34, hy - hh * 0.16, hw * 0.2, hh * 0.3, pal.light) + rect(bx + hw * 0.14, hy - hh * 0.16, hw * 0.2, hh * 0.3, pal.light) + rect(bx - hw * 0.22, hy + hh * 0.26, hw * 0.44, hh * 0.06, pal.ink);
    return { svg: s, headX: bx, headTop: hy - hh / 2, mouthY: hy + hh * 0.2, headR: hh * 0.5 };
  }
  if (kind === 'cat') {
    bodyW = fh * 0.56;
    bodyH = fh * 0.44;
    r = fh * 0.22;
    hy = base - bodyH - r * 0.7;
    s += `<path d="M${R(bx - bodyW / 2)} ${R(base + 1)}Q${R(bx - bodyW / 2)} ${R(base - bodyH)} ${R(bx)} ${R(base - bodyH)}Q${R(bx + bodyW / 2)} ${R(base - bodyH)} ${R(bx + bodyW / 2)} ${R(base + 1)}z" fill="${color}" ${strokeAttr}/>`;
    s += `<path d="M${R(bx + bodyW * 0.42)} ${R(base)}q${R(fh * 0.3)} ${R(-fh * 0.05)} ${R(fh * 0.22)} ${R(-fh * 0.34)}" fill="none" stroke="${color}" stroke-width="${R(fh * 0.07)}" stroke-linecap="round"/>`;
    s += poly([[bx - r * 1.2, hy - r * 0.2], [bx - r * 0.95, hy - r * 1.55], [bx - r * 0.2, hy - r * 0.85]], color, strokeAttr);
    s += poly([[bx + r * 1.2, hy - r * 0.2], [bx + r * 0.95, hy - r * 1.55], [bx + r * 0.2, hy - r * 0.85]], color, strokeAttr);
    s += ell(bx, hy, r * 1.3, r * 1.05, color, strokeAttr);
    if (eyes) {
      s += ell(bx - r * 0.5, hy - r * 0.08, r * 0.17, r * 0.26, pal.accent2) + ell(bx + r * 0.5, hy - r * 0.08, r * 0.17, r * 0.26, pal.accent2);
      s += ell(bx - r * 0.5, hy - r * 0.08, r * 0.06, r * 0.22, eyeCol) + ell(bx + r * 0.5, hy - r * 0.08, r * 0.06, r * 0.22, eyeCol);
      s += poly([[bx - r * 0.12, hy + r * 0.2], [bx + r * 0.12, hy + r * 0.2], [bx, hy + r * 0.34]], pal.accent) + line(bx - r * 0.35, hy + r * 0.42, bx - r * 1.5, hy + r * 0.3, pal.light, Math.max(r * 0.04, 0.12)) + line(bx + r * 0.35, hy + r * 0.42, bx + r * 1.5, hy + r * 0.3, pal.light, Math.max(r * 0.04, 0.12)) + line(bx - r * 0.35, hy + r * 0.55, bx - r * 1.45, hy + r * 0.62, pal.light, Math.max(r * 0.04, 0.12)) + line(bx + r * 0.35, hy + r * 0.55, bx + r * 1.45, hy + r * 0.62, pal.light, Math.max(r * 0.04, 0.12));
    }
    return { svg: s, headX: bx, headTop: hy - r * 1.55, mouthY: hy + r * 0.4, headR: r * 1.3 };
  }
  if (kind === 'alien') {
    bodyW = fh * 0.5;
    bodyH = fh * 0.4;
    r = fh * 0.2;
    hy = base - bodyH - r * 1.5;
    s += bodyPath(bodyW, bodyH, base);
    s += rect(bx - r * 0.25, hy + r, r * 0.5, r * 0.9, color, strokeAttr);
    s += ell(bx, hy, r * 1.05, r * 1.45, color, strokeAttr);
    if (eyes) s += ell(bx - r * 0.5, hy + r * 0.1, r * 0.34, r * 0.5, eyeCol, `transform="rotate(18 ${R(bx - r * 0.5)} ${R(hy + r * 0.1)})"`) + ell(bx + r * 0.5, hy + r * 0.1, r * 0.34, r * 0.5, eyeCol, `transform="rotate(-18 ${R(bx + r * 0.5)} ${R(hy + r * 0.1)})"`) + circ(bx - r * 0.4, hy - r * 0.05, r * 0.07, pal.light) + circ(bx + r * 0.6, hy - r * 0.05, r * 0.07, pal.light);
    return { svg: s, headX: bx, headTop: hy - r * 1.45, mouthY: hy + r * 0.75, headR: r * 1.2 };
  }
  // person, kid, chef
  if (kind === 'kid') {
    r = fh * 0.25;
    bodyH = fh * 0.4;
    bodyW = fh * 0.56;
  }
  hy = base - bodyH - r * 0.85;
  s += bodyPath(bodyW, bodyH, base);
  s += rect(bx - r * 0.34, hy + r * 0.6, r * 0.68, r * 0.7, color, strokeAttr);
  s += circ(bx + lean, hy, r, color, strokeAttr);
  s += `<path d="M${R(bx - r + lean)} ${R(hy)}A${R(r)} ${R(r)} 0 0 1 ${R(bx + r + lean)} ${R(hy)}Q${R(bx + r * 0.1 + lean)} ${R(hy - r * 0.65)} ${R(bx - r + lean)} ${R(hy)}z" fill="${hair}"/>`;
  if (kind === 'kid') s += circ(bx + lean, hy - r * 1.05, r * 0.22, hair);
  let top = hy - r;
  if (kind === 'chef') {
    s += rect(bx - r * 0.85, hy - r * 1.75, r * 1.7, r * 1.0, pal.light, strokeAttr) + circ(bx - r * 0.6, hy - r * 1.8, r * 0.62, pal.light, strokeAttr) + circ(bx + r * 0.6, hy - r * 1.8, r * 0.62, pal.light, strokeAttr) + circ(bx, hy - r * 2.1, r * 0.7, pal.light, strokeAttr);
    s += rect(bx - r * 0.85, hy - r * 0.95, r * 1.7, r * 0.22, pal.light);
    top = hy - r * 2.8;
  }
  if (eyes) s += circ(bx - r * 0.36 + lean, hy + r * 0.12, r * 0.09, eyeCol) + circ(bx + r * 0.36 + lean, hy + r * 0.12, r * 0.09, eyeCol) + `<path d="M${R(bx - r * 0.25 + lean)} ${R(hy + r * 0.5)}q${R(r * 0.25)} ${R(r * 0.18)} ${R(r * 0.5)} 0" fill="none" stroke="${eyeCol}" stroke-width="${R(Math.max(r * 0.06, 0.15))}" stroke-linecap="round"/>`;
  return { svg: s, headX: bx + lean, headTop: top, mouthY: hy + r * 0.5, headR: r };
}

// Tone overlays -------------------------------------------------------------

/**
 * Print-style texture over the art, as SVG with ids made from `uid`.
 * halftone: coloured dots, like four-colour print. screen: fine manga screentone.
 * ink: noir shadows and light shafts. soft: gentle shapes. burst: a sunburst.
 */
export function drawTone(kind, w, h, pal, uid, { focus = false } = {}) {
  const u = Math.min(w, h);
  const id = (n) => `${uid}-${n}`;
  if (kind === 'halftone') {
    const step = 1.5;
    return `<defs>
<pattern id="${id('d1')}" width="${step}" height="${step}" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><circle cx="${step / 2}" cy="${step / 2}" r="${step * 0.33}" fill="${pal.ink}"/></pattern>
<pattern id="${id('d2')}" width="${step}" height="${step}" patternUnits="userSpaceOnUse" patternTransform="rotate(15)"><circle cx="${step / 2}" cy="${step / 2}" r="${step * 0.3}" fill="${pal.accent}"/></pattern>
<linearGradient id="${id('g1')}" x1="0" y1="1" x2="0.55" y2="0"><stop offset="0" stop-color="#fff"/><stop offset="0.7" stop-color="#000"/></linearGradient>
<linearGradient id="${id('g2')}" x1="1" y1="0" x2="0.3" y2="1"><stop offset="0" stop-color="#fff"/><stop offset="0.65" stop-color="#000"/></linearGradient>
<mask id="${id('m1')}"><rect width="${R(w)}" height="${R(h)}" fill="url(#${id('g1')})"/></mask>
<mask id="${id('m2')}"><rect width="${R(w)}" height="${R(h)}" fill="url(#${id('g2')})"/></mask>
</defs>
<rect width="${R(w)}" height="${R(h)}" fill="url(#${id('d2')})" mask="url(#${id('m2')})" opacity="0.55"/>
<rect width="${R(w)}" height="${R(h)}" fill="url(#${id('d1')})" mask="url(#${id('m1')})" opacity="0.4"/>`;
  }
  if (kind === 'screen') {
    let s = `<defs>
<pattern id="${id('d1')}" width="1.1" height="1.1" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><circle cx="0.55" cy="0.55" r="0.3" fill="${pal.ink}"/></pattern>
<pattern id="${id('d2')}" width="0.8" height="0.8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><circle cx="0.4" cy="0.4" r="0.32" fill="${pal.ink}"/></pattern>
<linearGradient id="${id('g1')}" x1="0" y1="0" x2="0" y2="1"><stop offset="0.25" stop-color="#000"/><stop offset="1" stop-color="#fff"/></linearGradient>
<linearGradient id="${id('g2')}" x1="1" y1="0" x2="0" y2="0.6"><stop offset="0" stop-color="#fff"/><stop offset="0.7" stop-color="#000"/></linearGradient>
<mask id="${id('m1')}"><rect width="${R(w)}" height="${R(h)}" fill="url(#${id('g1')})"/></mask>
<mask id="${id('m2')}"><rect width="${R(w)}" height="${R(h)}" fill="url(#${id('g2')})"/></mask>
</defs>
<rect width="${R(w)}" height="${R(h)}" fill="url(#${id('d1')})" mask="url(#${id('m1')})" opacity="0.5"/>
<rect width="${R(w)}" height="${R(h)}" fill="url(#${id('d2')})" mask="url(#${id('m2')})" opacity="0.32"/>`;
    if (focus) {
      const r = rng(41);
      const cx = w * 0.5;
      const cy = h * 0.42;
      for (let i = 0; i < 70; i++) {
        const a = (i / 70) * Math.PI * 2 + r() * 0.04;
        const d = Math.hypot(w, h) * 0.75;
        const inner = u * (0.26 + r() * 0.2);
        const wd = 0.012 + r() * 0.02;
        s += poly([[cx + Math.cos(a) * inner, cy + Math.sin(a) * inner], [cx + Math.cos(a - wd) * d, cy + Math.sin(a - wd) * d], [cx + Math.cos(a + wd) * d, cy + Math.sin(a + wd) * d]], pal.ink, 'opacity="0.8"');
      }
    }
    return s;
  }
  if (kind === 'ink') {
    return `<defs>
<radialGradient id="${id('v')}" cx="0.5" cy="0.45" r="0.75"><stop offset="0.45" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="0.78"/></radialGradient>
</defs>
${poly([[w * 0.1, 0], [w * 0.3, 0], [w * 0.75, h], [w * 0.4, h]], '#fff', 'opacity="0.1"')}
${poly([[w * 0.42, 0], [w * 0.5, 0], [w * 0.95, h], [w * 0.82, h]], '#fff', 'opacity="0.07"')}
<rect width="${R(w)}" height="${R(h)}" fill="url(#${id('v')})"/>
${rect(0, h * 0.86, w, h * 0.14, '#000', 'opacity="0.35"')}`;
  }
  if (kind === 'soft') {
    return `${circ(w * 0.1, h * 0.14, u * 0.34, '#ffffff', 'opacity="0.16"')}${circ(w * 0.95, h * 0.9, u * 0.42, '#ffffff', 'opacity="0.14"')}${circ(w * 0.82, h * 0.1, u * 0.12, pal.light, 'opacity="0.35"')}`;
  }
  if (kind === 'burst') {
    const cx = w * 0.5;
    const cy = h * 0.55;
    const d = Math.hypot(w, h);
    let s = '';
    const n = 16;
    for (let i = 0; i < n; i += 2) {
      const a0 = (i / n) * Math.PI * 2;
      const a1 = ((i + 1) / n) * Math.PI * 2;
      s += poly([[cx, cy], [cx + Math.cos(a0) * d, cy + Math.sin(a0) * d], [cx + Math.cos(a1) * d, cy + Math.sin(a1) * d]], '#ffffff', 'opacity="0.2"');
    }
    return s;
  }
  return '';
}
