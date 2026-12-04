// Kids' bold cartoon: saturated primaries, fat outlines, hard shadows,
// big round lettering. Loud, friendly and easy to read.

const INK = '#1b1b3a';

export default {
  id: 'cartoon',
  label: 'Kids’ bold cartoon',
  mood: 'Primary colours, fat outlines, hard shadows and big round lettering.',
  fonts: ['Baloo+2:wght@500;600;700;800', 'Luckiest+Guy'],
  fs: 3.6, lh: 1.14, charW: 0.98, caps: false, capFs: 0.88, capW: 0.98, capCaps: false,
  safe: 3.3, sw: 0.9, balloonFill: '#ffffff', tilt: 7, sfxW: 0.98, sfxScale: 1, titleW: 0.95,
  gutter: 4.6, margin: 10, splits: [0.5, 0.6, 0.42],
  tone: 'burst',
  defaultScenes: ['sky', 'forest', 'plain', 'room'],
  figure: { stroke: 0.9 },
  pal: {
    ink: INK, paper: '#fff3c4', sky: '#4cc3ff', sky2: '#a2e6ff', wall: '#ffd23f', wall2: '#ff9f1c', floor: '#3bb273', floor2: '#2a8c58',
    accent: '#ff4d6d', accent2: '#7b2ff7', light: '#ffffff', dark: '#26264a', glass: '#b9ecff', hair: '#4a2c1a',
    fig: ['#ff4d6d', '#7b2ff7', '#ffb703', '#06d6a0', '#118ab2'],
  },
  css: `
.theme-cartoon{background:#fff3c4;background-image:radial-gradient(circle at center,rgba(255,170,40,.28) .55mm,transparent .6mm);background-size:3.4mm 3.4mm;color:${INK}}
.theme-cartoon .panel{border-radius:3.2mm;box-shadow:1.5mm 1.5mm 0 ${INK}}
.theme-cartoon .panel::after{content:"";position:absolute;left:0;top:0;right:0;bottom:0;border:1.1mm solid ${INK};border-radius:3.2mm;pointer-events:none}
.theme-cartoon .bt{font-family:"Baloo 2","Comic Sans MS","Noto Sans Arabic","Noto Sans Hebrew","Noto Sans JP",sans-serif;font-weight:700;line-height:1.14;color:${INK}}
.theme-cartoon .bt b{font-weight:800;font-size:1.14em;color:#d6204a}
.theme-cartoon .bt i{font-style:italic}
.theme-cartoon .t-whisper>span{font-weight:600;font-size:.9em}
.theme-cartoon .t-shout>span{font-weight:800}
.theme-cartoon .cap{background:#fff;border:.9mm solid ${INK};border-radius:2.2mm;box-shadow:.9mm .9mm 0 ${INK};font-family:"Baloo 2","Comic Sans MS","Noto Sans JP",sans-serif;font-weight:700;line-height:1.14;color:${INK}}
.theme-cartoon .sfx{font-family:"Luckiest Guy","Baloo 2","Impact","Noto Sans JP",sans-serif;letter-spacing:.03em;color:#ffe14d;text-shadow:-.6mm -.6mm 0 ${INK},.6mm -.6mm 0 ${INK},-.6mm .6mm 0 ${INK},.6mm .6mm 0 ${INK},0 .9mm 0 ${INK},1.2mm 1.4mm 0 ${INK}}
.theme-cartoon .folio{font-family:"Luckiest Guy","Baloo 2",sans-serif;color:${INK};letter-spacing:.04em}
.theme-cartoon .cv-title{font-family:"Luckiest Guy","Baloo 2","Impact","Noto Sans JP",sans-serif;line-height:1;letter-spacing:.02em;color:#ffe14d;text-shadow:-.9mm -.9mm 0 ${INK},.9mm -.9mm 0 ${INK},-.9mm .9mm 0 ${INK},.9mm .9mm 0 ${INK},0 1.4mm 0 ${INK},1.5mm 1.8mm 0 #ff4d6d,1.9mm 2.2mm 0 ${INK}}
.theme-cartoon .cv-credit{display:inline-block;margin-top:3.4mm;padding:1.2mm 3.2mm;background:#fff;border:.9mm solid ${INK};border-radius:2.4mm;box-shadow:.9mm .9mm 0 ${INK};font-family:"Baloo 2",sans-serif;font-weight:700;color:${INK}}
.theme-cartoon .strip-head .cv-title{color:#ff4d6d;text-shadow:.45mm .55mm 0 ${INK}}
.theme-cartoon .strip-head .cv-credit{margin-top:1.4mm;padding:.5mm 2.2mm;box-shadow:.5mm .5mm 0 ${INK};border-width:.6mm}
`,
};
