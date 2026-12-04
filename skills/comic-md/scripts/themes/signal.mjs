// Signal: a Swiss poster card. Heavy condensed grotesk title, serif body,
// one signal-orange block and a thick black bar.

const INK = '#111111';
const SIGNAL = '#ff4f14';

export default {
  id: 'signal',
  label: 'Signal poster',
  mood: 'Swiss poster: loud condensed headline, calm serif text, one orange block.',
  fonts: ['Archivo:wdth,wght@62..125,400..900', 'Source+Serif+4:ital,opsz,wght@0,8..60,400;1,8..60,400'],
  css: `
.theme-signal{background:#ffffff;color:${INK};font-family:"Source Serif 4","Iowan Old Style",Georgia,"Noto Naskh Arabic","Noto Serif JP",serif;
  padding:calc(var(--k)*7mm) calc(var(--k)*7mm) calc(var(--k)*6mm);border-top:calc(var(--k)*3.2mm) solid ${INK}}
.theme-signal .card-kicker{display:inline-block;background:${SIGNAL};color:#fff;font-family:"Archivo","Helvetica Neue",Arial,sans-serif;font-weight:700;font-size:.78em;letter-spacing:.08em;text-transform:uppercase;padding:.35em .6em .3em;margin-bottom:.8em}
.theme-signal .card-title{font-family:"Archivo","Helvetica Neue",Arial,"Noto Sans Arabic",sans-serif;font-stretch:70%;font-weight:850;font-size:2.5em;line-height:.94;letter-spacing:-.005em;word-spacing:.12em;text-transform:uppercase}
.theme-signal .card-body{margin-top:calc(var(--k)*4mm);padding-top:calc(var(--k)*3mm);border-top:.35mm solid ${INK};font-size:1.04em;line-height:1.42}
.theme-signal .card-body li::before{content:"";position:absolute;inset-inline-start:0;top:.48em;width:.42em;height:.42em;background:${SIGNAL}}
.theme-signal .card-foot{margin-top:calc(var(--k)*3mm);padding-top:calc(var(--k)*2mm);border-top:.35mm solid ${INK};font-family:"Archivo","Helvetica Neue",Arial,sans-serif;font-size:.74em;font-weight:600;letter-spacing:.08em;text-transform:uppercase}
`,
};
