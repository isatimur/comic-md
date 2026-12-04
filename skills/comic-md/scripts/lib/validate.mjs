// Validate a comic document. Zero dependencies: this mirrors schema/comic-md.schema.json,
// and test/engine.test.mjs keeps the two in step.

import { THEME_IDS } from '../themes/index.mjs';
import { PAPER_IDS } from './papers.mjs';
import { SCENE_IDS, FIGURE_KINDS } from './scenes.mjs';
import { SIZE_TAGS } from './layout.mjs';
import { charCount } from './text.mjs';

export const LIMITS = { title: 120, credit: 120, label: 60, art: 240, text: 240, speaker: 40 };
export const REQUIRED = ['title', 'pages'];
export const MAX_PAGES = 60;
export const MAX_PANELS = 6;
export const MAX_ITEMS = 12;
export const ITEM_TYPES = ['say', 'thought', 'shout', 'whisper', 'caption', 'sfx', 'note'];
export const IMAGE_EXT = /\.(png|jpe?g|gif|webp|svg)$/i;
const FIELDS = ['$schema', 'title', 'credit', 'theme', 'paper', 'lang', 'read', 'mode', 'cover', 'coverScene', 'cast', 'pages'];
const PAGE_FIELDS = ['label', 'panels', 'line'];
const PANEL_FIELDS = ['size', 'scene', 'time', 'art', 'image', 'items', 'line'];
const ITEM_FIELDS = ['type', 'speaker', 'text', 'at', 'place', 'size', 'off', 'line'];
const SPEECH = ['say', 'thought', 'shout', 'whisper'];
const LANG = /^[A-Za-z]{2,3}(-[A-Za-z0-9]{2,8})*$/;
const LONG_TEXT = 150;

const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);

/** Check a document. Returns { errors, warnings }; errors block rendering. */
export function validate(doc) {
  const errors = [];
  const warnings = [];
  if (!isObj(doc)) return { errors: ['the file must hold one JSON object'], warnings };
  for (const key of Object.keys(doc)) {
    if (!FIELDS.includes(key)) errors.push(`unknown field "${key}" (allowed: ${FIELDS.slice(1).join(', ')})`);
  }
  if (typeof doc.title !== 'string' || doc.title.trim() === '') errors.push('"title" is required and must be non-empty text');
  for (const key of ['$schema', 'credit', 'theme', 'paper', 'lang', 'read', 'mode', 'coverScene']) {
    if (doc[key] !== undefined && typeof doc[key] !== 'string') errors.push(`"${key}" must be text`);
  }
  for (const key of ['title', 'credit']) {
    if (typeof doc[key] === 'string' && charCount(doc[key]) > LIMITS[key]) errors.push(`"${key}" has ${charCount(doc[key])} characters; the limit is ${LIMITS[key]}`);
  }
  if (typeof doc.theme === 'string' && !THEME_IDS.includes(doc.theme)) errors.push(`"theme" is "${doc.theme}"; use one of: ${THEME_IDS.join(', ')}`);
  if (typeof doc.paper === 'string' && !PAPER_IDS.includes(doc.paper)) errors.push(`"paper" is "${doc.paper}"; use one of: ${PAPER_IDS.join(', ')}`);
  if (typeof doc.lang === 'string' && !LANG.test(doc.lang)) errors.push(`"lang" is "${doc.lang}"; use a language tag such as "en", "ja" or "ar"`);
  if (typeof doc.read === 'string' && !['ltr', 'rtl'].includes(doc.read)) errors.push(`"read" is "${doc.read}"; use ltr (left to right) or rtl (right to left, as manga)`);
  if (typeof doc.mode === 'string' && !['pages', 'strip'].includes(doc.mode)) errors.push(`"mode" is "${doc.mode}"; use pages or strip`);
  if (doc.cover !== undefined && typeof doc.cover !== 'boolean') errors.push('"cover" must be true or false');
  if (typeof doc.coverScene === 'string' && !SCENE_IDS.includes(doc.coverScene)) errors.push(`"coverScene" is "${doc.coverScene}"; use one of: ${SCENE_IDS.join(', ')}`);
  if (doc.cast !== undefined) {
    if (!isObj(doc.cast)) errors.push('"cast" must be an object such as {"Biscuit": "cat"}');
    else {
      for (const [name, kind] of Object.entries(doc.cast)) {
        if (charCount(name) > LIMITS.speaker) errors.push(`cast name "${name.slice(0, 20)}..." is longer than ${LIMITS.speaker} characters`);
        if (!FIGURE_KINDS.includes(kind)) errors.push(`cast "${name}" is "${kind}"; use one of: ${FIGURE_KINDS.join(', ')}`);
      }
    }
  }

  if (!Array.isArray(doc.pages) || doc.pages.length === 0) {
    errors.push('"pages" is required: list at least one page, each with panels');
    return { errors, warnings };
  }
  if (doc.pages.length > MAX_PAGES) errors.push(`"pages" has ${doc.pages.length} pages; the limit is ${MAX_PAGES}`);
  const strip = doc.mode === 'strip';
  doc.pages.forEach((page, pi) => {
    const where = `${strip ? 'strip' : 'page'} ${pi + 1}${isObj(page) && page.line ? ` (line ${page.line})` : ''}`;
    if (!isObj(page)) return void errors.push(`${where}: must be an object`);
    for (const key of Object.keys(page)) if (!PAGE_FIELDS.includes(key)) errors.push(`${where}: unknown field "${key}"`);
    if (page.label !== undefined && (typeof page.label !== 'string' || charCount(page.label) > LIMITS.label)) errors.push(`${where}: "label" must be text up to ${LIMITS.label} characters`);
    if (!Array.isArray(page.panels) || page.panels.length === 0) return void errors.push(`${where}: needs at least one panel ("### Panel 1" in a script)`);
    const max = MAX_PANELS;
    if (page.panels.length > max) errors.push(`${where}: has ${page.panels.length} panels; the limit is ${max}. Split it across two pages`);
    if (strip && page.panels.length !== 4) warnings.push(`${where}: a strip usually has 4 panels; this one has ${page.panels.length}`);
    page.panels.forEach((panel, ni) => {
      const at = `${where}, panel ${ni + 1}${isObj(panel) && panel.line ? ` (line ${panel.line})` : ''}`;
      if (!isObj(panel)) return void errors.push(`${at}: must be an object`);
      for (const key of Object.keys(panel)) if (!PANEL_FIELDS.includes(key)) errors.push(`${at}: unknown field "${key}"`);
      if (panel.size !== undefined) {
        if (!Array.isArray(panel.size) || panel.size.some((s) => !SIZE_TAGS.includes(s))) errors.push(`${at}: "size" must list tags from: ${SIZE_TAGS.join(', ')}`);
        else if (panel.size.includes('splash') && page.panels.length > 1) errors.push(`${at}: a splash panel fills the page, so it must be the only panel on it`);
        else if (strip && panel.size.length) warnings.push(`${at}: size tags are ignored in strip mode`);
      }
      if (panel.scene !== undefined && !SCENE_IDS.includes(panel.scene)) errors.push(`${at}: scene "${panel.scene}" is not known; use one of: ${SCENE_IDS.join(', ')}`);
      if (panel.time !== undefined && !['day', 'night'].includes(panel.time)) errors.push(`${at}: "time" must be day or night`);
      for (const key of ['art', 'image']) if (panel[key] !== undefined && typeof panel[key] !== 'string') errors.push(`${at}: "${key}" must be text`);
      if (typeof panel.art === 'string' && charCount(panel.art) > LIMITS.art) errors.push(`${at}: "art" is longer than ${LIMITS.art} characters`);
      if (typeof panel.image === 'string' && !IMAGE_EXT.test(panel.image)) errors.push(`${at}: image "${panel.image.slice(0, 60)}" must be a .png, .jpg, .gif, .webp or .svg file`);
      const items = panel.items ?? [];
      if (!Array.isArray(items)) return void errors.push(`${at}: "items" must be a list`);
      if (items.length > MAX_ITEMS) errors.push(`${at}: has ${items.length} lines of lettering; the limit is ${MAX_ITEMS}. Split the panel`);
      const speakers = new Set();
      let spoken = 0;
      items.forEach((it, ii) => {
        const w = `${at}, item ${ii + 1}${isObj(it) && it.line ? ` (line ${it.line})` : ''}`;
        if (!isObj(it)) return void errors.push(`${w}: must be an object`);
        for (const key of Object.keys(it)) if (!ITEM_FIELDS.includes(key)) errors.push(`${w}: unknown field "${key}"`);
        if (!ITEM_TYPES.includes(it.type)) return void errors.push(`${w}: "type" is "${it.type}"; use one of: ${ITEM_TYPES.join(', ')}`);
        if (typeof it.text !== 'string' || it.text.trim() === '') errors.push(`${w}: "text" is required and must be non-empty`);
        else if (charCount(it.text) > LIMITS.text) errors.push(`${w}: "text" has ${charCount(it.text)} characters; the limit is ${LIMITS.text}. Split it into two balloons`);
        else if (charCount(it.text) > LONG_TEXT && it.type !== 'note') warnings.push(`${w}: ${charCount(it.text)} characters is a lot for one balloon; the type will shrink`);
        if (SPEECH.includes(it.type)) {
          if (typeof it.speaker !== 'string' || it.speaker.trim() === '') errors.push(`${w}: a ${it.type} balloon needs a "speaker"`);
          else {
            if (charCount(it.speaker) > LIMITS.speaker) errors.push(`${w}: "speaker" is longer than ${LIMITS.speaker} characters`);
            if (!it.off) speakers.add(it.speaker);
          }
          spoken++;
        } else if (it.speaker !== undefined) errors.push(`${w}: only speech balloons take a "speaker"`);
        if (it.at !== undefined && !['left', 'center', 'right'].includes(it.at)) errors.push(`${w}: "at" must be left, center or right`);
        if (it.place !== undefined && !['top', 'middle', 'bottom'].includes(it.place)) errors.push(`${w}: "place" must be top, middle or bottom`);
        if (it.size !== undefined && (it.type !== 'sfx' || !['big', 'small'].includes(it.size))) errors.push(`${w}: "size" is only for sfx, and must be big or small`);
        if (it.off !== undefined && typeof it.off !== 'boolean') errors.push(`${w}: "off" must be true or false`);
      });
      if (speakers.size > 4) warnings.push(`${at}: ${speakers.size} speakers in one panel is crowded; four is the most that reads well`);
      if (spoken > 5) warnings.push(`${at}: ${spoken} balloons in one panel is a lot; consider two panels`);
    });
  });
  return { errors, warnings };
}
