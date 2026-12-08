import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'
import devFunctionsPlugin from './build/devFunctionsPlugin.ts'
import siteUrlPlugin from './build/siteUrlPlugin.ts'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  // SITE_URL: domínio final (ex.: https://www.seudominio.com.br), definido no Netlify.
  const env = loadEnv(mode, process.cwd(), '')
  return {
    plugins: [
      react(),
      tailwindcss(),
      siteUrlPlugin(env.SITE_URL ?? process.env.SITE_URL),
      // Só no npm run dev: /api/* roda as Netlify Functions localmente.
      devFunctionsPlugin(env),
    ],
  }
})
