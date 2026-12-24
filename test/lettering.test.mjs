// The promise: lettering never leaves its panel. Two layers:
//   1. every example x theme x paper keeps every balloon, tail, caption and sound
//      effect inside the panel's safe area, and balloons never overlap;
//   2. a seeded fuzz test with long, hostile and multi-script text in panels of
//      any size keeps every box inside, even when the panel is crowded.
// print-check.mjs repeats the first layer in a real browser with real fonts.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseScript } from '../skills/comic-md/scripts/lib/parse.mjs';
import { buildModel } from '../skills/comic-md/scripts/lib/render.mjs';
import { letterPanel } from '../skills/comic-md/scripts/lib/lettering.mjs';
import { PAPER_IDS } from '../skills/comic-md/scripts/lib/papers.mjs';
import { THEMES, THEME_IDS } from '../skills/comic-md/scripts/themes/index.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const examples = fs.readdirSync(path.join(root, 'examples')).filter((f) => f.endsWith('.md'));
const EPS = 0.01;

const overlap = (a, b) => a.x < b.x + b.w - EPS && b.x < a.x + a.w - EPS && a.y < b.y + b.h - EPS && b.y < a.y + a.h - EPS;

/** Assert every box sits inside the panel, at least `safe` mm from the edge. */
function assertInside(boxes, size, safe, label) {
  for (const b of boxes) {
    const tail = b.kind === 'tail';
    const m = tail ? 0 : safe - EPS;
    assert.ok(b.x >= m && b.y >= m && b.x + b.w <= size.w - m && b.y + b.h <= size.h - m, `${label}: ${b.kind} leaves the panel: ${JSON.stringify(b)} in ${size.w}x${size.h}`);
  }
}

test('examples: all lettering is inside its panel and balloons do not overlap, in every theme and paper', () => {
  let checked = 0;
  for (const f of examples) {
    const { doc } = parseScript(fs.readFileSync(path.join(root, 'examples', f), 'utf8'));
    for (const theme of THEME_IDS) {
      for (const paper of PAPER_IDS) {
        const model = buildModel(doc, { theme, paper });
        const safe = THEMES[theme].safe * model.k;
        assert.deepEqual(model.warnings, [], `${f}/${theme}/${paper}`);
        for (const pg of model.pages) {
          for (const pn of pg.panels || []) {
            const size = { w: pn.rect.w, h: pn.rect.h };
            assertInside(pn.lettering.boxes, size, safe, `${f}/${theme}/${paper}/${pn.id}`);
            assert.equal(pn.lettering.crowded, false);
            const solid = pn.lettering.boxes.filter((b) => b.kind === 'balloon' || b.kind === 'caption');
            for (let i = 0; i < solid.length; i++) for (let j = i + 1; j < solid.length; j++) assert.ok(!overlap(solid[i], solid[j]), `${f}/${theme}/${paper}/${pn.id}: ${solid[i].kind} overlaps ${solid[j].kind}`);
            checked++;
          }
        }
      }
    }
  }
  assert.ok(checked > 500, `checked ${checked} panels`);
});

test('a sound effect stays off the faces when the panel has free space', () => {
  const items = [
    { type: 'sfx', text: 'KA-CHUNK!' },
    { type: 'say', speaker: 'Rosa', at: 'left', text: 'He works with me. He naps with you.' },
    { type: 'say', speaker: 'Waffles', at: 'right', text: 'Deal. Good boy, Chompy!' },
  ];
  const size = { w: 190, h: 70 };
  for (const id of THEME_IDS) {
    const ctx = { theme: THEMES[id], k: 1, rtl: false, figures: true, cast: { Waffles: 'cat' }, speakerIndex: (n) => n.length, inline: (t) => t };
    const { boxes, figures } = letterPanel({ items }, size, ctx);
    const sfx = boxes.find((b) => b.kind === 'sfx');
    for (const { name, x, headTop } of figures) {
      const face = { x: x - 4, y: headTop, w: 8, h: (size.h - headTop) * 0.5 };
      assert.ok(!overlap(sfx, face), `${id}: the sound effect covers ${name}`);
    }
  }
});

test('panels never sit outside the page', () => {
  for (const f of examples) {
    const { doc } = parseScript(fs.readFileSync(path.join(root, 'examples', f), 'utf8'));
    for (const paper of PAPER_IDS) {
      const m = buildModel(doc, { theme: 'pastel', paper });
      for (const pg of m.pages) for (const pn of pg.panels || []) {
        const r = pn.rect;
        assert.ok(r.x >= -EPS && r.y >= -EPS && r.x + r.w <= m.W + EPS && r.y + r.h <= m.H + EPS, `${f}/${paper}/${pn.id}`);
      }
    }
  }
});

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

const WORDS = ['hello', 'WHERE', 'is', 'my', 'stapler?', 'Supercalifragilisticexpialidocious', '日本語のテキスト', 'مرحبا بالعالم', 'שלום', 'Привет', '🌱🌱', 'a', '!!!', 'x'.repeat(40), '**bold**', '*it*', '<b>&</b>'];
const TYPES = ['say', 'thought', 'shout', 'whisper', 'caption', 'sfx'];

test('fuzz: random text in random panels never leaves the panel', () => {
  const SEED = 20261204;
  const r = rng(SEED);
  const pick = (a) => a[Math.floor(r() * a.length)];
  for (let i = 0; i < 400; i++) {
    const theme = THEMES[THEME_IDS[i % THEME_IDS.length]];
    const k = pick([0.8, 1, 1.03]);
    const size = { w: 35 + r() * 170, h: 28 + r() * 230 };
    const items = Array.from({ length: 1 + Math.floor(r() * 8) }, () => {
      const type = pick(TYPES);
      const text = Array.from({ length: 1 + Math.floor(r() * 18) }, () => pick(WORDS)).join(' ');
      const it = { type, text };
      if (['say', 'thought', 'shout', 'whisper'].includes(type)) {
        it.speaker = pick(['Ann', 'Bo', 'Cy', 'Di', 'Ed']);
        if (r() < 0.15) it.off = true;
        if (r() < 0.3) it.at = pick(['left', 'center', 'right']);
      }
      if (type === 'caption' && r() < 0.4) it.place = pick(['top', 'bottom']);
      if (type === 'sfx' && r() < 0.4) it.size = pick(['big', 'small']);
      return it;
    });
    const ctx = { theme, k, rtl: r() < 0.3, figures: r() < 0.8, cast: { Ann: 'cat', Bo: 'robot', Cy: 'alien', Di: 'chef', Ed: 'kid' }, speakerIndex: (n) => n.length, inline: (t) => t };
    let out;
    try {
      out = letterPanel({ items }, size, ctx);
    } catch (e) {
      e.message += `\n(seed ${SEED}, case ${i}, size ${JSON.stringify(size)}, items ${JSON.stringify(items)})`;
      throw e;
    }
    assertInside(out.boxes, size, theme.safe * k, `case ${i} (seed ${SEED})`);
  }
});

test('a long balloon shrinks the type, and an impossible panel is reported as crowded, not overflowed', () => {
  const theme = THEMES.cartoon;
  const ctx = { theme, k: 1, rtl: false, figures: true, cast: {}, speakerIndex: () => 0, inline: (t) => t };
  const small = letterPanel({ items: [{ type: 'say', speaker: 'Ann', text: 'Hi' }] }, { w: 80, h: 80 }, ctx);
  const long = letterPanel({ items: [{ type: 'say', speaker: 'Ann', text: 'word '.repeat(40) }] }, { w: 80, h: 80 }, ctx);
  assert.equal(small.scale, 1);
  assert.ok(long.scale < 1);
  const silly = Array.from({ length: 10 }, () => ({ type: 'say', speaker: 'Ann', text: 'word '.repeat(30) }));
  const crowded = letterPanel({ items: silly }, { w: 40, h: 30 }, ctx);
  assert.equal(crowded.crowded, true);
  assertInside(crowded.boxes, { w: 40, h: 30 }, theme.safe, 'crowded');
});
