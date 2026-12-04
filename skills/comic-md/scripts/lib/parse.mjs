// Parse a Markdown comic script into the document object that validate.mjs
// and render.mjs use. The same object can be written as JSON by hand.
//
//   ---
//   title: The Case of the Missing Stapler
//   theme: noir
//   cast: Biscuit = cat, Dana = person
//   ---
//   ## Page 1
//   ### Panel 1 [wide]
//   Scene: office (night)
//   Caption: Tuesday, 6 p.m.
//   Biscuit (left): "Somebody took my stapler."
//   SFX: THUD

export const KEYS = ['title', 'credit', 'theme', 'paper', 'lang', 'read', 'mode', 'cover', 'cast'];
const AT = new Set(['left', 'center', 'right']);
const PLACE = new Set(['top', 'middle', 'bottom']);
const TYPES = { thought: 'thought', shout: 'shout', yell: 'shout', whisper: 'whisper', off: 'say' };
const SIZES = new Set(['big', 'small']);
const PANEL_SIZES = ['wide', 'tall', 'big', 'splash', 'short'];
const QUOTES = /^["'“”‘’«»「『]+|["'“”‘’«»」』]+$/g;

const unquote = (s) => s.trim().replace(QUOTES, '').trim();

/** Split "left, shout" or "left shout" into lower-case words. */
const words = (s) => String(s || '').toLowerCase().split(/[\s,]+/).filter(Boolean);

function frontMatter(lines, errors) {
  const meta = {};
  if (lines[0]?.trim() !== '---') return { meta, start: 0 };
  let i = 1;
  for (; i < lines.length && lines[i].trim() !== '---'; i++) {
    const raw = lines[i];
    if (!raw.trim() || raw.trim().startsWith('#')) continue;
    const m = raw.match(/^([A-Za-z]+)\s*:\s*(.*)$/);
    if (!m) {
      errors.push(`line ${i + 1}: front matter needs "key: value", found "${raw.trim().slice(0, 40)}"`);
      continue;
    }
    const key = m[1].toLowerCase();
    if (!KEYS.includes(key)) {
      errors.push(`line ${i + 1}: unknown front matter key "${key}" (allowed: ${KEYS.join(', ')})`);
      continue;
    }
    let value = m[2].trim();
    if (key === 'cover') value = /^(true|yes|on)$/i.test(value) ? true : /^(false|no|off)$/i.test(value) ? false : value;
    else if (key === 'cast') value = parseCast(value, i + 1, errors);
    else value = unquote(value);
    meta[key] = value;
  }
  if (i >= lines.length) errors.push('front matter starts with --- but never closes; add a second --- line');
  return { meta, start: i + 1 };
}

function parseCast(value, line, errors) {
  const cast = {};
  for (const part of value.split(',')) {
    if (!part.trim()) continue;
    const m = part.match(/^\s*(.+?)\s*=\s*([A-Za-z-]+)\s*$/);
    if (!m) {
      errors.push(`line ${line}: cast entries look like "Name = cat"; found "${part.trim()}"`);
      continue;
    }
    cast[m[1]] = m[2].toLowerCase();
  }
  return cast;
}

/** Read the tags in a header or a line: modifiers go to `item`. Returns problems as text. */
function applyTags(item, tags, line, errors, what) {
  for (const w of words(tags)) {
    if (AT.has(w)) item.at = w;
    else if (PLACE.has(w)) item.place = w;
    else if (SIZES.has(w) && what === 'sfx') item.size = w;
    else if (what === 'say' && TYPES[w]) {
      if (w === 'off') item.off = true;
      else item.type = TYPES[w];
    } else errors.push(`line ${line}: unknown tag "${w}" (allowed here: ${allowedTags(what).join(', ')})`);
  }
}

function allowedTags(what) {
  if (what === 'sfx') return [...AT, ...PLACE, ...SIZES];
  if (what === 'caption') return [...AT, ...PLACE];
  return [...AT, ...PLACE, 'thought', 'shout', 'whisper', 'off'];
}

/**
 * Parse a script. Returns { doc, errors }. The doc can be incomplete when there
 * are errors; the caller must stop when errors is not empty.
 */
export function parseScript(source) {
  const errors = [];
  const text = String(source ?? '').replace(/^﻿/, '').replace(/\r\n?/g, '\n');
  const lines = text.split('\n');
  const { meta, start } = frontMatter(lines, errors);
  const doc = { ...meta, pages: [] };
  let page = null;
  let panel = null;
  let last = null;

  for (let n = start; n < lines.length; n++) {
    const raw = lines[n];
    const line = raw.trim();
    const no = n + 1;
    if (!line || /^<!--.*-->$/.test(line)) continue;
    let m;

    if ((m = line.match(/^#\s+(.+)$/)) && !page) {
      if (!doc.title) doc.title = unquote(m[1]);
      continue;
    }
    if ((m = line.match(/^##\s+(.*)$/))) {
      page = { label: m[1].trim().slice(0, 60), panels: [], line: no };
      doc.pages.push(page);
      panel = null;
      last = null;
      continue;
    }
    if ((m = line.match(/^###\s*(.*)$/))) {
      if (!page) {
        errors.push(`line ${no}: a panel needs a page first; add a "## Page 1" line above it`);
        continue;
      }
      panel = { items: [], line: no };
      const tags = m[1].match(/\[([^\]]*)\]/);
      if (tags) {
        for (const w of words(tags[1])) {
          if (PANEL_SIZES.includes(w)) (panel.size ??= []).push(w);
          else errors.push(`line ${no}: unknown panel size "${w}" (use: ${PANEL_SIZES.join(', ')})`);
        }
      }
      page.panels.push(panel);
      last = null;
      continue;
    }
    if (!page && (m = line.match(/^cast\s*:\s*(.*)$/i))) {
      doc.cast = { ...doc.cast, ...parseCast(m[1], no, errors) };
      continue;
    }
    if (!panel) {
      errors.push(`line ${no}: this line is outside a panel; start one with "### Panel 1"`);
      continue;
    }

    // Quote lines are captions.
    if ((m = line.match(/^>\s*(.*)$/))) {
      last = { type: 'caption', text: m[1].trim(), line: no };
      panel.items.push(last);
      continue;
    }
    if ((m = line.match(/^([^:\n]{1,40}?)\s*(?:\(([^)]*)\))?\s*:\s*(.*)$/))) {
      const key = m[1].trim().toLowerCase();
      const tags = m[2];
      const body = m[3].trim();
      if (key === 'scene') {
        const w = words(`${body} ${tags || ''}`.replace(/[()]/g, ' '));
        panel.scene = w[0];
        for (const t of w.slice(1)) {
          if (t === 'day' || t === 'night') panel.time = t;
          else errors.push(`line ${no}: unknown scene tag "${t}" (use day or night)`);
        }
        last = null;
      } else if (key === 'art') {
        panel.art = body;
        last = null;
      } else if (key === 'image') {
        panel.image = body;
        last = null;
      } else if (key === 'note') {
        last = { type: 'note', text: body, line: no };
        panel.items.push(last);
      } else if (key === 'caption') {
        last = { type: 'caption', text: body, line: no };
        applyTags(last, tags, no, errors, 'caption');
        panel.items.push(last);
      } else if (key === 'sfx') {
        last = { type: 'sfx', text: body, line: no };
        applyTags(last, tags, no, errors, 'sfx');
        panel.items.push(last);
      } else {
        last = { type: 'say', speaker: m[1].trim(), text: unquote(body), line: no };
        applyTags(last, tags, no, errors, 'say');
        panel.items.push(last);
      }
      continue;
    }
    // A line with no label continues the item above it.
    if (last && last.type !== 'note') {
      last.text = `${last.text} ${unquote(line)}`.trim();
      continue;
    }
    errors.push(`line ${no}: cannot read "${line.slice(0, 40)}". Write "Name: words", "Caption: words" or "SFX: WORD"`);
  }
  return { doc, errors };
}
