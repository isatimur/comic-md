// Prove the print layout: render every example in every theme on every paper,
// print each to PDF in Chromium, and require:
//   - one PDF page per comic page;
//   - lettering that fits its boxes at a readable size (scale 0.7 or more);
//   - every balloon shape, tail, caption, text line and sound effect inside its
//     panel, measured on the real page with real fonts;
//   - every panel inside the page.
// Run: npm run print-check [-- outDir]   (needs Playwright, see load-playwright.mjs)
import { readdirSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadPlaywright, openComic, countPdfPages } from './load-playwright.mjs';
import { parseScript } from '../skills/comic-md/scripts/lib/parse.mjs';
import { renderComic } from '../skills/comic-md/scripts/lib/render.mjs';
import { validate } from '../skills/comic-md/scripts/lib/validate.mjs';
import { PAPER_IDS } from '../skills/comic-md/scripts/lib/papers.mjs';
import { THEME_IDS } from '../skills/comic-md/scripts/themes/index.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outDir = process.argv[2] || path.join(root, '.cache', 'print-check');
mkdirSync(outDir, { recursive: true });

// Below this the fit script has shrunk the lettering too far to read.
const MIN_SCALE = 0.7;
// A browser rounds to a fraction of a pixel; allow half a pixel.
const TOL = 0.5;

const examples = readdirSync(path.join(root, 'examples')).filter((f) => f.endsWith('.md')).sort();
if (!examples.length) throw new Error('no examples/*.md to check');

/** Runs in the page: every lettering element against its panel. */
function geometry() {
  const problems = [];
  let items = 0;
  const inside = (r, p) => r.left >= p.left - 0.5 && r.top >= p.top - 0.5 && r.right <= p.right + 0.5 && r.bottom <= p.bottom + 0.5;
  for (const page of document.querySelectorAll('.page')) {
    const pr = page.getBoundingClientRect();
    for (const panel of page.querySelectorAll('.panel')) {
      const r = panel.getBoundingClientRect();
      if (!inside(r, pr)) problems.push(`page ${page.dataset.page}: panel ${panel.dataset.panel} is outside the page`);
      const label = `page ${page.dataset.page}, panel ${panel.dataset.panel}`;
      for (const el of panel.querySelectorAll('.bt, .cap, .sfx')) {
        items++;
        if (!inside(el.getBoundingClientRect(), r)) problems.push(`${label}: ${el.className} box leaves the panel`);
        const text = el.firstElementChild;
        if (text && !inside(text.getBoundingClientRect(), r)) problems.push(`${label}: ${el.className} text leaves the panel`);
        if (text) {
          const b = el.getBoundingClientRect();
          const t = text.getBoundingClientRect();
          if (t.height > b.height + 1 || t.width > b.width + 1) problems.push(`${label}: ${el.className} text overflows its box`);
        }
      }
      for (const shape of panel.querySelectorAll('svg.lay *')) {
        if (!['circle', 'ellipse', 'path', 'polygon'].includes(shape.tagName)) continue;
        items++;
        if (!inside(shape.getBoundingClientRect(), r)) problems.push(`${label}: a balloon shape leaves the panel`);
      }
    }
  }
  return { problems, items };
}

const { chromium } = loadPlaywright();
const browser = await chromium.launch();
const page = await browser.newPage();
let failures = 0;
let total = 0;
let measured = 0;
for (const file of examples) {
  const { doc, errors: perr } = parseScript(readFileSync(path.join(root, 'examples', file), 'utf8'));
  const { errors } = validate(doc);
  if (perr.length || errors.length) throw new Error(`${file}: ${[...perr, ...errors].join('; ')}`);
  for (const theme of THEME_IDS) {
    for (const paper of PAPER_IDS) {
      const name = `${path.basename(file, '.md')}-${theme}-${paper}`;
      const html = path.join(outDir, `${name}.html`);
      writeFileSync(html, renderComic(doc, { theme, paper }));
      await openComic(page, html);
      await page.emulateMedia({ media: 'print' });
      const info = await page.evaluate(() => ({
        fit: document.documentElement.dataset.fit,
        sheets: document.querySelectorAll('.page').length,
        scale: Math.min(...[...document.querySelectorAll('.page')].map((p) => Number(p.dataset.scale || 0))),
      }));
      const geo = await page.evaluate(geometry);
      const pdf = await page.pdf({ path: path.join(outDir, `${name}.pdf`), preferCSSPageSize: true, printBackground: true });
      await page.emulateMedia({ media: 'screen' });
      const pages = countPdfPages(pdf);
      const ok = pages === info.sheets && info.fit === 'ok' && info.scale >= MIN_SCALE && geo.problems.length === 0;
      total++;
      measured += geo.items;
      if (!ok) failures++;
      console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}: ${pages}/${info.sheets} page${info.sheets === 1 ? '' : 's'}, fit=${info.fit}, scale=${info.scale}, ${geo.items} lettering items inside their panels${geo.problems.length ? `, ${geo.problems.length} problem(s): ${geo.problems.slice(0, 3).join('; ')}` : ''}`);
    }
  }
}
await browser.close();
console.log(failures ? `${failures} of ${total} layouts failed` : `all ${total} layouts print one PDF page per comic page, with all ${measured} balloons, tails, captions and sound effects inside their panels (PDFs in ${path.relative(root, outDir) || outDir})`);
process.exit(failures ? 1 : 0);
