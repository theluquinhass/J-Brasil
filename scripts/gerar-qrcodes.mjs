#!/usr/bin/env node
// Fase 6 — QR codes de /avaliar para impressão.
//
// Uso:  npm run qrcodes -- https://SEU-DOMINIO.com.br
//
// Gera em impressao/:
//   qr-avaliar.svg              QR code vetorial (para gráfica)
//   qr-avaliar.png              QR code 2000×2000 px
//   placa-balcao-a5.html/pdf    placa A5 para o balcão e a loja
//   adesivo-bomba-10cm.html/pdf adesivo 10×10 cm para as bombas
// O PDF só é gerado se o Google Chrome/Chromium estiver instalado.
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import QRCode from 'qrcode'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const outDir = join(root, 'impressao')

function fail(message) {
  console.error(`\n✖ ${message}\n\nUso: npm run qrcodes -- https://SEU-DOMINIO.com.br\n`)
  process.exit(1)
}

const input = process.argv[2] ?? process.env.SITE_URL
if (!input) fail('Informe a URL do site (o domínio final, não a URL de teste do Netlify).')
let site
try {
  site = new URL(input)
} catch {
  fail(`URL inválida: ${input}`)
}
if (site.protocol !== 'https:') fail('Use https:// — o QR code vai impresso e precisa apontar para o endereço seguro.')
if (/\.netlify\.app$/.test(site.hostname) && !process.argv.includes('--teste')) {
  fail('Isso parece a URL de teste do Netlify. Para imprimir, use o domínio final (ou passe --teste para uma prova).')
}

const target = new URL('/avaliar', site.origin).toString()
const shortLabel = `${site.hostname.replace(/^www\./, '')}/avaliar`

// Correção de erro "Q" (~25%): aguenta sujeira e desgaste nas bombas.
const qrOptions = { errorCorrectionLevel: 'Q', margin: 4, color: { dark: '#003d1c', light: '#ffffff' } }

mkdirSync(outDir, { recursive: true })
const svg = await QRCode.toString(target, { ...qrOptions, type: 'svg' })
writeFileSync(join(outDir, 'qr-avaliar.svg'), svg)
await QRCode.toFile(join(outDir, 'qr-avaliar.png'), target, { ...qrOptions, width: 2000 })

const font = (pkg, file) => readFileSync(join(root, 'node_modules', pkg, 'files', file)).toString('base64')
const archivo = font('@fontsource/archivo-black', 'archivo-black-latin-400-normal.woff2')
const inter = font('@fontsource-variable/inter', 'inter-latin-wght-normal.woff2')

const baseCss = `
  @font-face { font-family: 'Archivo Black'; src: url(data:font/woff2;base64,${archivo}) format('woff2'); }
  @font-face { font-family: 'Inter'; src: url(data:font/woff2;base64,${inter}) format('woff2'); font-weight: 100 900; }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body { background: #fff; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .display { font-family: 'Archivo Black', sans-serif; text-transform: uppercase; line-height: 1; }
  .y { color: #ffd400; }
  .qr svg { width: 100%; height: auto; display: block; }
`

function page({ title, size, body, css }) {
  return `<!doctype html>
<html lang="pt-BR"><head><meta charset="utf-8"><title>${title}</title>
<style>@page { size: ${size}; margin: 0; } ${baseCss} ${css}</style></head>
<body>${body}</body></html>`
}

const stars = '★★★★★'

const placa = page({
  title: 'Placa balcão A5 — Avalie o atendimento',
  size: '148mm 210mm',
  css: `
    .sheet { width: 148mm; height: 210mm; display: flex; flex-direction: column; font-family: 'Inter', sans-serif; color: #003d1c; overflow: hidden; }
    .top { background: #005427; color: #fff; padding: 10mm 10mm 8mm; position: relative; overflow: hidden; }
    .top::after { content: ''; position: absolute; right: -18mm; top: 0; width: 30mm; height: 100%; background: #ffd400; transform: skewX(-25deg); }
    .brand { font-size: 13mm; position: relative; z-index: 1; }
    .sub { font-size: 4.2mm; margin-top: 2mm; color: #d1f2de; position: relative; z-index: 1; letter-spacing: .3mm; }
    .main { flex: 1; padding: 8mm 10mm 6mm; display: flex; flex-direction: column; align-items: center; text-align: center; }
    .stars { color: #f2c200; font-size: 9mm; letter-spacing: 1.5mm; }
    h1 { font-size: 10.5mm; margin-top: 3mm; }
    .lead { font-size: 4.6mm; margin-top: 3mm; line-height: 1.35; }
    .qr { width: 78mm; margin-top: 5mm; border: 1.2mm solid #005427; border-radius: 4mm; padding: 1mm; }
    .url { font-weight: 700; font-size: 4.4mm; margin-top: 3mm; }
    .foot { background: #ffd400; padding: 4mm 10mm; font-size: 3.6mm; text-align: center; line-height: 1.35; }
  `,
  body: `<div class="sheet">
    <div class="top"><div class="brand display"><span class="y">J.</span> Brasil</div><div class="sub">AUTO POSTO · PARELHAS/RN</div></div>
    <div class="main">
      <div class="stars">${stars}</div>
      <h1 class="display">Como foi o seu<br>atendimento?</h1>
      <p class="lead">Aponte a câmera do celular para o código<br>e avalie o frentista. Leva menos de 1 minuto.</p>
      <div class="qr">${svg}</div>
      <p class="url">${shortLabel}</p>
    </div>
    <div class="foot">Quer ver nossas novidades? Na avaliação, você pode<br>pedir para receber os stories do posto no WhatsApp.</div>
  </div>`,
})

const adesivo = page({
  title: 'Adesivo bomba 10×10 cm — Avalie o atendimento',
  size: '100mm 100mm',
  css: `
    .sheet { width: 100mm; height: 100mm; background: #005427; color: #fff; display: flex; flex-direction: column; align-items: center; padding: 5mm; font-family: 'Inter', sans-serif; text-align: center; overflow: hidden; } /* cantos retos: a gráfica arredonda no corte */
    h1 { font-size: 6.4mm; }
    .stars { color: #ffd400; font-size: 5mm; letter-spacing: 1mm; margin-top: 1mm; }
    .qr { width: 58mm; margin-top: 2.5mm; background: #fff; border-radius: 3mm; padding: .8mm; }
    .cta { font-weight: 700; font-size: 3.6mm; margin-top: 2.5mm; }
    .brand { font-size: 4mm; margin-top: 1.5mm; }
  `,
  body: `<div class="sheet">
    <h1 class="display">Avalie o atendimento</h1>
    <div class="stars">${stars}</div>
    <div class="qr">${svg}</div>
    <p class="cta">Aponte a câmera do celular</p>
    <p class="brand display"><span class="y">J.</span> Brasil</p>
  </div>`,
})

const files = [
  ['placa-balcao-a5', placa],
  ['adesivo-bomba-10cm', adesivo],
]
for (const [name, html] of files) writeFileSync(join(outDir, `${name}.html`), html)

const chrome = ['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser']
  .map((bin) => {
    try {
      return execFileSync('which', [bin], { encoding: 'utf8' }).trim()
    } catch {
      return null
    }
  })
  .find(Boolean)

const pdfs = []
if (chrome) {
  for (const [name] of files) {
    const html = join(outDir, `${name}.html`)
    const pdf = join(outDir, `${name}.pdf`)
    execFileSync(chrome, ['--headless', '--disable-gpu', '--no-pdf-header-footer', `--print-to-pdf=${pdf}`, `file://${html}`], {
      stdio: 'ignore',
    })
    if (existsSync(pdf)) pdfs.push(pdf)
  }
}

console.log(`\n✔ QR codes para ${target}\n`)
console.log(`  ${join('impressao', 'qr-avaliar.svg')}`)
console.log(`  ${join('impressao', 'qr-avaliar.png')}`)
for (const [name] of files) console.log(`  ${join('impressao', `${name}.html`)}`)
for (const pdf of pdfs) console.log(`  ${pdf.replace(root + '/', '')}`)
if (!chrome) console.log('\n  (Chrome não encontrado: abra os .html no navegador e use Imprimir → Salvar como PDF.)')
console.log('\nAntes de mandar para a gráfica: teste o QR com 2 ou 3 celulares diferentes.\n')
