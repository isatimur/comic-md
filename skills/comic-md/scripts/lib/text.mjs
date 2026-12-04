// Text helpers: HTML escaping, text direction, light inline markup, and
// width estimates for lettering. Every piece of user text goes through esc()
// before it reaches the page.

const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

/** Escape a value for HTML text and attribute positions. */
export function esc(value) {
  return String(value ?? '').replace(/[&<>"']/g, (c) => ESC[c]);
}

const RTL_CHAR = /[\p{Script=Arabic}\p{Script=Hebrew}\p{Script=Syriac}\p{Script=Thaana}\p{Script=Nko}\p{Script=Adlam}]/u;
const LETTER = /\p{L}/u;

/** Direction of the first strong letter: 'rtl', 'ltr', or 'auto' when there is none. */
export function textDir(text) {
  for (const ch of String(text ?? '')) {
    if (RTL_CHAR.test(ch)) return 'rtl';
    if (LETTER.test(ch)) return 'ltr';
  }
  return 'auto';
}

const RTL_LANGS = new Set(['ar', 'he', 'fa', 'ur', 'ps', 'sd', 'ug', 'yi', 'dv', 'ckb']);

/** Page direction for a BCP 47 language tag. */
export function langDir(lang) {
  return RTL_LANGS.has(String(lang ?? '').toLowerCase().split('-')[0]) ? 'rtl' : 'ltr';
}

/** Length in characters (code points), the way JSON Schema maxLength counts. */
export function charCount(text) {
  return [...String(text ?? '')].length;
}

/** Escape, then turn **bold** and *italic* into tags. Only these two tags can appear. */
export function inline(text) {
  return esc(text)
    .replace(/\*\*([^*\n]+?)\*\*/g, '<b>$1</b>')
    .replace(/(^|[^*])\*([^*\n]+?)\*(?!\*)/g, '$1<i>$2</i>');
}

/** The text without the ** and * markers. */
export function plain(text) {
  return String(text ?? '').replace(/\*\*([^*\n]+?)\*\*/g, '$1').replace(/(^|[^*])\*([^*\n]+?)\*(?!\*)/g, '$1$2');
}

const NARROW = new Set([...'iljtfI.,;:!\'|()[]`']);
const WIDE = new Set([...'mwMW@%&']);
const WIDE_CJK = /[ᄀ-ᇿ⺀-꓏가-힣豈-﫿︰-﹏＀-｠￠-￦\u{1f300}-\u{1faff}\u{20000}-\u{3ffff}]/u;
const COMPLEX = /[\p{Script=Arabic}\p{Script=Hebrew}\p{Script=Devanagari}\p{Script=Thai}\p{Script=Bengali}]/u;

/** Estimated width of one character, in em. Deliberately a little wide. */
function charEm(ch, caps) {
  if (ch === ' ') return 0.3;
  if (WIDE_CJK.test(ch)) return 1.02;
  if (COMPLEX.test(ch)) return 0.6;
  if (NARROW.has(ch)) return caps ? 0.42 : 0.36;
  if (WIDE.has(ch)) return caps ? 0.96 : 0.9;
  if (/\p{Lu}/u.test(ch) || (caps && /\p{L}/u.test(ch))) return 0.7;
  if (/\d/.test(ch)) return 0.6;
  return 0.56;
}

/** Estimated width of a string in em. `f` scales for the font; `caps` for upper-case lettering. */
export function widthEm(text, f = 1, caps = false) {
  let w = 0;
  for (const ch of String(text ?? '')) {
    // The font factor is for the theme's own Latin font. Fallback scripts use their own width.
    w += charEm(ch, caps) * (WIDE_CJK.test(ch) || COMPLEX.test(ch) ? Math.max(1, f) : f);
  }
  return w;
}

let segmenter;
function tokens(text) {
  segmenter ??= new Intl.Segmenter(undefined, { granularity: 'word' });
  const out = [];
  for (const { segment } of segmenter.segment(text)) {
    // Glue a space onto the word before it; break CJK between characters.
    if (/^\s+$/.test(segment) && out.length) out[out.length - 1] += segment;
    else out.push(segment);
  }
  return out;
}

/**
 * Greedy wrap by estimated width. Returns the lines and the widest line, in em.
 * A token wider than the line splits by character, as the browser does.
 */
export function wrap(text, maxEm, f = 1, caps = false) {
  const lines = [];
  let cur = '';
  let curW = 0;
  const push = () => {
    lines.push(cur.replace(/\s+$/, ''));
    cur = '';
    curW = 0;
  };
  for (const tok of tokens(String(text ?? '').replace(/\s+/g, ' ').trim())) {
    const w = widthEm(tok.replace(/\s+$/, ''), f, caps);
    const full = widthEm(tok, f, caps);
    if (curW + w <= maxEm || !cur) {
      if (w > maxEm) {
        for (const ch of tok) {
          const cw = widthEm(ch, f, caps);
          if (curW + cw > maxEm && cur) push();
          cur += ch;
          curW += cw;
        }
        continue;
      }
      cur += tok;
      curW += full;
    } else {
      push();
      cur = tok;
      curW = full;
    }
  }
  if (cur) push();
  if (!lines.length) lines.push('');
  const widest = Math.max(...lines.map((l) => widthEm(l, f, caps)));
  return { lines, widest };
}
