import type { IncomingMessage, ServerResponse } from 'node:http'
import type { Plugin, ViteDevServer } from 'vite'

/** Rotas das Netlify Functions (mesmo `config.path` de cada arquivo em netlify/functions). */
const ROUTES: Record<string, string> = {
  '/api/feedback': '/netlify/functions/feedback.ts',
  '/api/privacy-request': '/netlify/functions/privacy-request.ts',
}

type FunctionModule = { default: (req: Request, context: { ip: string | null }) => Promise<Response> }

async function readBody(req: IncomingMessage): Promise<Buffer> {
  const chunks: Buffer[] = []
  for await (const chunk of req) chunks.push(chunk as Buffer)
  return Buffer.concat(chunks)
}

async function handle(server: ViteDevServer, file: string, req: IncomingMessage, res: ServerResponse) {
  const body = req.method === 'GET' || req.method === 'HEAD' ? undefined : await readBody(req)
  const headers = new Headers()
  for (const [k, v] of Object.entries(req.headers)) if (typeof v === 'string') headers.set(k, v)
  const ip = req.socket.remoteAddress ?? null
  const request = new Request(`http://localhost${req.url}`, { method: req.method, headers, body })

  // ssrLoadModule recarrega a function quando o arquivo muda, como o resto do Vite.
  const mod = (await server.ssrLoadModule(file)) as FunctionModule
  const response = await mod.default(request, { ip })

  res.statusCode = response.status
  response.headers.forEach((value, key) => res.setHeader(key, value))
  res.end(Buffer.from(await response.arrayBuffer()))
}

/**
 * Só no `npm run dev`: executa as Netlify Functions dentro do Vite, para o formulário funcionar
 * sem o Netlify CLI. Usa as variáveis do .env (SUPABASE_SERVICE_ROLE_KEY etc.), como o `netlify dev`.
 * Em produção quem atende /api/* é o Netlify; este plugin não entra no build.
 */
export default function devFunctionsPlugin(env: Record<string, string>): Plugin {
  return {
    name: 'posto-dev-netlify-functions',
    apply: 'serve',
    configureServer(server) {
      // As functions leem process.env (no Netlify, vêm das variáveis do site).
      for (const [k, v] of Object.entries(env)) if (!k.startsWith('VITE_') && process.env[k] === undefined) process.env[k] = v

      server.middlewares.use((req, res, next) => {
        const path = (req.url ?? '').split('?')[0]
        const file = ROUTES[path]
        if (!file) return next()
        handle(server, file, req, res).catch((error: unknown) => {
          server.config.logger.error(`[functions] ${path}: ${error instanceof Error ? error.stack : String(error)}`)
          if (!res.headersSent) {
            res.statusCode = 500
            res.setHeader('content-type', 'application/json')
          }
          res.end(JSON.stringify({ ok: false, error: 'server_error' }))
        })
      })
    },
  }
}
