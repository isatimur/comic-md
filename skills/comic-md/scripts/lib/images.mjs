// Panel images. A script may name a local picture: "Image: art/cat.png".
// The engine reads it next to the script and embeds it as a data URL, so the
// HTML stays one self-contained file. Only picture files are read.

import fs from 'node:fs';
import path from 'node:path';

const MIME = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp', svg: 'image/svg+xml' };
export const MAX_IMAGE_BYTES = 6 * 1024 * 1024;

/** Return a copy of the document with `imageData` set on every panel that names an image. */
export function loadImages(doc, baseDir) {
  const copy = JSON.parse(JSON.stringify(doc));
  const problems = [];
  copy.pages.forEach((page, pi) => {
    page.panels.forEach((panel, ni) => {
      if (!panel.image) return;
      const where = `page ${pi + 1}, panel ${ni + 1}`;
      const file = path.resolve(baseDir, panel.image);
      let buf;
      try {
        buf = fs.readFileSync(file);
      } catch {
        problems.push(`${where}: image "${panel.image}" not found (looked for ${file}). Put the picture next to the script.`);
        return;
      }
      if (buf.length > MAX_IMAGE_BYTES) {
        problems.push(`${where}: image "${panel.image}" is ${(buf.length / 1048576).toFixed(1)} MB; the limit is ${MAX_IMAGE_BYTES / 1048576} MB`);
        return;
      }
      const ext = path.extname(file).slice(1).toLowerCase();
      panel.imageData = `data:${MIME[ext]};base64,${buf.toString('base64')}`;
    });
  });
  return { doc: copy, problems };
}
