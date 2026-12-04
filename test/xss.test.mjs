// Every piece of user text must reach the page escaped. Three layers:
//   1. known attack strings in every field, theme and paper;
//   2. the same attacks written in a Markdown script and parsed;
//   3. a seeded property test with random hostile text (replay with the seed).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { renderComic, renderPreview } from '../skills/comic-md/scripts/lib/render.mjs';
import { parseScript } from '../skills/comic-md/scripts/lib/parse.mjs';
import { letteringScript } from '../skills/comic-md/scripts/lib/script.mjs';
import { THEME_IDS } from '../skills/comic-md/scripts/themes/index.mjs';
import { PAPER_IDS } from '../skills/comic-md/scripts/lib/papers.mjs';

const ATTACKS = [
  '<script>alert(1)</script>',
  '<img src=x onerror=alert(1)>',
  '"><svg onload=alert(1)>',
  "'><iframe src=javascript:alert(1)>",
  '</title><script>alert(1)</script>',
  '</style><script>alert(1)</script>',
  '**<b onmouseover=alert(1)>bold</b>**',
  '*<i onclick=alert(1)>it</i>*',
  '&lt;script&gt; already escaped &amp; stays text',
  '</svg><script>alert(1)</script>',
];

/**
 * The only <script> in a page is the fit script. No tag carries an on* handler,
 * no <img> or <iframe> appears (these tests use no pictures), and the only
 * <b> and <i> tags are the bare ones the lettering marks produce.
 */
function assertSafe(html, label) {
  assert.equal((html.match(/<script\b/gi) || []).length, 1, `${label}: one script only`);
  // Look at attribute names only: drop quoted values, which hold escaped text.
  for (const [tag] of html.matchAll(/<[a-z][^>]*>/gi)) {
    assert.doesNotMatch(tag.replace(/"[^"]*"/g, '""'), /\son[a-z]+\s*=/i, `${label}: event handler attribute in ${tag.slice(0, 80)}`);
  }
  assert.doesNotMatch(html, /<(img|iframe|object|embed|form|a)\b/i, `${label}: injected tag`);
  assert.doesNotMatch(html, /<(b|i)\s/i, `${label}: <b> or <i> with attributes`);
  for (const [tag] of html.matchAll(/<[a-z][^>]*>/gi)) {
    assert.doesNotMatch(tag.replace(/"[^"]*"/g, '""'), /javascript:/i, `${label}: javascript: URL in a tag`);
  }
  const svgOpen = (html.match(/<svg\b/gi) || []).length;
  const svgClose = (html.match(/<\/svg>/gi) || []).length;
  assert.equal(svgOpen, svgClose, `${label}: unbalanced <svg>`);
}

const docWith = (field, attack) => {
  const doc = {
    title: 'T',
    pages: [{ label: 'L', panels: [{ art: 'A', items: [{ type: 'say', speaker: 'Ann', text: 'B' }, { type: 'caption', text: 'C' }, { type: 'sfx', text: 'D' }] }] }],
  };
  const panel = doc.pages[0].panels[0];
  const [say, caption, sfx] = panel.items;
  if (field === 'title') doc.title = attack;
  else if (field === 'credit') doc.credit = attack;
  else if (field === 'art') panel.art = attack;
  else if (field === 'say') say.text = attack;
  else if (field === 'speaker') say.speaker = attack;
  else if (field === 'caption') caption.text = attack;
  else if (field === 'sfx') sfx.text = attack;
  else if (field === 'label') doc.pages[0].label = attack;
  else if (field === 'cast') doc.cast = { [attack]: 'cat' };
  else if (field === 'thought') say.type = 'thought', say.text = attack;
  else if (field === 'shout') say.type = 'shout', say.text = attack;
  if (field === 'cover') doc.cover = true, doc.title = attack, doc.credit = attack;
  return doc;
};
const FIELDS = ['title', 'credit', 'art', 'say', 'thought', 'shout', 'speaker', 'caption', 'sfx', 'label', 'cast', 'cover'];

test('attack strings in every field, theme and paper are escaped', () => {
  for (const attack of ATTACKS) {
    for (const field of FIELDS) {
      const doc = docWith(field, attack);
      for (const theme of THEME_IDS) {
        for (const paper of PAPER_IDS) assertSafe(renderComic(doc, { theme, paper }), `${field}/${theme}/${paper}: ${attack}`);
      }
      assertSafe(renderComic({ ...doc, mode: 'strip' }), `${field}/strip: ${attack}`);
    }
  }
});

test('attacks written in a Markdown script are escaped', () => {
  for (const attack of ATTACKS) {
    const src = `---\ntitle: ${attack}\ncredit: ${attack}\ncover: true\n---\n## Page 1\n### Panel 1\nArt: ${attack}\nCaption: ${attack}\nAnn: ${attack}\nSFX: ${attack}\n> ${attack}\n`;
    const { doc } = parseScript(src);
    for (const theme of THEME_IDS) assertSafe(renderComic(doc, { theme }), `md/${theme}: ${attack}`);
  }
});

test('the escaped text is visible as text, not lost', () => {
  const html = renderComic(docWith('say', '<script>alert(1)</script>'));
  assert.match(html, /&lt;script&gt;alert\(1\)&lt;\/script&gt;/);
});

test('the lang attribute cannot break out of its quotes', () => {
  const html = renderComic({ ...docWith('title', 'T'), lang: 'en" onload="alert(1)' });
  assert.match(html, /lang="en&quot; onload=&quot;alert\(1\)"/);
  assertSafe(html, 'lang');
});

test('preview escapes too', () => {
  assertSafe(renderPreview(docWith('title', ATTACKS[0])), 'preview title');
  assertSafe(renderPreview(docWith('say', ATTACKS[1])), 'preview text');
});

test('the lettering script is plain text and keeps the words as written', () => {
  const { doc } = parseScript(`---\ntitle: T\n---\n## Page 1\n### Panel 1\nAnn: ${ATTACKS[0]}\n`);
  assert.match(letteringScript(doc), /<script>alert\(1\)<\/script>/);
});

// mulberry32: small, fast, deterministic.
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

const PIECES = ['<', '>', '"', "'", '&', '/', '=', 'script', 'onerror', ' ', '*', '**', '- ', 'مرحبا', 'שלום', '種', '🌱', 'é', 'x', String.fromCharCode(0x202e), String.fromCharCode(0)];

test('property: random hostile text never injects markup', () => {
  const SEED = 20261204;
  const CASES = 150;
  const r = rng(SEED);
  const text = (max) => Array.from({ length: 1 + Math.floor(r() * max) }, () => PIECES[Math.floor(r() * PIECES.length)]).join('');
  for (let i = 0; i < CASES; i++) {
    const doc = {
      title: text(10),
      credit: text(6),
      cover: r() < 0.3,
      mode: r() < 0.3 ? 'strip' : 'pages',
      pages: [{ panels: [{ art: text(8), items: [{ type: 'say', speaker: text(3), text: text(30) }, { type: 'caption', text: text(20) }, { type: 'sfx', text: text(5) }, { type: 'thought', speaker: 'B', text: text(20) }] }] }],
    };
    const theme = THEME_IDS[i % THEME_IDS.length];
    try {
      assertSafe(renderComic(doc, { theme }), `case ${i}`);
    } catch (e) {
      e.message += `\n(seed ${SEED}, case ${i}, doc ${JSON.stringify(doc)})`;
      throw e;
    }
  }
});
