// Golden Age: a 1950s four-colour newsstand comic. Warm newsprint, halftone
// dots, thick black frames, hand-lettered capitals, a yellow caption box.

const INK = '#1a1210';
const PAPER = '#f4e4b8';

export default {
  id: 'goldenage',
  label: 'Golden age',
  mood: 'Newsstand comic: newsprint, halftone dots, thick frames, hand-lettered capitals.',
  fonts: ['Patrick+Hand', 'Bangers'],
  fs: 3.5, lh: 1.14, charW: 0.82, caps: true, capFs: 0.86, capW: 0.82, capCaps: true,
  safe: 2.6, sw: 0.55, balloonFill: '#fffdf2', tilt: 6, sfxW: 0.8, sfxScale: 1.05, titleW: 0.78,
  gutter: 3.4, margin: 9, splits: [0.5, 0.57, 0.44, 0.52],
  tone: 'halftone',
  defaultScenes: ['sky', 'plain', 'city', 'room'],
  figure: { stroke: 0.5 },
  pal: {
    ink: INK, paper: PAPER, sky: '#6ec3d6', sky2: '#b4e2e8', wall: '#f0c24b', wall2: '#e2902f', floor: '#cf4a33', floor2: '#8f2a24',
    accent: '#d6282b', accent2: '#2a63a8', light: '#fff6d8', dark: '#2b2a4a', glass: '#8ccfe0', hair: '#2a1a12',
    fig: ['#d6282b', '#27579c', '#2f8f5a', '#7a3b8c', '#e98a1b'],
  },
  css: `
.theme-goldenage{background-color:${PAPER};background-image:radial-gradient(circle at center,rgba(170,110,55,.2) .3mm,transparent .34mm);background-size:1.55mm 1.55mm;color:${INK}}
.theme-goldenage .panel::after{content:"";position:absolute;left:0;top:0;right:0;bottom:0;border:.95mm solid ${INK};pointer-events:none}
.theme-goldenage .bt{font-family:"Patrick Hand","Comic Sans MS","Noto Sans Arabic","Noto Sans Hebrew","Noto Sans JP",sans-serif;text-transform:uppercase;letter-spacing:.012em;line-height:1.14;color:${INK};font-weight:400}
.theme-goldenage .bt b{font-weight:400;font-size:1.14em;letter-spacing:.03em;-webkit-text-stroke:.14mm ${INK}}
.theme-goldenage .bt i{font-style:normal;text-decoration:underline;text-decoration-thickness:.2mm}
.theme-goldenage .t-whisper>span{font-size:.9em}
.theme-goldenage .t-shout>span{letter-spacing:.04em;-webkit-text-stroke:.12mm ${INK}}
.theme-goldenage .t-thought{font-style:italic}
.theme-goldenage .cap{background:#ffe36b;border:.5mm solid ${INK};box-shadow:.7mm .7mm 0 ${INK};font-family:"Patrick Hand","Comic Sans MS","Noto Sans Arabic","Noto Sans Hebrew","Noto Sans JP",sans-serif;text-transform:uppercase;letter-spacing:.02em;line-height:1.14;color:${INK}}
.theme-goldenage .sfx{font-family:"Bangers","Impact","Noto Sans JP",sans-serif;text-transform:uppercase;letter-spacing:.04em;color:#e83a2c;text-shadow:-.4mm -.4mm 0 ${INK},.4mm -.4mm 0 ${INK},-.4mm .4mm 0 ${INK},.4mm .4mm 0 ${INK},0 .55mm 0 ${INK},.75mm .85mm 0 ${INK}}
.theme-goldenage .folio{font-family:"Bangers","Impact",sans-serif;color:${INK};letter-spacing:.06em}
.theme-goldenage .cv-title{font-family:"Bangers","Impact","Noto Sans JP",sans-serif;text-transform:uppercase;letter-spacing:.035em;line-height:.98;color:#ffd21f;text-shadow:-.7mm -.7mm 0 ${INK},.7mm -.7mm 0 ${INK},-.7mm .7mm 0 ${INK},.7mm .7mm 0 ${INK},0 1.1mm 0 ${INK},1.1mm 1.4mm 0 #d6282b,1.5mm 1.8mm 0 ${INK}}
.theme-goldenage .cv-credit{display:inline-block;margin-top:3mm;padding:1.2mm 2.6mm;background:#ffe36b;border:.5mm solid ${INK};box-shadow:.7mm .7mm 0 ${INK};font-family:"Patrick Hand","Comic Sans MS",sans-serif;text-transform:uppercase;letter-spacing:.04em;color:${INK}}
.theme-goldenage .strip-head .cv-title{color:#d6282b;text-shadow:.5mm .5mm 0 ${INK}}
.theme-goldenage .strip-head .cv-credit{margin-top:1.4mm;padding:.7mm 2mm}
`,
};
