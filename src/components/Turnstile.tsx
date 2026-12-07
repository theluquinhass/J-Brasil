import { useEffect, useRef } from 'react'

type TurnstileApi = {
  render: (
    el: HTMLElement,
    options: {
      sitekey: string
      callback: (token: string) => void
      'expired-callback'?: () => void
      'error-callback'?: () => void
      language?: string
      size?: 'normal' | 'flexible' | 'compact'
      theme?: 'light' | 'dark' | 'auto'
    },
  ) => string
  remove: (widgetId: string) => void
}

declare global {
  interface Window {
    turnstile?: TurnstileApi
  }
}

const SCRIPT_URL = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
let scriptPromise: Promise<TurnstileApi> | null = null

function loadTurnstile(): Promise<TurnstileApi> {
  if (window.turnstile) return Promise.resolve(window.turnstile)
  scriptPromise ??= new Promise((resolve, reject) => {
    const script = document.createElement('script')
    script.src = SCRIPT_URL
    script.async = true
    script.onload = () => (window.turnstile ? resolve(window.turnstile) : reject(new Error('Turnstile indisponível')))
    script.onerror = () => {
      scriptPromise = null
      reject(new Error('Falha ao carregar o Turnstile'))
    }
    document.head.appendChild(script)
  })
  return scriptPromise
}

type Props = {
  siteKey: string
  onToken: (token: string | null) => void
  onError?: () => void
}

/**
 * Verificação anti-robô do Cloudflare. O token vale para um envio só:
 * para pedir outro, remonte o componente (mude a `key`).
 */
export default function Turnstile({ siteKey, onToken, onError }: Props) {
  const ref = useRef<HTMLDivElement>(null)
  const callbacks = useRef({ onToken, onError })
  useEffect(() => {
    callbacks.current = { onToken, onError }
  })

  useEffect(() => {
    let widgetId: string | null = null
    let cancelled = false
    loadTurnstile()
      .then((api) => {
        if (cancelled || !ref.current) return
        widgetId = api.render(ref.current, {
          sitekey: siteKey,
          language: 'pt-br',
          size: 'flexible',
          theme: 'light',
          callback: (token) => callbacks.current.onToken(token),
          'expired-callback': () => callbacks.current.onToken(null),
          'error-callback': () => {
            callbacks.current.onToken(null)
            callbacks.current.onError?.()
          },
        })
      })
      .catch(() => callbacks.current.onError?.())
    return () => {
      cancelled = true
      if (widgetId && window.turnstile) window.turnstile.remove(widgetId)
    }
  }, [siteKey])

  return <div ref={ref} className="min-h-[65px]" />
}
