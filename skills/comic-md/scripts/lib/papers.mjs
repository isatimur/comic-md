// Page sizes in millimetres, portrait. Strip mode turns the page sideways.

export const PAPERS = {
  a4: { w: 210, h: 297, label: 'A4' },
  letter: { w: 215.9, h: 279.4, label: 'US Letter' },
  comic: { w: 168, h: 258, label: 'US comic book (6.625 x 10.25 in)' },
};
export const PAPER_IDS = Object.keys(PAPERS);
export const DEFAULT_PAPER = 'a4';
