// Ruled: a typewritten index card. Monospace type, pale blue rules, one red line.
// All sizes scale with --k (page width / 105 mm), so the card fills A6, A4 or Letter.

const INK = '#1d2433';
const RED = '#d64545';
const RULE = '#b7cde8';
const PAPER = '#fdfdfb';

export default {
  id: 'ruled',
  label: 'Ruled index card',
  mood: 'Typewriter type on a ruled index card. Quiet, handmade, practical.',
  fonts: ['Courier+Prime:ital,wght@0,400;0,700;1,400'],
  css: `
.theme-ruled{background-color:${PAPER};color:${INK};font-family:"Courier Prime","Courier New","Noto Naskh Arabic","Noto Sans JP",ui-monospace,monospace;
  padding:calc(var(--k)*8mm) calc(var(--k)*8mm) calc(var(--k)*6.5mm);
  background-image:repeating-linear-gradient(to bottom,transparent 0,transparent calc(var(--k)*6.2mm - .3mm),${RULE} calc(var(--k)*6.2mm - .3mm),${RULE} calc(var(--k)*6.2mm));
  background-position:0 calc(var(--k)*3mm)}
.theme-ruled .card-head{background:${PAPER};margin:calc(var(--k)*-8mm) calc(var(--k)*-8mm) 0;padding:calc(var(--k)*8mm) calc(var(--k)*8mm) calc(var(--k)*3mm);border-bottom:calc(var(--k)*.5mm) solid ${RED}}
.theme-ruled .card-kicker{font-size:.82em;letter-spacing:.14em;text-transform:uppercase;color:${RED};margin-bottom:.5em}
.theme-ruled .card-title{font-size:1.6em;line-height:1.12;font-weight:700;text-transform:uppercase;letter-spacing:.02em}
.theme-ruled .card-body{padding-top:calc(var(--k)*3.4mm);font-size:1.02em;line-height:1.55}
.theme-ruled .card-body li::before{content:"–";position:absolute;inset-inline-start:0}
.theme-ruled .card-foot{margin-top:calc(var(--k)*3mm);padding-top:calc(var(--k)*2mm);border-top:.3mm dashed ${INK};font-style:italic;font-size:.86em;background:${PAPER}}
`,
};
