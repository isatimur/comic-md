// Indie webcomic: soft pastel colour, rounded panels with a gentle shadow,
// friendly handwritten lettering. Made for a screen first, and prints well.

const INK = '#3a3550';
const PAPER = '#fdf6ee';

export default {
  id: 'pastel',
  label: 'Indie webcomic pastel',
  mood: 'Soft pastels, rounded panels, friendly handwriting. A webcomic that also prints well.',
  fonts: ['Itim', 'Fredoka:wght@400;500;600;700'],
  fs: 3.4, lh: 1.2, charW: 0.9, caps: false, capFs: 0.88, capW: 0.9, capCaps: false,
  safe: 2.9, sw: 0.38, balloonFill: '#ffffff', tilt: 5, sfxW: 0.98, sfxScale: 1, titleW: 1.0,
  gutter: 4.4, margin: 10, splits: [0.5, 0.58, 0.44],
  tone: 'soft',
  defaultScenes: ['room', 'sky', 'plain', 'forest'],
  figure: { stroke: 0.35 },
  pal: {
    ink: INK, paper: PAPER, sky: '#bfe3f2', sky2: '#dff1f7', wall: '#ffe0d2', wall2: '#f5c6b9', floor: '#cdbfe8', floor2: '#b3a3dc',
    accent: '#ff8fa3', accent2: '#79cdb3', light: '#fffdf6', dark: '#5b5678', glass: '#d3edf6', hair: '#5b4a6e',
    fig: ['#ff9eb5', '#7fc8e8', '#ffc66e', '#a99be0', '#86d3a5'],
  },
  css: `
.theme-pastel{background:${PAPER};background-image:linear-gradient(180deg,#fff7ee 0%,#fdeee9 100%);color:${INK}}
.theme-pastel .panel{border-radius:3mm;box-shadow:0 .8mm 2.6mm rgba(90,70,120,.18)}
.theme-pastel .panel::after{content:"";position:absolute;left:0;top:0;right:0;bottom:0;border:.5mm solid ${INK};border-radius:3mm;pointer-events:none}
.theme-pastel .bt{font-family:"Itim","Comic Sans MS","Noto Sans Arabic","Noto Sans Hebrew","Noto Sans JP",sans-serif;line-height:1.2;color:${INK}}
.theme-pastel .bt b{font-weight:400;font-size:1.12em;-webkit-text-stroke:.1mm ${INK}}
.theme-pastel .bt i{font-style:italic}
.theme-pastel .t-whisper>span{font-size:.9em;opacity:.85}
.theme-pastel .t-shout>span{-webkit-text-stroke:.08mm ${INK}}
.theme-pastel .cap{background:#fffaf0;border:.4mm solid ${INK};border-radius:1.6mm;box-shadow:.5mm .6mm 0 rgba(58,53,80,.25);font-family:"Itim","Comic Sans MS","Noto Sans JP",sans-serif;line-height:1.2;color:${INK}}
.theme-pastel .sfx{font-family:"Fredoka","Itim","Noto Sans JP",sans-serif;font-weight:700;color:#ff7a93;letter-spacing:.02em;text-shadow:-.35mm -.35mm 0 #fff,.35mm -.35mm 0 #fff,-.35mm .35mm 0 #fff,.35mm .35mm 0 #fff,0 .7mm 0 ${INK},.5mm .8mm 0 ${INK}}
.theme-pastel .folio{font-family:"Itim",sans-serif;color:${INK};opacity:.7}
.theme-pastel .cv-title{font-family:"Fredoka","Itim","Noto Sans JP",sans-serif;font-weight:700;line-height:1.02;color:#fffdf6;text-shadow:-.6mm -.6mm 0 ${INK},.6mm -.6mm 0 ${INK},-.6mm .6mm 0 ${INK},.6mm .6mm 0 ${INK},0 1.1mm 0 ${INK},1.2mm 1.3mm 0 #ff8fa3}
.theme-pastel .cv-credit{display:inline-block;margin-top:3mm;padding:1.1mm 3mm;background:#fffaf0;border:.4mm solid ${INK};border-radius:2mm;font-family:"Itim",sans-serif;color:${INK}}
.theme-pastel .strip-head .cv-title{color:${INK};text-shadow:.45mm .55mm 0 #ffb7c5}
.theme-pastel .strip-head .cv-credit{margin-top:1.4mm;padding:.4mm 0;border:none;background:none}
`,
};
