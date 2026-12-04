// Render a comic document to one self-contained HTML file.
// Every page is an absolutely positioned sheet in millimetres. Panels, art and
// lettering are placed by the engine, so print output matches the screen.
// A small inline script checks that lettering fits and sets data-fit on <html>.

import { esc, langDir, inline, plain, widthEm, wrap } from './text.mjs';
import { PAPERS, DEFAULT_PAPER } from './papers.mjs';
import { THEMES, THEME_IDS, DEFAULT_THEME } from '../themes/index.mjs';
import { pageRects, stripRects, loadOf } from './layout.mjs';
import { letterPanel } from './lettering.mjs';
import { drawScene, drawTone, SCENE_IDS } from './scenes.mjs';
import { drawFigure } from './scenes.mjs';

const R = (n) => Math.round(n * 100) / 100;

const BASE_CSS = `
*{box-sizing:border-box;margin:0;padding:0}
html{-webkit-print-color-adjust:exact;print-color-adjust:exact;-webkit-text-size-adjust:100%}
body{background:#d8d4cb;min-height:100vh;padding:32px 12px;display:flex;flex-direction:column;align-items:center;gap:28px}
body.gallery{flex-direction:row;flex-wrap:wrap;justify-content:center;align-items:flex-start;gap:36px}
.sheet{flex:none}
.page{position:relative;flex:none;width:var(--w);height:var(--h);overflow:hidden;box-shadow:0 1px 2px rgba(0,0,0,.1),0 16px 40px rgba(0,0,0,.2)}
.panel{position:absolute;overflow:hidden}
.panel .art,.panel .lay{position:absolute;left:0;top:0;width:100%;height:100%;display:block}
.panel .art-img{position:absolute;left:0;top:0;width:100%;height:100%;object-fit:cover;display:block}
.bt,.cap,.sfx{position:absolute;box-sizing:border-box;text-align:center;overflow-wrap:anywhere}
.bt{display:flex;align-items:center;justify-content:center;font-size:calc(var(--fs) * var(--ts,1))}
.bt>span{display:block;max-width:100%}
.cap{display:flex;align-items:center;justify-content:flex-start;text-align:start;font-size:calc(var(--fs) * var(--ts,1))}
.cap>span{display:block;max-width:100%}
.sfx{display:flex;align-items:center;justify-content:center;white-space:nowrap;font-size:calc(var(--fs) * var(--ts,1));line-height:1}
.sfx>span{display:block}
.folio{position:absolute;line-height:1}
.cv-block{position:absolute}
.cv-title{overflow-wrap:anywhere}
.strip-head{position:absolute}
.preview{display:flex;flex-direction:column;align-items:center;gap:12px}
.preview figcaption{font:500 14px/1.3 system-ui,-apple-system,"Segoe UI",sans-serif;color:#26282c;text-align:center}
.preview figcaption span{color:#5f6368;font-weight:400}
@media print{
  html,body{width:var(--page-w)}
  body{background:none;padding:0;display:block;min-height:0}
  .sheet{break-after:page;page-break-after:always}
  .sheet:last-child{break-after:auto;page-break-after:auto}
  .page{box-shadow:none;zoom:1 !important}
}`;

// Shrink lettering on a page until every balloon, caption and sound effect fits
// its box. On screen, scale a page down to the window.
const FIT_SCRIPT = `(function(){function over(p){var o=0;p.querySelectorAll('.bt,.cap,.sfx').forEach(function(b){var t=b.firstElementChild;if(!t)return;var a=t.getBoundingClientRect(),c=b.getBoundingClientRect();if(a.height>c.height+1||a.width>c.width+1)o++;});return o;}
function fit(){var bad=0;document.querySelectorAll('.page').forEach(function(p){var s=1;p.style.setProperty('--ts','1');while(over(p)&&s>0.5){s=Math.round((s-0.04)*100)/100;p.style.setProperty('--ts',String(s));}p.setAttribute('data-scale',String(s));if(over(p))bad++;});document.documentElement.setAttribute('data-fit',bad?'overflow':'ok');}
function zoom(){var print=matchMedia('print').matches;document.querySelectorAll('.sheet').forEach(function(sh){var p=sh.firstElementChild;p.style.zoom='1';if(print)return;var z=Math.min(1,(document.documentElement.clientWidth-24)/p.offsetWidth);if(z<1)p.style.zoom=String(z);});}
function all(){zoom();fit();}
all();if(document.fonts&&document.fonts.ready)document.fonts.ready.then(all);addEventListener('load',all);addEventListener('resize',zoom);addEventListener('beforeprint',function(){document.querySelectorAll('.page').forEach(function(p){p.style.zoom='1';});fit();});})();`;

function pickTheme(id) {
  const theme = THEMES[id];
  if (!theme) throw new Error(`unknown theme "${id}"; use one of: ${THEME_IDS.join(', ')}`);
  return theme;
}

function pickPaper(id) {
  const paper = PAPERS[id];
  if (!paper) throw new Error(`unknown paper "${id}"; use one of: ${Object.keys(PAPERS).join(', ')}`);
  return paper;
}

function fontLink(themes) {
  const families = [...new Set(themes.flatMap((t) => t.fonts || []))];
  if (!families.length) return '';
  return `<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?${families.map((f) => `family=${f}`).join('&amp;')}&amp;display=swap">`;
}

const GUESS = [
  [/crosswalk|zebra|traffic|pedestrian/i, 'crosswalk'],
  [/cockpit|bridge|helm/i, 'cockpit'],
  [/space|star|planet|orbit|galaxy|moon/i, 'space'],
  [/office|desk|meeting|stapler|cubicle/i, 'office'],
  [/kitchen|cook|stove|oven|dumpling|bake/i, 'kitchen'],
  [/class|school|chalk|lesson/i, 'classroom'],
  [/hall|corridor|locker|passage/i, 'corridor'],
  [/forest|tree|woods|park/i, 'forest'],
  [/sea|ocean|beach|boat|harbou?r/i, 'sea'],
  [/skyline|rooftop|tower|downtown/i, 'city'],
  [/street|road|car |bus|pavement|sidewalk/i, 'street'],
  [/room|home|bedroom|sofa|house/i, 'room'],
  [/sky|cloud|fly|bird/i, 'sky'],
];

/** Pick a scene when the script names none: look for hints in the art note. */
export function guessScene(text, index, theme) {
  for (const [re, id] of GUESS) if (re.test(text || '')) return id;
  return theme.defaultScenes[index % theme.defaultScenes.length];
}

const lum = (hex) => {
  const n = parseInt(String(hex).slice(1), 16);
  return (0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
};

/** Everything that decides how the pages look, before any HTML. */
export function buildModel(doc, { theme, paper, read, only } = {}) {
  const t = pickTheme(theme || doc.theme || DEFAULT_THEME);
  const p = pickPaper(paper || doc.paper || DEFAULT_PAPER);
  const rtl = (read || doc.read || 'ltr') === 'rtl';
  const strip = doc.mode === 'strip';
  const k = p.w / 210;
  const W = strip ? p.h : p.w;
  const H = strip ? p.w : p.h;
  const margin = t.margin * k;
  const warnings = [];
  const cast = { ...(doc.cast || {}) };
  const speakers = [];
  const note = (name) => {
    if (!speakers.includes(name)) speakers.push(name);
  };
  for (const name of Object.keys(cast)) note(name);
  for (const pg of doc.pages) for (const pn of pg.panels) for (const it of pn.items || []) if (it.speaker && !it.off) note(it.speaker);
  const speakerIndex = (name) => speakers.indexOf(name);
  const ctx = { theme: t, k, rtl, cast, speakerIndex, inline };

  const model = { theme: t, paper: p, W, H, k, rtl, strip, warnings, pages: [] };
  const folioBottom = margin + 5 * k;
  let panelNo = 0;

  const makePanel = (panel, rect, label, pageIdx, ordinal, bleed = false) => {
    const art = !panel.imageData;
    const scene = panel.scene || guessScene(panel.art, panelNo++, t);
    const lettering = letterPanel(panel, { w: rect.w, h: rect.h }, { ...ctx, figures: art });
    if (lettering.crowded) warnings.push(`${label}: the lettering is crowded; split the panel or give it more room (wide, tall, big)`);
    return { panel, rect, label, scene, lettering, bleed, id: `p${pageIdx}-${ordinal}` };
  };

  // Cover.
  if (doc.cover) {
    const content = { x: margin, y: margin, w: W - 2 * margin, h: H - 2 * margin };
    const names = Object.keys(cast).length ? Object.keys(cast) : speakers;
    const castPanel = { items: [], scene: doc.coverScene, art: doc.title, castOnly: names.slice(0, 3) };
    model.pages.push({ kind: 'cover', rect: content, panel: castPanel, id: 'cover', label: 'Cover' });
  }

  doc.pages.forEach((page, pi) => {
    if (strip) {
      const n = page.panels.length;
      const gutter = t.gutter * k;
      const content = { x: margin, y: 0, w: W - 2 * margin, h: 0 };
      const height = Math.min((content.w - gutter * (n - 1)) / n * 1.08, H * 0.42);
      model.stripH = height;
      model.pages.push({ kind: 'strip', page, pageIdx: pi, n, content, height, gutter });
    } else {
      const gutter = t.gutter * k;
      const content = { x: margin, y: margin, w: W - 2 * margin, h: H - margin - folioBottom };
      const { rects, holes } = pageRects(page.panels, content, { gutter, rtl, splits: t.splits });
      if (holes) warnings.push(`page ${pi + 1}: the panel sizes leave a gap; change a size tag`);
      const panels = page.panels.map((panel, i) => makePanel(panel, rects[i], `page ${pi + 1}, panel ${i + 1}`, pi + 1, i + 1));
      model.pages.push({ kind: 'page', page, pageIdx: pi, panels });
    }
  });

  if (strip) {
    // Group strips onto landscape sheets: as many as fit under the title.
    const gutter = t.gutter * k;
    const heads = 22 * k;
    const sheets = [];
    let cur = null;
    const items = model.pages.filter((x) => x.kind === 'strip');
    const rest = model.pages.filter((x) => x.kind !== 'strip');
    for (const it of items) {
      const top = sheets.length === 0 ? margin + heads : margin;
      const gap = 7 * k;
      if (!cur || cur.used + it.height > H - folioBottom - cur.top) {
        cur = { kind: 'strips', strips: [], used: 0, top, first: sheets.length === 0 };
        sheets.push(cur);
      }
      cur.strips.push(it);
      cur.used += it.height + gap;
    }
    model.pages = [...rest, ...sheets];
    for (const sheet of sheets) {
      const avail = H - folioBottom - sheet.top;
      const total = sheet.strips.reduce((s, x) => s + x.height, 0);
      const gap = Math.min(10 * k, (avail - total) / (sheet.strips.length + 1));
      let y = sheet.top + Math.max(0, (avail - total - gap * (sheet.strips.length - 1)) / 2);
      sheet.panels = [];
      for (const st of sheet.strips) {
        const rects = stripRects(st.n, { x: margin, y, w: W - 2 * margin }, { gutter: st.gutter, rtl, height: st.height });
        st.page.panels.forEach((panel, i) => sheet.panels.push(makePanel(panel, rects[i], `strip ${st.pageIdx + 1}, panel ${i + 1}`, st.pageIdx + 1, i + 1)));
        y += st.height + gap;
      }
    }
  }
  model.pages.forEach((pg, i) => {
    pg.number = i + 1;
  });
  if (only !== undefined) model.pages = model.pages.slice(only, only + 1);
  return model;
}

/** The SVG art for a panel: scene, tone, then characters. */
function artSvg(pn, t, k) {
  const { rect, panel, scene, lettering, id } = pn;
  const w = R(rect.w);
  const h = R(rect.h);
  const focus = (panel.items || []).some((it) => it.type === 'shout' || it.type === 'sfx');
  const label = esc(panel.art || `${scene} scene`);
  let inner = '';
  if (panel.imageData) {
    return `<img class="art-img" src="${panel.imageData}" alt="${label}">`;
  }
  inner += drawScene(scene, rect.w, rect.h, t.pal, { time: panel.time });
  inner += drawTone(t.tone, rect.w, rect.h, t.pal, id, { focus });
  inner += lettering.figureSvg;
  return `<svg class="art" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" role="img" aria-label="${label}">${inner}</svg>`;
}

function panelHtml(pn, t, k) {
  const r = pn.rect;
  const w = R(r.w);
  const h = R(r.h);
  return `<div class="panel${pn.bleed ? ' bleed' : ''}" data-panel="${esc(pn.id)}" style="left:${R(r.x)}mm;top:${R(r.y)}mm;width:${w}mm;height:${h}mm">${artSvg(pn, t, k)}<svg class="lay" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true">${pn.lettering.svg}</svg>${pn.lettering.html}</div>`;
}

/** Pick the largest title size that wraps to few enough lines. */
function titleSize(text, widthMm, sizes, maxLines, t) {
  for (const s of sizes) {
    const { lines } = wrap(text, widthMm / s, t.titleW, true);
    if (lines.length <= maxLines) return { size: s, lines: lines.length };
  }
  const s = sizes[sizes.length - 1];
  return { size: s, lines: wrap(text, widthMm / s, t.titleW, true).lines.length };
}

function coverHtml(pg, doc, model) {
  const { theme: t, k } = model;
  const r = pg.rect;
  const names = pg.panel.castOnly || [];
  const w = R(r.w);
  const h = R(r.h);
  const scene = doc.coverScene || guessScene(doc.title, 0, t);
  let inner = drawScene(scene, r.w, r.h, t.pal, {}) + drawTone(t.tone, r.w, r.h, t.pal, 'cover', {});
  const kinds = names.length ? names : ['hero'];
  const n = kinds.length;
  const base = r.h * (n === 1 ? 0.46 : n === 2 ? 0.4 : 0.32);
  kinds.forEach((name, i) => {
    const kind = (doc.cast || {})[name] || 'person';
    const col = t.pal.fig[i % t.pal.fig.length];
    const x = r.w * (n === 1 ? 0.5 : n === 2 ? 0.27 + 0.46 * i : 0.2 + 0.3 * i);
    const sc = (kind === 'chef' ? 0.78 : 1) * (kind === 'kid' ? 1.12 : 1);
    inner += drawFigure(kind, x, r.h, base * sc, col, t.pal, { ...t.figure, eyeColor: lum(col) < 0.45 ? t.pal.light : t.pal.ink }).svg;
  });
  const tw = r.w * 0.86;
  const ts = titleSize(doc.title, tw, [18, 15, 12.5, 10.5, 8.5].map((s) => s * k), 3, t);
  const title = esc(doc.title);
  const credit = doc.credit ? `<p class="cv-credit" dir="auto" style="font-size:${R(4.2 * k)}mm">${esc(doc.credit)}</p>` : '';
  const x = r.x + (r.w - tw) / 2;
  const y = r.y + r.h * 0.045;
  return `<div class="panel cover-art" data-panel="cover" style="left:${R(r.x)}mm;top:${R(r.y)}mm;width:${w}mm;height:${h}mm"><svg class="art" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" role="img" aria-label="${esc(doc.title)}: cover art">${inner}</svg></div>
<div class="cv-block" style="left:${R(x)}mm;top:${R(y)}mm;width:${R(tw)}mm"><h1 class="cv-title" dir="auto" style="font-size:${R(ts.size)}mm">${title}</h1>${credit}</div>`;
}

function sheetHtml(pg, doc, model, total) {
  const { theme: t, k, W, H, rtl } = model;
  let body = '';
  if (pg.kind === 'cover') body = coverHtml(pg, doc, model);
  else {
    body = pg.panels.map((pn) => panelHtml(pn, t, k)).join('\n');
    if (pg.kind === 'strips' && pg.first) {
      const margin = t.margin * k;
      const tw = W - 2 * margin;
      const ts = titleSize(doc.title, tw * 0.9, [9, 7.5, 6.2].map((s) => s * k), 2, t);
      const credit = doc.credit ? `<p class="cv-credit" dir="auto" style="font-size:${R(3.4 * k)}mm">${esc(doc.credit)}</p>` : '';
      body += `\n<div class="strip-head" style="left:${R(margin)}mm;top:${R(margin)}mm;width:${R(tw)}mm"><h1 class="cv-title" dir="auto" style="font-size:${R(ts.size)}mm">${esc(doc.title)}</h1>${credit}</div>`;
    }
    const num = pg.number - (doc.cover ? 1 : 0);
    const onRight = rtl ? num % 2 === 0 : num % 2 === 1;
    body += `\n<span class="folio" style="${onRight ? 'right' : 'left'}:${R(t.margin * k)}mm;bottom:${R(t.margin * k * 0.62)}mm;font-size:${R(3 * k)}mm">${num}</span>`;
  }
  return `<div class="sheet"><section class="page theme-${t.id}${pg.kind === 'cover' ? ' is-cover' : ''}" data-page="${pg.number}" data-kind="${pg.kind}" style="--w:${R(W)}mm;--h:${R(H)}mm;--k:${R(k)}">
${body}
</section></div>`;
}

function page({ doc, themes, model, body, webfonts, gallery }) {
  const lang = doc.lang || 'en';
  const W = model.W;
  const H = model.H;
  return `<!doctype html>
<html lang="${esc(lang)}" dir="${langDir(lang)}" data-fit="pending" data-read="${model.rtl ? 'rtl' : 'ltr'}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(doc.title)}</title>
${webfonts ? fontLink(themes) : ''}
<style>
@page{size:${R(W)}mm ${R(H)}mm;margin:0}
:root{--page-w:${R(W)}mm;--page-h:${R(H)}mm}
${BASE_CSS}
${themes.map((t) => t.css).join('\n')}
</style>
</head>
<body${gallery ? ' class="gallery"' : ''}>
${body}
<script>${FIT_SCRIPT}</script>
</body>
</html>
`;
}

/** Build the HTML and also return the warnings and the layout model. */
export function compose(doc, { theme, paper, read, webfonts = true } = {}) {
  const model = buildModel(doc, { theme, paper, read });
  const body = model.pages.map((pg) => sheetHtml(pg, doc, model, model.pages.length)).join('\n');
  return { html: page({ doc, themes: [model.theme], model, body, webfonts }), warnings: model.warnings, model };
}

/** Render a comic to print-ready HTML. Options override the document's theme, paper and reading order. */
export function renderComic(doc, opts = {}) {
  return compose(doc, opts).html;
}

/** Render the first page in several themes side by side, for the user to pick one. */
export function renderPreview(doc, { themes = THEME_IDS, paper, read, webfonts = true } = {}) {
  const list = themes.map(pickTheme);
  let first = null;
  const body = list
    .map((t) => {
      const model = buildModel(doc, { theme: t.id, paper, read, only: 0 });
      first ||= model;
      return `<figure class="preview">${sheetHtml(model.pages[0], doc, model, 1)}<figcaption>${esc(t.id)} <span>· ${esc(t.label)}</span></figcaption></figure>`;
    })
    .join('\n');
  return page({ doc, themes: list, model: first, body, webfonts, gallery: true });
}

export { SCENE_IDS, plain, widthEm, loadOf };
