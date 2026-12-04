#!/usr/bin/env node
// comic-md engine. Zero runtime dependencies. Node 20 or newer.
// The engine lives inside the skill folder, so a skill installed on its own
// (skills.sh or the plugin) carries the whole CLI.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseScript } from './lib/parse.mjs';
import { validate } from './lib/validate.mjs';
import { compose, renderPreview } from './lib/render.mjs';
import { letteringScript } from './lib/script.mjs';
import { loadImages } from './lib/images.mjs';
import { SCENES } from './lib/scenes.mjs';
import { PAPERS, PAPER_IDS, DEFAULT_PAPER } from './lib/papers.mjs';
import { THEMES, THEME_IDS, DEFAULT_THEME } from './themes/index.mjs';

export const VERSION = '0.1.0';

const HELP = `comic-md ${VERSION}: a comic script in Markdown to lettered pages

Usage:
  comic-md validate <script.md>
  comic-md render   <script.md> [--theme <id>] [--paper a4|letter|comic] [--read ltr|rtl] [--out comic.html]
  comic-md preview  <script.md> [--themes a,b,c] [--paper a4|letter|comic] [--out previews.html]
  comic-md script   <script.md> [--out lettering.txt]
  comic-md pdf      <comic.html> [--out comic.pdf]      (needs Playwright)
  comic-md themes
  comic-md scenes
  comic-md help | --version

The input is a Markdown script (.md) or the same document as JSON (.json).
Themes: ${THEME_IDS.join(', ')} (default ${DEFAULT_THEME})
Paper:  ${PAPER_IDS.join(', ')} (default ${DEFAULT_PAPER})
Options:
  --read rtl      Read panels right to left, as manga.
  --no-webfonts   Do not link Google Fonts; use local fonts only.

Exit codes: 0 ok, 1 invalid input or failed command, 2 usage error.
`;

const FLAGS = new Set(['help', 'version', 'no-webfonts', 'json']);

export function parseArgs(argv) {
  const out = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '-h') out.help = true;
    else if (a === '-v') out.version = true;
    else if (a.startsWith('--')) {
      const eq = a.indexOf('=');
      const key = eq === -1 ? a.slice(2) : a.slice(2, eq);
      if (eq !== -1) out[key] = a.slice(eq + 1);
      else if (!FLAGS.has(key) && argv[i + 1] !== undefined && !argv[i + 1].startsWith('--')) out[key] = argv[++i];
      else out[key] = true;
    } else out._.push(a);
  }
  return out;
}

class UsageError extends Error {}

/** Read a script (.md) or a JSON document, and return the document. */
function readDoc(file) {
  if (!file) throw new UsageError('Missing the script file.');
  let text;
  try {
    text = fs.readFileSync(file, 'utf8');
  } catch (e) {
    throw new Error(`cannot read ${file}: ${e.code === 'ENOENT' ? 'no such file' : e.message}`);
  }
  if (text.charCodeAt(0) === 0xfeff) text = text.slice(1);
  if (/\.json$/i.test(file)) {
    try {
      return JSON.parse(text);
    } catch (e) {
      throw new Error(`${file} is not valid JSON: ${e.message}`);
    }
  }
  const { doc, errors } = parseScript(text);
  if (errors.length) throw new Error(`${file}: ${errors.length} problem${errors.length > 1 ? 's' : ''}\n${errors.map((e) => `  - ${e}`).join('\n')}`);
  return doc;
}

/** Validate, print warnings, load images, and throw with every error listed. */
function checked(file, { images = false } = {}) {
  let doc = readDoc(file);
  const { errors, warnings } = validate(doc);
  for (const w of warnings) process.stderr.write(`warning: ${w}\n`);
  if (errors.length) {
    throw new Error(`${file}: ${errors.length} problem${errors.length > 1 ? 's' : ''}\n${errors.map((e) => `  - ${e}`).join('\n')}`);
  }
  if (images) {
    const loaded = loadImages(doc, path.dirname(path.resolve(file)));
    if (loaded.problems.length) throw new Error(`${file}: ${loaded.problems.length} image problem${loaded.problems.length > 1 ? 's' : ''}\n${loaded.problems.map((e) => `  - ${e}`).join('\n')}`);
    doc = loaded.doc;
  }
  return doc;
}

function write(out, content) {
  fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
  fs.writeFileSync(out, content);
}

/** The output path next to the input: story.md -> story.html. */
const nextTo = (file, suffix) => path.join(path.dirname(file), path.basename(file).replace(/\.(md|markdown|json)$/i, '') + suffix);

function option(value, allowed, name) {
  if (value === undefined) return undefined;
  if (value === true || !allowed.includes(value)) throw new UsageError(`--${name} needs one of: ${allowed.join(', ')}`);
  return value;
}

export async function run(argv = process.argv.slice(2)) {
  const args = parseArgs(argv);
  const [cmd, file] = args._;
  if (args.version || cmd === 'version') return void process.stdout.write(`${VERSION}\n`);
  if (!cmd || args.help || cmd === 'help') return void process.stdout.write(HELP);
  const webfonts = !args['no-webfonts'];
  switch (cmd) {
    case 'validate': {
      const doc = checked(file);
      const { warnings } = compose(doc, {});
      for (const w of warnings) process.stderr.write(`warning: ${w}\n`);
      const pages = doc.pages.length;
      const panels = doc.pages.reduce((n, p) => n + p.panels.length, 0);
      process.stdout.write(`ok: ${file} is valid (${pages} ${doc.mode === 'strip' ? 'strip' : 'page'}${pages === 1 ? '' : 's'}, ${panels} panels)\n`);
      return;
    }
    case 'render': {
      const doc = checked(file, { images: true });
      const theme = option(args.theme, THEME_IDS, 'theme');
      const paper = option(args.paper, PAPER_IDS, 'paper');
      const read = option(args.read, ['ltr', 'rtl'], 'read');
      const out = typeof args.out === 'string' ? args.out : nextTo(file, '.html');
      const result = compose(doc, { theme, paper, read, webfonts });
      for (const w of result.warnings) process.stderr.write(`warning: ${w}\n`);
      write(out, result.html);
      const m = result.model;
      process.stdout.write(`wrote ${out}: theme ${m.theme.id}, paper ${m.paper.label}, ${m.pages.length} sheet${m.pages.length === 1 ? '' : 's'}${m.rtl ? ', right to left' : ''}\n`);
      return;
    }
    case 'preview': {
      const doc = checked(file, { images: true });
      const themes = typeof args.themes === 'string' ? args.themes.split(',').map((s) => s.trim()).filter(Boolean) : THEME_IDS;
      for (const t of themes) option(t, THEME_IDS, 'themes');
      const paper = option(args.paper, PAPER_IDS, 'paper');
      const read = option(args.read, ['ltr', 'rtl'], 'read');
      const out = typeof args.out === 'string' ? args.out : nextTo(file, '-previews.html');
      write(out, renderPreview(doc, { themes, paper, read, webfonts }));
      process.stdout.write(`wrote ${out}: ${themes.length} theme preview${themes.length === 1 ? '' : 's'} (${themes.join(', ')})\n`);
      return;
    }
    case 'script': {
      const doc = checked(file);
      const read = option(args.read, ['ltr', 'rtl'], 'read');
      const out = typeof args.out === 'string' ? args.out : nextTo(file, '-lettering.txt');
      write(out, letteringScript(doc, { read }));
      process.stdout.write(`wrote ${out}: lettering script, ${doc.pages.length} ${doc.mode === 'strip' ? 'strip' : 'page'}${doc.pages.length === 1 ? '' : 's'}\n`);
      return;
    }
    case 'pdf': {
      if (!file) throw new UsageError('Missing the HTML file.');
      if (!fs.existsSync(file)) throw new Error(`cannot read ${file}: no such file`);
      const { htmlToPdf } = await import('./lib/pdf.mjs');
      const out = typeof args.out === 'string' ? args.out : file.replace(/\.html?$/i, '') + '.pdf';
      const { pages } = await htmlToPdf(file, out);
      process.stdout.write(`wrote ${out}: ${pages} page${pages === 1 ? '' : 's'}\n`);
      return;
    }
    case 'themes': {
      if (args.json) {
        const list = THEME_IDS.map((id) => ({ id, label: THEMES[id].label, mood: THEMES[id].mood }));
        process.stdout.write(JSON.stringify(list, null, 2) + '\n');
      } else {
        for (const id of THEME_IDS) process.stdout.write(`${id.padEnd(10)} ${THEMES[id].label}: ${THEMES[id].mood}\n`);
      }
      return;
    }
    case 'scenes': {
      for (const [id, text] of Object.entries(SCENES)) process.stdout.write(`${id.padEnd(10)} ${text}\n`);
      process.stdout.write(`\nPapers: ${PAPER_IDS.map((id) => `${id} (${PAPERS[id].label})`).join(', ')}\n`);
      return;
    }
    default:
      throw new UsageError(`Unknown command "${cmd}".`);
  }
}

/** Run the CLI and turn errors into exit codes. */
export async function main(argv) {
  process.stdout.on('error', (e) => {
    if (e.code === 'EPIPE') process.exit(0);
    throw e;
  });
  try {
    await run(argv);
  } catch (e) {
    if (e instanceof UsageError) {
      process.stderr.write(`${e.message}\n\n${HELP}`);
      process.exitCode = 2;
    } else {
      process.stderr.write(`error: ${e.message}\n`);
      process.exitCode = 1;
    }
  }
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main();
}
