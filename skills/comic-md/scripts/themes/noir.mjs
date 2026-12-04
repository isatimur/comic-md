// Noir ink: a black page, white frames, heavy shadow, one red accent.
// Typewriter narration, condensed capitals in the balloons.

const INK = '#050506';
const BONE = '#f2eee2';

export default {
  id: 'noir',
  label: 'Noir ink',
  mood: 'Black page, white frames, heavy shadow and one red accent. Typewriter narration.',
  fonts: ['Barlow+Condensed:wght@500;600;700', 'Special+Elite', 'Anton'],
  fs: 3.7, lh: 1.08, charW: 0.7, caps: true, capFs: 0.86, capW: 1.04, capCaps: false,
  safe: 2.6, sw: 0.42, balloonFill: '#fbf9f1', tilt: 5, sfxW: 0.62, sfxScale: 1.1, titleW: 0.6,
  gutter: 3.0, margin: 8.5, splits: [0.5, 0.6, 0.42],
  tone: 'ink',
  defaultScenes: ['city', 'office', 'street', 'room'],
  figure: { stroke: 0.3, strokeColor: BONE, eyes: false },
  pal: {
    ink: INK, paper: '#0d0d10', sky: '#5c616d', sky2: '#80858f', wall: '#555a66', wall2: '#747a86', floor: '#2b2d34', floor2: '#1c1d23',
    accent: '#d7263d', accent2: '#c9c4b4', light: '#f2eee2', dark: '#0c0c10', glass: '#9aa0ab', hair: '#000000',
    fig: ['#0a0a0d', '#15161b', '#1e1f26'],
  },
  css: `
.theme-noir{background:#0d0d10;color:${BONE}}
.theme-noir .panel{background:#14151a}
.theme-noir .panel::after{content:"";position:absolute;left:0;top:0;right:0;bottom:0;border:.55mm solid ${BONE};pointer-events:none}
.theme-noir .bt{font-family:"Barlow Condensed","Arial Narrow","Noto Sans Arabic","Noto Sans Hebrew","Noto Sans JP",sans-serif;font-weight:600;text-transform:uppercase;letter-spacing:.03em;line-height:1.08;color:${INK}}
.theme-noir .bt b{font-weight:700;color:#b3122a}
.theme-noir .bt i{font-style:italic}
.theme-noir .t-whisper>span{font-weight:500;font-size:.92em}
.theme-noir .t-shout>span{font-weight:700}
.theme-noir .cap{background:${INK};border:.3mm solid ${BONE};border-inline-start:1.1mm solid #d7263d;font-family:"Special Elite","Courier New","Noto Sans JP",monospace;line-height:1.2;color:${BONE}}
.theme-noir .sfx{font-family:"Anton","Impact","Noto Sans JP",sans-serif;text-transform:uppercase;letter-spacing:.05em;color:#d7263d;text-shadow:-.4mm -.4mm 0 ${BONE},.4mm -.4mm 0 ${BONE},-.4mm .4mm 0 ${BONE},.4mm .4mm 0 ${BONE},.9mm .9mm 0 ${INK}}
.theme-noir .folio{font-family:"Special Elite","Courier New",monospace;color:${BONE};opacity:.75}
.theme-noir .cv-title{font-family:"Anton","Impact","Noto Sans JP",sans-serif;text-transform:uppercase;letter-spacing:.02em;line-height:1.02;color:${BONE};text-shadow:0 .9mm 0 ${INK},.9mm 1.2mm 0 #d7263d}
.theme-noir .cv-credit{display:inline-block;margin-top:3mm;padding:1mm 2.6mm;background:${INK};border:.3mm solid ${BONE};border-inline-start:1.1mm solid #d7263d;font-family:"Special Elite","Courier New",monospace;color:${BONE}}
.theme-noir .strip-head .cv-title{text-shadow:none}
.theme-noir .strip-head .cv-credit{margin-top:1.4mm;padding:.4mm 2mm}
`,
};
