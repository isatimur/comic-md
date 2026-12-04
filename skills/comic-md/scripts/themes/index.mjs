// Theme registry. To add a theme: copy a theme file, give it a new id,
// import it here, and add the id to the "theme" enum in both schema files.

import goldenage from './goldenage.mjs';
import manga from './manga.mjs';
import pastel from './pastel.mjs';
import noir from './noir.mjs';
import cartoon from './cartoon.mjs';

export const THEMES = Object.fromEntries([goldenage, manga, pastel, noir, cartoon].map((t) => [t.id, t]));
export const THEME_IDS = Object.keys(THEMES);
export const DEFAULT_THEME = 'pastel';
