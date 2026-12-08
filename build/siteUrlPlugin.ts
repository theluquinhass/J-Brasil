import type { Plugin } from 'vite'

const PUBLIC_PATHS = ['/', '/avaliar', '/privacidade']

/** Normaliza SITE_URL (ex.: https://www.dominio.com.br) ou retorna null se ausente/inválida. */
export function parseSiteUrl(raw: string | undefined): URL | null {
  if (!raw) return null
  try {
    const url = new URL(raw)
    return url.protocol === 'https:' ? new URL(url.origin) : null
  } catch {
    return null
  }
}

export function robotsTxt(site: URL | null): string {
  return ['User-agent: *', 'Disallow: /admin', ...(site ? [`Sitemap: ${new URL('/sitemap.xml', site)}`] : []), ''].join('\n')
}

export function sitemapXml(site: URL): string {
  const urls = PUBLIC_PATHS.map((p) => `  <url><loc>${new URL(p, site).toString()}</loc></url>`).join('\n')
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`
}

/** Acrescenta canonical, og:url e a url no JSON-LD do index.html. */
export function injectSiteUrl(html: string, site: URL): string {
  const home = site.toString()
  // og:image precisa de URL absoluta (WhatsApp/Facebook não aceitam caminho relativo).
  const absImages = html.replace(/(<meta property="og:image" content=")(\/[^"]*)(")/, (_m, a: string, path: string, b: string) => a + new URL(path, site).toString() + b)
  const withMeta = absImages.replace(
    '</head>',
    `    <link rel="canonical" href="${home}" />\n    <meta property="og:url" content="${home}" />\n  </head>`,
  )
  return withMeta.replace(
    /(<script type="application\/ld\+json">)([\s\S]*?)(<\/script>)/,
    (_m, open: string, json: string, close: string) => {
      const data = JSON.parse(json) as Record<string, unknown>
      data.url = home
      if (typeof data.image === 'string') data.image = new URL(data.image, site).toString()
      return `${open}\n${JSON.stringify(data, null, 2)}\n    ${close}`
    },
  )
}

/**
 * Fase 6: com SITE_URL definida no build (Netlify → variáveis de ambiente), gera canonical, og:url,
 * url no JSON-LD, sitemap.xml e robots.txt com a linha Sitemap. Sem ela, só o robots.txt básico.
 */
export default function siteUrlPlugin(rawSiteUrl: string | undefined): Plugin {
  const site = parseSiteUrl(rawSiteUrl)
  return {
    name: 'posto-site-url',
    transformIndexHtml(html) {
      return site ? injectSiteUrl(html, site) : html
    },
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'robots.txt', source: robotsTxt(site) })
      if (site) this.emitFile({ type: 'asset', fileName: 'sitemap.xml', source: sitemapXml(site) })
    },
  }
}
