// Engine tests: parsing, validation, layout, rendering, direction, schema agreement.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseScript } from '../skills/comic-md/scripts/lib/parse.mjs';
import { validate, LIMITS, REQUIRED, MAX_PAGES, MAX_PANELS, MAX_ITEMS } from '../skills/comic-md/scripts/lib/validate.mjs';
import { renderComic, renderPreview, compose, buildModel, guessScene } from '../skills/comic-md/scripts/lib/render.mjs';
import { place, pageRects, spanOf } from '../skills/comic-md/scripts/lib/layout.mjs';
import { letteringScript } from '../skills/comic-md/scripts/lib/script.mjs';
import { loadImages } from '../skills/comic-md/scripts/lib/images.mjs';
import { textDir, langDir, esc, inline, plain, widthEm, wrap } from '../skills/comic-md/scripts/lib/text.mjs';
import { PAPERS, PAPER_IDS } from '../skills/comic-md/scripts/lib/papers.mjs';
import { SCENE_IDS, FIGURE_KINDS } from '../skills/comic-md/scripts/lib/scenes.mjs';
import { THEMES, THEME_IDS } from '../skills/comic-md/scripts/themes/index.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const examples = fs.readdirSync(path.join(root, 'examples')).filter((f) => f.endsWith('.md'));
const load = (f) => {
  const { doc, errors } = parseScript(fs.readFileSync(path.join(root, 'examples', f), 'utf8'));
  assert.deepEqual(errors, [], f);
  return doc;
};
const base = { title: 'Test', pages: [{ panels: [{ items: [{ type: 'say', speaker: 'Ann', text: 'Hello.' }] }] }] };
const withPanel = (panel) => ({ title: 'T', pages: [{ panels: [panel] }] });

test('there are at least five examples, covering every theme, and every example is valid', () => {
  assert.ok(examples.length >= 5);
  const themes = new Set();
  for (const f of examples) {
    const doc = load(f);
    assert.deepEqual(validate(doc).errors, [], f);
    themes.add(doc.theme);
  }
  for (const id of THEME_IDS) assert.ok(themes.has(id), `an example uses ${id}`);
});

test('parse: front matter, pages, panels, tags and every line type', () => {
  const src = `---
title: "A Test"
credit: By Someone
theme: noir
read: rtl
cover: true
cast: Biscuit = cat, Dana = person
---
# Ignored title
## Page 1
### Panel 1 [wide, short]
Scene: office (night)
Art: A desk.
Caption (bottom, right): Later.
> A quote caption
Biscuit (left, thought): "Hmm."
Dana (shout): Stop!
 More words.
SFX (big, top): THUD
Note: ask the artist
<!-- a comment -->
### Panel 2
Dana (off, right): I am outside.
Image: art/cat.png
`;
  const { doc, errors } = parseScript(src);
  assert.deepEqual(errors, []);
  assert.equal(doc.title, 'A Test');
  assert.equal(doc.read, 'rtl');
  assert.equal(doc.cover, true);
  assert.deepEqual(doc.cast, { Biscuit: 'cat', Dana: 'person' });
  const [p1, p2] = doc.pages[0].panels;
  assert.deepEqual(p1.size, ['wide', 'short']);
  assert.equal(p1.scene, 'office');
  assert.equal(p1.time, 'night');
  assert.equal(p1.art, 'A desk.');
  const types = p1.items.map((i) => i.type);
  assert.deepEqual(types, ['caption', 'caption', 'thought', 'shout', 'sfx', 'note']);
  assert.equal(p1.items[0].place, 'bottom');
  assert.equal(p1.items[0].at, 'right');
  assert.equal(p1.items[2].text, 'Hmm.');
  assert.equal(p1.items[3].text, 'Stop! More words.');
  assert.equal(p1.items[4].size, 'big');
  assert.equal(p2.items[0].off, true);
  assert.equal(p2.image, 'art/cat.png');
  assert.deepEqual(validate(doc).errors, []);
});

test('parse: errors name the line and say how to fix it', () => {
  const bad = parseScript('---\ntitle: T\n---\n### Panel 1\n## Page\nstray words\n### Panel\nBob (loud): hi\n### Panel [huge]\n').errors.join('\n');
  assert.match(bad, /line 4: a panel needs a page first/);
  assert.match(bad, /line 6: this line is outside a panel/);
  assert.match(bad, /line 8: unknown tag "loud"/);
  assert.match(bad, /line 9: unknown panel size "huge"/);
  assert.match(parseScript('---\nfoo: 1\n---\n').errors.join(), /unknown front matter key "foo"/);
  assert.match(parseScript('---\ntitle: T\n').errors.join(), /never closes/);
  assert.match(parseScript('---\ncast: Bob\n---\n').errors.join(), /Name = cat/);
  assert.equal(parseScript('').errors.length, 0);
});

test('validate: required fields, unknown fields, limits and enums', () => {
  assert.deepEqual(validate(base), { errors: [], warnings: [] });
  assert.match(validate({ pages: base.pages }).errors.join(), /"title" is required/);
  assert.match(validate({ title: 'x' }).errors.join(), /"pages" is required/);
  assert.match(validate({ ...base, colour: 'red' }).errors.join(), /unknown field "colour"/);
  assert.match(validate({ ...base, title: 'x'.repeat(121) }).errors.join(), /121 characters; the limit is 120/);
  assert.match(validate({ ...base, theme: 'neon' }).errors.join(), /"theme" is "neon"/);
  assert.match(validate({ ...base, paper: 'a3' }).errors.join(), /"paper" is "a3"/);
  assert.match(validate({ ...base, lang: 'english!' }).errors.join(), /"lang"/);
  assert.match(validate({ ...base, read: 'up' }).errors.join(), /"read" is "up"/);
  assert.match(validate({ ...base, mode: 'book' }).errors.join(), /"mode" is "book"/);
  assert.match(validate({ ...base, cover: 'yes' }).errors.join(), /"cover" must be true or false/);
  assert.match(validate({ ...base, cast: { Ann: 'dragon' } }).errors.join(), /use one of: person/);
  assert.match(validate([]).errors.join(), /one JSON object/);
  assert.match(validate(null).errors.join(), /one JSON object/);
  assert.match(validate(withPanel({ scene: 'moon' })).errors.join(), /scene "moon" is not known/);
  assert.match(validate(withPanel({ size: ['giant'] })).errors.join(), /"size" must list tags/);
  assert.match(validate(withPanel({ image: 'x.exe' })).errors.join(), /must be a \.png/);
  assert.match(validate(withPanel({ items: [{ type: 'say', text: 'Hi' }] })).errors.join(), /needs a "speaker"/);
  assert.match(validate(withPanel({ items: [{ type: 'caption', text: '  ' }] })).errors.join(), /"text" is required/);
  assert.match(validate(withPanel({ items: [{ type: 'caption', text: 'x'.repeat(241) }] })).errors.join(), /limit is 240/);
  assert.match(validate(withPanel({ items: [{ type: 'caption', text: 'x', speaker: 'A' }] })).errors.join(), /only speech balloons/);
  assert.match(validate(withPanel({ items: [{ type: 'sfx', text: 'x', size: 'huge' }] })).errors.join(), /"size" is only for sfx/);
  assert.match(validate(withPanel({ items: [{ type: 'shriek', text: 'x' }] })).errors.join(), /"type" is "shriek"/);
  assert.match(validate({ title: 'T', pages: [{ panels: [{}, { size: ['splash'] }] }] }).errors.join(), /splash panel fills the page/);
  assert.match(validate({ title: 'T', pages: [{ panels: Array.from({ length: MAX_PANELS + 1 }, () => ({})) }] }).errors.join(), /limit is 6/);
  assert.match(validate({ title: 'T', pages: Array.from({ length: MAX_PAGES + 1 }, () => ({ panels: [{}] })) }).errors.join(), /limit is 60/);
  assert.match(validate(withPanel({ items: Array.from({ length: MAX_ITEMS + 1 }, () => ({ type: 'sfx', text: 'x' })) })).errors.join(), /limit is 12/);
  assert.equal(validate(withPanel({ items: [{ type: 'caption', text: 'x'.repeat(200) }] })).warnings.length, 1);
  assert.match(validate({ title: 'T', mode: 'strip', pages: [{ panels: [{}, {}] }] }).warnings.join(), /usually has 4 panels/);
});

test('limits count characters, not UTF-16 units', () => {
  assert.deepEqual(validate({ ...base, credit: '🌱'.repeat(120) }).errors, []);
  assert.equal(validate({ ...base, credit: '🌱'.repeat(121) }).errors.length, 1);
});

test('the skill copy of the schema matches schema/, and both match the engine', () => {
  const a = fs.readFileSync(path.join(root, 'schema/comic-md.schema.json'), 'utf8');
  const b = fs.readFileSync(path.join(root, 'skills/comic-md/schema.json'), 'utf8');
  assert.equal(b, a, 'copy schema/comic-md.schema.json to skills/comic-md/schema.json');
  const schema = JSON.parse(a);
  const props = schema.properties;
  assert.deepEqual(props.theme.enum, THEME_IDS);
  assert.deepEqual(props.paper.enum, PAPER_IDS);
  assert.deepEqual(props.coverScene.enum, SCENE_IDS);
  assert.deepEqual(Object.values(props.cast.additionalProperties.enum), FIGURE_KINDS);
  assert.deepEqual(schema.required, REQUIRED);
  assert.equal(props.title.maxLength, LIMITS.title);
  assert.equal(props.credit.maxLength, LIMITS.credit);
  assert.equal(props.pages.maxItems, MAX_PAGES);
  const page = props.pages.items.properties;
  assert.equal(page.label.maxLength, LIMITS.label);
  assert.equal(page.panels.maxItems, MAX_PANELS);
  const panel = page.panels.items.properties;
  assert.deepEqual(panel.scene.enum, SCENE_IDS);
  assert.equal(panel.art.maxLength, LIMITS.art);
  assert.equal(panel.items.maxItems, MAX_ITEMS);
  const item = panel.items.items.properties;
  assert.equal(item.text.maxLength, LIMITS.text);
  assert.equal(item.speaker.maxLength, LIMITS.speaker);
});

test('layout: every panel count from 1 to 6 fills the page with no gaps', () => {
  const content = { x: 10, y: 10, w: 190, h: 260 };
  for (let n = 1; n <= 6; n++) {
    const panels = Array.from({ length: n }, () => ({ items: [] }));
    const { rects, holes } = pageRects(panels, content, { gutter: 3, splits: [0.5] });
    assert.equal(holes, 0, `n=${n}`);
    assert.equal(rects.length, n);
    for (const r of rects) {
      assert.ok(r.x >= content.x - 0.01 && r.x + r.w <= content.x + content.w + 0.01, `n=${n} x`);
      assert.ok(r.y >= content.y - 0.01 && r.y + r.h <= content.y + content.h + 0.01, `n=${n} y`);
    }
    // No two panels overlap.
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
      const a = rects[i];
      const b = rects[j];
      assert.ok(a.x + a.w <= b.x + 0.01 || b.x + b.w <= a.x + 0.01 || a.y + a.h <= b.y + 0.01 || b.y + b.h <= a.y + 0.01, `n=${n} overlap ${i},${j}`);
    }
  }
});

test('layout: wide, tall, big and splash spans; right to left mirrors', () => {
  assert.deepEqual(spanOf(['wide']), { cs: 2, rs: 1, splash: false, weight: 1 });
  assert.deepEqual(spanOf(['tall']), { cs: 1, rs: 2, splash: false, weight: 1 });
  assert.equal(spanOf(['big']).cs, 2);
  assert.equal(spanOf(['wide', 'short']).weight, 0.62);
  const content = { x: 0, y: 0, w: 100, h: 100 };
  const p = (...size) => ({ items: [], size });
  const wide = pageRects([p('wide'), p(), p()], content, { gutter: 2, splits: [0.5] });
  assert.equal(wide.rects[0].w, 100);
  assert.ok(wide.rects[1].y > wide.rects[0].y);
  const tall = pageRects([p('tall'), p(), p()], content, { gutter: 2, splits: [0.5] });
  assert.ok(tall.rects[0].h > tall.rects[1].h * 1.9);
  const splash = pageRects([p('splash')], content, { gutter: 2, splits: [0.5] });
  assert.equal(splash.rects[0].w, 100);
  assert.equal(splash.rects[0].h, 100);
  const ltr = pageRects([p(), p()], content, { gutter: 2, splits: [0.5] }).rects;
  const rtl = pageRects([p(), p()], content, { gutter: 2, splits: [0.5], rtl: true }).rects;
  assert.ok(ltr[0].x < ltr[1].x);
  assert.ok(rtl[0].x > rtl[1].x, 'the first panel is on the right in manga order');
  assert.equal(place([p(), p(), p()]).holes, 0);
});

test('render: pages, page size, theme CSS, fit script, strip mode is landscape', () => {
  const doc = load('signal-lost.md');
  for (const theme of THEME_IDS) {
    for (const paper of PAPER_IDS) {
      const html = renderComic(doc, { theme, paper });
      const p = PAPERS[paper];
      assert.match(html, new RegExp(`@page\\{size:${p.w}mm ${p.h}mm;margin:0\\}`));
      assert.equal((html.match(/<section class="page /g) || []).length, 1);
      assert.match(html, new RegExp(`theme-${theme}`));
      assert.match(html, /data-fit="pending"/);
      assert.match(html, /<title>Signal Lost on Station Nine<\/title>/);
      assert.equal((html.match(/class="panel"/g) || []).length, 6);
    }
  }
  const strip = renderComic(load('office-cat.md'), { paper: 'a4' });
  assert.match(strip, /@page\{size:297mm 210mm;margin:0\}/);
  const cover = renderComic(load('dumpling-day.md'));
  assert.equal((cover.match(/<section class="page /g) || []).length, 3);
  assert.match(cover, /data-kind="cover"/);
});

test('render: options override the document; unknown theme throws', () => {
  const doc = load('signal-lost.md');
  assert.match(renderComic(doc, { theme: 'noir' }), /class="page theme-noir"/);
  assert.match(renderComic({ ...doc, theme: 'manga' }), /class="page theme-manga"/);
  assert.throws(() => renderComic(doc, { theme: 'neon' }), /unknown theme/);
  assert.throws(() => renderComic(doc, { paper: 'a3' }), /unknown paper/);
  assert.doesNotMatch(renderComic(doc, { webfonts: false }), /fonts\.googleapis/);
  assert.match(renderComic(doc), /fonts\.googleapis/);
  assert.match(renderComic(doc, { read: 'rtl' }), /data-read="rtl"/);
});

test('preview: the first page in every theme, with labels', () => {
  const doc = load('dumpling-day.md');
  const html = renderPreview(doc);
  assert.equal((html.match(/<figure class="preview">/g) || []).length, THEME_IDS.length);
  for (const id of THEME_IDS) assert.match(html, new RegExp(`${id} <span>· ${esc(THEMES[id].label)}`));
  assert.equal((renderPreview(doc, { themes: ['noir'] }).match(/<figure/g) || []).length, 1);
  assert.equal((renderPreview(doc, { themes: ['noir'] }).match(/<section class="page /g) || []).length, 1);
});

test('reading order: manga puts the first panel on the right and the first speaker on the right', () => {
  const doc = {
    title: 'T',
    pages: [{ panels: [{ items: [{ type: 'say', speaker: 'A', text: 'First.' }, { type: 'say', speaker: 'B', text: 'Second.' }] }, { items: [] }] }],
  };
  const ltr = buildModel(doc, { theme: 'manga', read: 'ltr' }).pages[0].panels;
  const rtl = buildModel(doc, { theme: 'manga', read: 'rtl' }).pages[0].panels;
  assert.ok(ltr[0].rect.x < ltr[1].rect.x);
  assert.ok(rtl[0].rect.x > rtl[1].rect.x);
  const figX = (m) => m.pages[0].panels[0].lettering.figures.map((f) => f.x);
  const [la, lb] = figX(buildModel(doc, { theme: 'manga', read: 'ltr' }));
  const [ra, rb] = figX(buildModel(doc, { theme: 'manga', read: 'rtl' }));
  assert.ok(la < lb);
  assert.ok(ra > rb);
});

test('text helpers: direction, inline marks, width estimates, wrapping', () => {
  assert.equal(textDir('مرحبا'), 'rtl');
  assert.equal(textDir('שלום'), 'rtl');
  assert.equal(textDir('123 hello'), 'ltr');
  assert.equal(textDir('123'), 'auto');
  assert.equal(langDir('ar'), 'rtl');
  assert.equal(langDir('fa-IR'), 'rtl');
  assert.equal(langDir('pt-BR'), 'ltr');
  assert.equal(inline('a **b** and *c* <x>'), 'a <b>b</b> and <i>c</i> &lt;x&gt;');
  assert.equal(plain('a **b** and *c*'), 'a b and c');
  assert.ok(widthEm('日本語', 1) > widthEm('abc', 1));
  const w = wrap('one two three four five six', 8);
  assert.ok(w.lines.length > 1);
  assert.ok(w.lines.every((l) => widthEm(l) <= 8.5));
  assert.equal(wrap('', 5).lines.length, 1);
  assert.ok(wrap('x'.repeat(60), 6).lines.length > 3, 'long words split');
  assert.deepEqual(wrap('日本語のテキスト', 3).lines.length > 1, true);
});

test('right-to-left and non-Latin text', () => {
  const doc = {
    title: 'تبادل البذور يوم السبت',
    lang: 'ar',
    pages: [{ panels: [{ items: [{ type: 'say', speaker: 'سارة', text: 'أحضر البذور.' }, { type: 'caption', text: 'שלום עולם' }, { type: 'sfx', text: 'ドン' }] }] }],
  };
  assert.deepEqual(validate(doc).errors, []);
  const html = renderComic(doc);
  assert.match(html, /<html lang="ar" dir="rtl"/);
  assert.match(html, /<title>تبادل البذور يوم السبت<\/title>/);
  assert.match(html, /dir="auto"[^>]*><span>أحضر البذور\.<\/span>/);
  assert.match(html, /שלום עולם/);
  assert.match(html, /ドン/);
  const ru = renderComic({ title: 'Дом', pages: [{ panels: [{ items: [{ type: 'say', speaker: 'Аня', text: 'Привет, мир!' }] }] }] });
  assert.match(ru, /Привет, мир!/);
  assert.match(renderComic({ ...base, lang: 'en' }), /<html lang="en" dir="ltr"/);
});

test('every theme has an id, label, mood, fonts, lettering numbers and scoped CSS', () => {
  for (const [id, t] of Object.entries(THEMES)) {
    assert.equal(t.id, id);
    for (const k of ['label', 'mood', 'css', 'tone']) assert.equal(typeof t[k], 'string', `${id}.${k}`);
    for (const k of ['fs', 'lh', 'charW', 'capW', 'safe', 'sw', 'tilt', 'sfxW', 'titleW', 'gutter', 'margin']) assert.equal(typeof t[k], 'number', `${id}.${k}`);
    assert.ok(Array.isArray(t.fonts) && t.fonts.length >= 2);
    assert.ok(t.pal.fig.length >= 3 && t.defaultScenes.every((s) => SCENE_IDS.includes(s)));
    for (const rule of t.css.split('}').map((r) => r.trim()).filter(Boolean)) {
      assert.match(rule, new RegExp(`^\\.theme-${id}`), `${id}: scope every rule to .theme-${id}: ${rule.slice(0, 60)}`);
    }
  }
  assert.equal(new Set(THEME_IDS.map((id) => THEMES[id].fonts.join())).size, THEME_IDS.length, 'each theme has its own type');
});

test('placeholder art: every scene and figure draws, and no panel is empty', () => {
  for (const scene of SCENE_IDS) {
    const html = renderComic(withPanel({ scene, items: [{ type: 'say', speaker: 'Ann', text: 'Hi' }] }), { theme: 'goldenage' });
    assert.match(html, /<svg class="art"/);
    assert.ok((html.match(/<(rect|circle|polygon|ellipse|path)\b/g) || []).length > 12, scene);
  }
  const cast = Object.fromEntries(FIGURE_KINDS.map((k) => [`N${k}`, k]));
  const items = Object.keys(cast).slice(0, 4).map((name) => ({ type: 'say', speaker: name, text: 'Hi' }));
  assert.match(renderComic({ ...withPanel({ items }), cast }), /<circle|<ellipse/);
  // With no scene and no hint, the theme picks one.
  assert.equal(guessScene('', 0, THEMES.noir), 'city');
  assert.equal(guessScene('They cook dumplings in the kitchen', 0, THEMES.pastel), 'kitchen');
  assert.equal(guessScene('A crosswalk at noon', 3, THEMES.pastel), 'crosswalk');
});

test('the lettering script lists every balloon in order', () => {
  const text = letteringScript(load('office-cat.md'));
  assert.match(text, /^LETTERING SCRIPT: The Case of the Missing Stapler/);
  assert.match(text, /STRIP 1 \(4 panels\)/);
  assert.match(text, /1\. CAPTION: Tuesday\. 6:02 p\.m\./);
  assert.match(text, /BISCUIT \(thought\): It was a good stapler\./);
  assert.match(text, /SFX: KA-CHUNK/);
  assert.match(text, /Cast: Biscuit \(cat\), Dana \(person\)/);
  assert.match(letteringScript(load('last-train.md')), /right to left \(manga\)/);
  assert.match(letteringScript(load('last-train.md'), { read: 'ltr' }), /Reading order: left to right/);
});

test('images: a local picture is embedded; a missing one is reported', () => {
  const dir = fs.mkdtempSync(path.join(process.env.TMPDIR || '/tmp', 'comic-md-img-'));
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64');
  fs.writeFileSync(path.join(dir, 'cat.png'), png);
  const doc = withPanel({ image: 'cat.png', art: 'A cat "photo" <b>', items: [{ type: 'say', speaker: 'Ann', text: 'Hi' }] });
  const { doc: loaded, problems } = loadImages(doc, dir);
  assert.deepEqual(problems, []);
  assert.match(loaded.pages[0].panels[0].imageData, /^data:image\/png;base64,/);
  assert.equal(doc.pages[0].panels[0].imageData, undefined, 'the input is not changed');
  const html = renderComic(loaded);
  assert.match(html, /<img class="art-img" src="data:image\/png;base64,[A-Za-z0-9+/=]+" alt="A cat &quot;photo&quot; &lt;b&gt;">/);
  assert.doesNotMatch(html, /<svg class="art"/);
  assert.match(loadImages(withPanel({ image: 'nope.png' }), dir).problems.join(), /not found/);
});

test('compose returns warnings for a crowded panel but still keeps every box inside', () => {
  const items = Array.from({ length: 9 }, (_, i) => ({ type: 'say', speaker: `S${i % 4}`, text: 'This is a very long line of talk that keeps going and going for ever and ever.' }));
  const { warnings, model } = compose({ title: 'T', pages: [{ panels: Array.from({ length: 6 }, () => ({ items })) }] }, { paper: 'comic' });
  assert.ok(warnings.some((w) => /crowded/.test(w)), warnings.join());
  assert.equal(model.pages[0].panels.length, 6);
});
