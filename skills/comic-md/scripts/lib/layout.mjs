// Page layout: turn a list of panels into rectangles on the page.
// Pages use a two-column grid. A panel spans columns or rows by its size tag:
// wide (2 columns), tall (2 rows), big (both), splash (the whole page).
// Strips put 1 to 6 panels in a row.

export const SIZE_TAGS = ['wide', 'tall', 'big', 'splash', 'short'];

/** Columns, rows and height weight for a panel's size tags. */
export function spanOf(sizes = []) {
  const has = (t) => sizes.includes(t);
  const big = has('big') || has('splash');
  return {
    cs: big || has('wide') ? 2 : 1,
    rs: big || has('tall') ? 2 : 1,
    splash: has('splash'),
    weight: has('short') ? 0.62 : 1,
  };
}

/** How much lettering a panel holds, in characters. */
export const loadOf = (panel) => (panel.items || []).reduce((n, it) => n + (it.type === 'note' ? 0 : [...String(it.text || '')].length), 0);

/**
 * Place panels on a two-column grid, in reading order.
 * Returns [{ r, c, cs, rs }] and the row count. Free cells next to a panel are
 * absorbed so the page has no holes.
 */
export function place(panels) {
  const specs = panels.map((p) => spanOf(p.size));
  if (specs.some((s) => s.splash)) return { cells: [{ r: 0, c: 0, cs: 2, rs: 2, whole: true }], rows: 1, holes: 0 };
  const grid = [];
  const free = (r, c, cs, rs) => {
    for (let i = r; i < r + rs; i++) for (let j = c; j < c + cs; j++) if (grid[i]?.[j] !== undefined) return false;
    return true;
  };
  const cells = specs.map((s, idx) => {
    for (let r = 0; ; r++) {
      for (let c = 0; c <= 2 - s.cs; c++) {
        if (free(r, c, s.cs, s.rs)) {
          for (let i = r; i < r + s.rs; i++) for (let j = c; j < c + s.cs; j++) (grid[i] ??= [])[j] = idx;
          return { r, c, cs: s.cs, rs: s.rs };
        }
      }
    }
  });
  const rows = grid.length;
  let holes = 0;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < 2; c++) {
      if (grid[r]?.[c] !== undefined) continue;
      const left = c === 1 ? grid[r]?.[0] : undefined;
      const right = c === 0 ? grid[r]?.[1] : undefined;
      const above = r > 0 ? grid[r - 1]?.[c] : undefined;
      if (left !== undefined && cells[left].rs === 1 && cells[left].cs === 1) {
        cells[left].cs = 2;
        (grid[r] ??= [])[c] = left;
      } else if (right !== undefined && cells[right].rs === 1 && cells[right].cs === 1) {
        cells[right].cs = 2;
        cells[right].c = 0;
        (grid[r] ??= [])[c] = right;
      } else if (above !== undefined && cells[above].cs === 1 && cells[above].r + cells[above].rs - 1 === r - 1) {
        cells[above].rs += 1;
        (grid[r] ??= [])[c] = above;
      } else holes++;
    }
  }
  return { cells, rows, holes };
}

/**
 * Rectangles for the panels of one page.
 * content: { x, y, w, h }. opts: gutter, rtl, splits (left column share per row).
 */
export function pageRects(panels, content, { gutter, rtl = false, splits = [0.5] }) {
  const { cells, rows, holes } = place(panels);
  if (cells[0]?.whole) return { rects: [{ ...content, bleed: true }], holes: 0 };
  const specs = panels.map((p) => spanOf(p.size));
  const rowW = Array.from({ length: rows }, () => 0.9);
  cells.forEach((cell, i) => {
    const load = Math.min(0.5, loadOf(panels[i]) / 320);
    const w = specs[i].weight * (1 + load) * (cell.rs > 1 ? 1 : 1);
    for (let r = cell.r; r < cell.r + cell.rs; r++) rowW[r] = Math.max(rowW[r], w / (cell.rs > 1 ? 1 : 1));
  });
  const free = content.h - gutter * (rows - 1);
  const sum = rowW.reduce((a, b) => a + b, 0);
  const rowY = [];
  const rowH = [];
  let y = content.y;
  for (let r = 0; r < rows; r++) {
    rowH[r] = (free * rowW[r]) / sum;
    rowY[r] = y;
    y += rowH[r] + gutter;
  }
  const spans = cells.some((c) => c.rs > 1);
  const rects = cells.map((cell) => {
    const s = spans ? splits[0] : splits[cell.r % splits.length];
    const leftW = (content.w - gutter) * s;
    const rightW = content.w - gutter - leftW;
    let x;
    let w;
    if (cell.cs === 2) {
      x = content.x;
      w = content.w;
    } else if (cell.c === 0) {
      x = content.x;
      w = leftW;
    } else {
      x = content.x + leftW + gutter;
      w = rightW;
    }
    if (rtl) x = content.x + content.w - (x - content.x) - w;
    const top = rowY[cell.r];
    const bottom = rowY[cell.r + cell.rs - 1] + rowH[cell.r + cell.rs - 1];
    return { x, y: top, w, h: bottom - top };
  });
  return { rects, holes };
}

/** Rectangles for one strip: n panels in a row, filling the width. */
export function stripRects(n, content, { gutter, rtl = false, height }) {
  const w = (content.w - gutter * (n - 1)) / n;
  const rects = Array.from({ length: n }, (_, i) => ({ x: content.x + i * (w + gutter), y: content.y, w, h: height }));
  if (rtl) rects.reverse();
  return rects;
}
