// Manga: black ink on white paper, fine screentone dots, speed lines, crisp
// thin frames and round-gothic lettering. Set `read: rtl` for right-to-left.

const INK = '#111111';
const PAPER = '#fdfcf8';

export default {
  id: 'manga',
  label: 'Manga screentone',
  mood: 'Ink and screentone: thin frames, speed lines, round gothic lettering. Reads right to left on request.',
  fonts: ['Zen+Maru+Gothic:wght@400;500;700', 'Dela+Gothic+One'],
  fs: 3.2, lh: 1.2, charW: 1.02, caps: false, capFs: 0.88, capW: 1.02, capCaps: false,
  safe: 2.4, sw: 0.42, balloonFill: '#ffffff', tilt: 4, sfxW: 1.02, sfxScale: 1, titleW: 1.0,
  gutter: 2.7, margin: 8, splits: [0.55, 0.42, 0.5, 0.6],
  tone: 'screen',
  defaultScenes: ['plain', 'sky', 'room', 'street'],
  figure: { stroke: 0.45 },
  pal: {
    ink: INK, paper: PAPER, sky: '#f4f4f1', sky2: '#dcdcd8', wall: '#e8e8e4', wall2: '#cdcdc8', floor: '#bdbdb8', floor2: '#9a9a96',
    accent: '#7c7c78', accent2: '#4a4a47', light: '#ffffff', dark: '#222222', glass: '#d4d4d0', hair: '#111111',
    fig: ['#2b2b2b', '#ffffff', '#8c8c88', '#555552', '#d9d9d5'],
  },
  css: `
.theme-manga{background:${PAPER};color:${INK}}
.theme-manga .panel{background:#fff}
.theme-manga .panel::after{content:"";position:absolute;left:0;top:0;right:0;bottom:0;border:.4mm solid ${INK};pointer-events:none}
.theme-manga .bt{font-family:"Zen Maru Gothic","Hiragino Maru Gothic ProN","Noto Sans JP","Noto Sans Arabic","Noto Sans Hebrew",sans-serif;font-weight:500;line-height:1.2;color:${INK}}
.theme-manga .bt b{font-weight:700;font-size:1.12em}
.theme-manga .bt i{font-style:italic}
.theme-manga .t-shout>span{font-weight:700}
.theme-manga .t-whisper>span{font-size:.9em}
.theme-manga .cap{background:#fff;border:.3mm solid ${INK};font-family:"Zen Maru Gothic","Hiragino Maru Gothic ProN","Noto Sans JP",sans-serif;font-weight:500;line-height:1.2;color:${INK}}
.theme-manga .sfx{font-family:"Dela Gothic One","Zen Maru Gothic","Noto Sans JP",sans-serif;color:#fff;letter-spacing:.02em;text-shadow:-.45mm -.45mm 0 ${INK},.45mm -.45mm 0 ${INK},-.45mm .45mm 0 ${INK},.45mm .45mm 0 ${INK},0 .6mm 0 ${INK},0 -.6mm 0 ${INK},.6mm 0 0 ${INK},-.6mm 0 0 ${INK}}
.theme-manga .folio{font-family:"Zen Maru Gothic",sans-serif;font-weight:500;color:${INK}}
.theme-manga .cv-title{font-family:"Dela Gothic One","Zen Maru Gothic","Noto Sans JP",sans-serif;line-height:1.02;color:#fff;letter-spacing:.01em;text-shadow:-.8mm -.8mm 0 ${INK},.8mm -.8mm 0 ${INK},-.8mm .8mm 0 ${INK},.8mm .8mm 0 ${INK},0 1.2mm 0 ${INK},0 -1.2mm 0 ${INK},1.2mm 0 0 ${INK},-1.2mm 0 0 ${INK}}
.theme-manga .cv-credit{display:inline-block;margin-top:3mm;padding:1mm 2.6mm;background:#fff;border:.35mm solid ${INK};font-family:"Zen Maru Gothic","Noto Sans JP",sans-serif;font-weight:500;color:${INK}}
.theme-manga .strip-head .cv-title{color:${INK};text-shadow:none}
.theme-manga .strip-head .cv-credit{margin-top:1.4mm;padding:.5mm 1.8mm;border:none;background:none;padding-left:0}
`,
};
