// Export a lettering script: the plain list of words a letterer needs, page
// by page, with numbered balloons. This is the file you hand to a human artist
// or letterer; it carries no layout.

const LABEL = { say: '', thought: ' (thought)', shout: ' (shout)', whisper: ' (whisper)' };

/** Build the lettering script as text. */
export function letteringScript(doc, { read } = {}) {
  const strip = doc.mode === 'strip';
  const order = (read || doc.read) === 'rtl' ? 'right to left (manga)' : 'left to right';
  const out = [];
  out.push(`LETTERING SCRIPT: ${doc.title}`);
  if (doc.credit) out.push(doc.credit);
  out.push(`Reading order: ${order}. ${strip ? 'Four-panel strip.' : 'Pages.'}`);
  const cast = Object.entries(doc.cast || {});
  if (cast.length) out.push(`Cast: ${cast.map(([n, k]) => `${n} (${k})`).join(', ')}`);
  out.push('');
  doc.pages.forEach((page, pi) => {
    let n = 0;
    const count = page.panels.length;
    out.push(`${strip ? 'STRIP' : 'PAGE'} ${pi + 1}${page.label && !/^(page|strip)\s*\d*$/i.test(page.label) ? `: ${page.label}` : ''} (${count} panel${count === 1 ? '' : 's'})`);
    page.panels.forEach((panel, ni) => {
      const tags = (panel.size || []).length ? ` [${panel.size.join(', ')}]` : '';
      out.push('');
      out.push(`  Panel ${ni + 1}${tags}`);
      if (panel.scene) out.push(`  Scene: ${panel.scene}${panel.time ? `, ${panel.time}` : ''}`);
      if (panel.art) out.push(`  Art: ${panel.art}`);
      if (panel.image) out.push(`  Image: ${panel.image}`);
      for (const it of panel.items || []) {
        if (it.type === 'note') out.push(`  Note: ${it.text}`);
        else if (it.type === 'caption') out.push(`  ${++n}. CAPTION: ${it.text}`);
        else if (it.type === 'sfx') out.push(`  ${++n}. SFX: ${it.text}`);
        else out.push(`  ${++n}. ${String(it.speaker).toUpperCase()}${it.off ? ' (off-panel)' : ''}${LABEL[it.type] || ''}: ${it.text}`);
      }
    });
    out.push('');
  });
  return out.join('\n').replace(/\n+$/, '\n');
}
