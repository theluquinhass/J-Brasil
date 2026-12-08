#!/usr/bin/env node
// Fase 6 — QR codes de /avaliar para impressão.
//
// Uso:  npm run qrcodes -- https://SEU-SITE.netlify.app [https://SEU-DOMINIO.com.br ...]
//
// Aceita um ou mais links (domínio próprio ou o link .netlify.app). Para cada um, gera em
// impressao/<endereço>/:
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

function fail(message) {
  console.error(`\n✖ ${message}\n\nUso: npm run qrcodes -- https://SEU-SITE.netlify.app [https://SEU-DOMINIO.com.br ...]\n`)
  process.exit(1)
}

const inputs = process.argv.slice(2).filter((arg) => !arg.startsWith('--'))
if (inputs.length === 0 && process.env.SITE_URL) inputs.push(process.env.SITE_URL)
if (inputs.length === 0) fail('Informe o link do site (o .netlify.app e/ou o domínio próprio).')

const sites = inputs.map((input) => {
  let site
  try {
    site = new URL(input)
  } catch {
    fail(`URL inválida: ${input}`)
  }
  if (site.protocol !== 'https:') fail(`Use https:// em ${input}: o QR code vai impresso e precisa apontar para o endereço seguro.`)
  return site
})

// Correção de erro "Q" (~25%): aguenta sujeira e desgaste nas bombas.
const qrOptions = { errorCorrectionLevel: 'Q', margin: 4, color: { dark: '#003233', light: '#ffffff' } }

// Logo oficial (vetorial), a mesma do site.
const logoSvg = readFileSync(join(root, 'public', 'brand', 'logo-jbrasil.svg')).toString('base64')
const logoImg = (cls) => `<img class="${cls}" alt="Auto Posto J Brasil" src="data:image/svg+xml;base64,${logoSvg}">`

const font = (pkg, file) => readFileSync(join(root, 'node_modules', pkg, 'files', file)).toString('base64')
const archivo = font('@fontsource/archivo-black', 'archivo-black-latin-400-normal.woff2')
const inter = font('@fontsource-variable/inter', 'inter-latin-wght-normal.woff2')

const baseCss = `
  @font-face { font-family: 'Archivo Black'; src: url(data:font/woff2;base64,${archivo}) format('woff2'); }
  @font-face { font-family: 'Inter'; src: url(data:font/woff2;base64,${inter}) format('woff2'); font-weight: 100 900; }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body { background: #fff; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .display { font-family: 'Archivo Black', sans-serif; text-transform: uppercase; line-height: 1; }
  .y { color: #ffed00; }
  .petrol { background: linear-gradient(135deg, #004e4e 0%, #004041 45%, #003233 100%); }
  .qr svg { width: 100%; height: auto; display: block; }
`

function page({ title, size, body, css }) {
  return `<!doctype html>
<html lang="pt-BR"><head><meta charset="utf-8"><title>${title}</title>
<style>@page { size: ${size}; margin: 0; } ${baseCss} ${css}</style></head>
<body>${body}</body></html>`
}

const stars = '★★★★★'

function pages(svg, shortLabel) {
  const placa = page({
    title: 'Placa balcão A5 — Avalie o atendimento',
    size: '148mm 210mm',
    css: `
      .sheet { width: 148mm; height: 210mm; display: flex; flex-direction: column; font-family: 'Inter', sans-serif; color: #003233; overflow: hidden; }
      .top { color: #fff; padding: 9mm 10mm 7mm; position: relative; overflow: hidden; display: flex; flex-direction: column; align-items: center; }
      .top::after { content: ''; position: absolute; right: -14mm; top: -14mm; width: 32mm; height: 32mm; border-radius: 50%; background: #ffed00; }
      .logo-top { height: 27mm; position: relative; z-index: 1; }
      .main { flex: 1; padding: 8mm 10mm 6mm; display: flex; flex-direction: column; align-items: center; text-align: center; }
      .stars { color: #e6d300; font-size: 9mm; letter-spacing: 1.5mm; }
      h1 { font-size: 10.5mm; margin-top: 3mm; }
      .lead { font-size: 4.6mm; margin-top: 3mm; line-height: 1.35; }
      .qr { width: 78mm; margin-top: 5mm; border: 1.2mm solid #004041; border-radius: 4mm; padding: 1mm; }
      .url { font-weight: 700; font-size: 4.4mm; margin-top: 3mm; }
      .foot { background: #ffed00; padding: 4mm 10mm; font-size: 3.6mm; text-align: center; line-height: 1.35; }
    `,
    body: `<div class="sheet">
      <div class="top petrol">${logoImg('logo-top')}</div>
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
      .sheet { width: 100mm; height: 100mm; color: #fff; display: flex; flex-direction: column; align-items: center; padding: 5mm; font-family: 'Inter', sans-serif; text-align: center; overflow: hidden; } /* cantos retos: a gráfica arredonda no corte */
      h1 { font-size: 6.4mm; }
      .stars { color: #ffed00; font-size: 5mm; letter-spacing: 1mm; margin-top: 1mm; }
      .qr { width: 58mm; margin-top: 2.5mm; background: #fff; border-radius: 3mm; padding: .8mm; }
      .cta { font-weight: 700; font-size: 3.6mm; margin-top: 2.5mm; }
      .logo-bottom { height: 9mm; margin-top: 2mm; }
    `,
    body: `<div class="sheet petrol">
      <h1 class="display">Avalie o atendimento</h1>
      <div class="stars">${stars}</div>
      <div class="qr">${svg}</div>
      <p class="cta">Aponte a câmera do celular</p>
      ${logoImg('logo-bottom')}
    </div>`,
  })

  return [
    ['placa-balcao-a5', placa],
    ['adesivo-bomba-10cm', adesivo],
  ]
}

const chrome = ['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser']
  .map((bin) => {
    try {
      return execFileSync('which', [bin], { encoding: 'utf8' }).trim()
    } catch {
      return null
    }
  })
  .find(Boolean)

for (const site of sites) {
  const target = new URL('/avaliar', site.origin).toString()
  const host = site.hostname.replace(/^www\./, '')
  const outDir = join(root, 'impressao', host)
  mkdirSync(outDir, { recursive: true })

  const svg = await QRCode.toString(target, { ...qrOptions, type: 'svg' })
  writeFileSync(join(outDir, 'qr-avaliar.svg'), svg)
  await QRCode.toFile(join(outDir, 'qr-avaliar.png'), target, { ...qrOptions, width: 2000 })

  const files = pages(svg, `${host}/avaliar`)
  for (const [name, html] of files) writeFileSync(join(outDir, `${name}.html`), html)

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

  const rel = (file) => file.replace(root + '/', '')
  console.log(`\n✔ QR codes para ${target}\n`)
  console.log(`  ${rel(join(outDir, 'qr-avaliar.svg'))}`)
  console.log(`  ${rel(join(outDir, 'qr-avaliar.png'))}`)
  for (const [name] of files) console.log(`  ${rel(join(outDir, `${name}.html`))}`)
  for (const pdf of pdfs) console.log(`  ${rel(pdf)}`)
  if (host.endsWith('.netlify.app')) {
    console.log('  (link do Netlify: se depois trocar o nome do site no Netlify, este QR para de funcionar)')
  }
}

if (!chrome) console.log('\n  (Chrome não encontrado: abra os .html no navegador e use Imprimir → Salvar como PDF.)')
console.log('\nAntes de mandar para a gráfica: teste o QR com 2 ou 3 celulares diferentes.\n')
