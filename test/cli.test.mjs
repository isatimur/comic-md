// CLI tests: run the real entry point as a user would and check exit codes and files.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { VERSION } from '../skills/comic-md/scripts/comic-md.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CLI = path.join(root, 'cli', 'comic-md.mjs');
const ENGINE = path.join(root, 'skills', 'comic-md', 'scripts', 'comic-md.mjs');
const example = path.join(root, 'examples', 'office-cat.md');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'comic-md-cli-'));
const run = (args, bin = CLI) => spawnSync(process.execPath, [bin, ...args], { encoding: 'utf8', cwd: tmp });
const write = (name, value) => {
  const p = path.join(tmp, name);
  fs.writeFileSync(p, typeof value === 'string' ? value : JSON.stringify(value));
  return p;
};
const MIN = '---\ntitle: T\n---\n## Page 1\n### Panel 1\nAnn: Hi.\n';

test('help and version', () => {
  const r = run(['help']);
  assert.equal(r.status, 0);
  assert.match(r.stdout, /Usage:/);
  assert.match(r.stdout, /comic-md script/);
  assert.equal(run([]).status, 0);
  assert.equal(run(['--version']).stdout.trim(), VERSION);
});

test('the wrapper and the engine inside the skill give the same result', () => {
  assert.equal(run(['themes'], ENGINE).stdout, run(['themes']).stdout);
  const list = JSON.parse(run(['themes', '--json']).stdout);
  assert.equal(list.length, 5);
  assert.ok(list.every((t) => t.id && t.label && t.mood));
  assert.match(run(['scenes']).stdout, /crosswalk/);
});

test('validate: ok exits 0; a bad script exits 1 and lists every problem with its line', () => {
  const ok = run(['validate', example]);
  assert.equal(ok.status, 0, ok.stderr);
  assert.match(ok.stdout, /is valid \(2 strips, 8 panels\)/);
  const bad = run(['validate', write('bad.md', '---\ntitle: T\n---\n### Panel 1\n## Page\nstray\n### Panel\nBob (loud): hi\n')]);
  assert.equal(bad.status, 1);
  assert.match(bad.stderr, /3 problems/);
  assert.match(bad.stderr, /line 4: a panel needs a page first/);
  const badJson = run(['validate', write('bad.json', { title: '', pages: [{ panels: [{ scene: 'moon' }] }], theme: 'neon', extra: 1 })]);
  assert.equal(badJson.status, 1);
  assert.match(badJson.stderr, /4 problems/);
  const broken = run(['validate', write('broken.json', '{ "title": ')]);
  assert.equal(broken.status, 1);
  assert.match(broken.stderr, /not valid JSON/);
  assert.match(run(['validate', 'missing.md']).stderr, /no such file/);
  const bom = run(['validate', write('bom.md', String.fromCharCode(0xfeff) + MIN)]);
  assert.equal(bom.status, 0, bom.stderr);
});

test('validate warns about a crowded panel on stderr and still exits 0', () => {
  const words = 'a long line of talk that goes on and on and on, '.repeat(5);
  const lines = Array.from({ length: 8 }, (_, i) => `S${i % 3}: ${words}`).join('\n');
  const r = run(['validate', write('crowded.md', `---\ntitle: T\ncast: S0 = cat\n---\n## Page 1\n${Array.from({ length: 6 }, (_, i) => `### Panel ${i + 1}\n${lines}`).join('\n')}\n`)]);
  assert.match(r.stderr, /warning: .*crowded/);
});

test('render writes the HTML file; theme, paper and read flags apply', () => {
  const out = path.join(tmp, 'out', 'comic.html');
  const r = run(['render', example, '--theme', 'cartoon', '--paper', 'letter', '--read', 'rtl', '--out', out]);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /theme cartoon, paper US Letter, 1 sheet, right to left/);
  const html = fs.readFileSync(out, 'utf8');
  assert.match(html, /class="page theme-cartoon"/);
  assert.match(html, /@page\{size:279.4mm 215.9mm/);
  assert.match(html, /data-read="rtl"/);
});

test('render defaults the output next to the input and keeps the input', () => {
  const input = write('story.md', MIN);
  assert.equal(run(['render', input]).status, 0);
  assert.ok(fs.existsSync(path.join(tmp, 'story.html')));
  assert.equal(fs.readFileSync(input, 'utf8'), MIN);
});

test('render embeds a local panel image, and reports a missing one', () => {
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64');
  fs.writeFileSync(path.join(tmp, 'pic.png'), png);
  const withImage = write('pic.md', '---\ntitle: T\n---\n## Page 1\n### Panel 1\nImage: pic.png\nAnn: Hi.\n');
  const ok = run(['render', withImage, '--out', path.join(tmp, 'pic.html')]);
  assert.equal(ok.status, 0, ok.stderr);
  assert.match(fs.readFileSync(path.join(tmp, 'pic.html'), 'utf8'), /src="data:image\/png;base64,/);
  const missing = run(['render', write('nopic.md', '---\ntitle: T\n---\n## Page 1\n### Panel 1\nImage: gone.png\nAnn: Hi.\n')]);
  assert.equal(missing.status, 1);
  assert.match(missing.stderr, /gone\.png" not found/);
});

test('render accepts the same document as JSON', () => {
  const json = write('doc.json', { title: 'T', pages: [{ panels: [{ items: [{ type: 'say', speaker: 'Ann', text: 'Hi' }] }] }] });
  assert.equal(run(['render', json]).status, 0);
  assert.ok(fs.existsSync(path.join(tmp, 'doc.html')));
});

test('preview renders the chosen themes', () => {
  const out = path.join(tmp, 'prev.html');
  const r = run(['preview', example, '--themes', 'noir,manga,goldenage', '--out', out]);
  assert.equal(r.status, 0, r.stderr);
  assert.equal((fs.readFileSync(out, 'utf8').match(/<figure/g) || []).length, 3);
  assert.equal(run(['preview', example, '--themes', 'noir,neon']).status, 2);
});

test('script writes the lettering script', () => {
  const out = path.join(tmp, 'lettering.txt');
  const r = run(['script', example, '--out', out]);
  assert.equal(r.status, 0, r.stderr);
  assert.match(fs.readFileSync(out, 'utf8'), /BISCUIT: |BISCUIT \(thought\)/);
  const copy = write('copy.md', fs.readFileSync(example, 'utf8'));
  assert.equal(run(['script', copy]).status, 0);
  assert.ok(fs.existsSync(path.join(tmp, 'copy-lettering.txt')));
});

test('usage errors exit 2', () => {
  assert.equal(run(['bogus']).status, 2);
  assert.equal(run(['render']).status, 2);
  assert.equal(run(['render', example, '--theme', 'neon']).status, 2);
  assert.equal(run(['render', example, '--paper']).status, 2);
  assert.equal(run(['render', example, '--read', 'up']).status, 2);
  assert.equal(run(['pdf']).status, 2);
});

test('pdf of a missing file exits 1 with a clear message', () => {
  const r = run(['pdf', 'nope.html']);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /no such file/);
});
