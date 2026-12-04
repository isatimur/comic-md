// Build the website assets from the real engine. Never hand-draw a sample.
//   site/examples/<example>-<theme>.html  each example in its own theme, and the
//                                         one-page story in every theme
//   site/shots/ex-<example>.jpg            a screenshot of each example
//   site/shots/theme-<theme>.jpg           the same page in every theme
//   site/shots/cover-<example>.jpg         the covers, where an example has one
//   site/sitemap.xml                       the home page plus every example page
// Run: npm run site            (shots need Playwright; skip them with --no-shots)
import { readdirSync, readFileSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseScript } from '../skills/comic-md/scripts/lib/parse.mjs';
import { renderComic } from '../skills/comic-md/scripts/lib/render.mjs';
import { validate } from '../skills/comic-md/scripts/lib/validate.mjs';
import { THEME_IDS } from '../skills/comic-md/scripts/themes/index.mjs';

const SITE_URL = 'https://isatimur.github.io/comic-md/';
const THEME_DEMO = 'signal-lost';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const site = path.join(root, 'site');
const exDir = path.join(site, 'examples');
const shotDir = path.join(site, 'shots');
rmSync(exDir, { recursive: true, force: true });
rmSync(shotDir, { recursive: true, force: true });
for (const d of [exDir, shotDir]) mkdirSync(d, { recursive: true });

const files = readdirSync(path.join(root, 'examples')).filter((f) => f.endsWith('.md')).sort();
const pages = [];
const docs = {};
for (const file of files) {
  const name = path.basename(file, '.md');
  const { doc, errors: perr } = parseScript(readFileSync(path.join(root, 'examples', file), 'utf8'));
  const { errors } = validate(doc);
  if (perr.length || errors.length) throw new Error(`${file}: ${[...perr, ...errors].join('; ')}`);
  docs[name] = doc;
  const themes = name === THEME_DEMO ? THEME_IDS : [doc.theme];
  for (const theme of themes) {
    const out = path.join(exDir, `${name}-${theme}.html`);
    writeFileSync(out, renderComic(doc, { theme }));
    pages.push({ out, name, theme, own: theme === doc.theme });
  }
}
console.log(`rendered ${pages.length} pages into site/examples/`);

const today = new Date().toISOString().slice(0, 10);
const urls = [`  <url><loc>${SITE_URL}</loc><lastmod>${today}</lastmod></url>`]
  .concat(pages.map((p) => `  <url><loc>${SITE_URL}examples/${path.basename(p.out)}</loc></url>`));
writeFileSync(
  path.join(site, 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`,
);
console.log(`wrote site/sitemap.xml: ${urls.length} URLs`);

if (!process.argv.includes('--no-shots')) {
  const { loadPlaywright, openComic } = await import('./load-playwright.mjs');
  const { chromium } = loadPlaywright();
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1400, height: 1200 }, deviceScaleFactor: 1.5 });
  const shoot = async (htmlFile, index, target) => {
    await openComic(page, htmlFile);
    const fit = await page.evaluate(() => document.documentElement.dataset.fit);
    if (fit !== 'ok') throw new Error(`${htmlFile}: the lettering does not fit`);
    const handles = await page.$$('.page');
    await handles[index].screenshot({ path: target, type: 'jpeg', quality: 82 });
    console.log(`shot ${path.relative(root, target)}`);
  };
  for (const p of pages) {
    const doc = docs[p.name];
    if (p.own) {
      // The first sheet with panels: skip the cover.
      await shoot(p.out, doc.cover ? 1 : 0, path.join(shotDir, `ex-${p.name}.jpg`));
      if (doc.cover) await shoot(p.out, 0, path.join(shotDir, `cover-${p.name}.jpg`));
    }
    if (p.name === THEME_DEMO) await shoot(p.out, 0, path.join(shotDir, `theme-${p.theme}.jpg`));
  }
  await browser.close();
}
