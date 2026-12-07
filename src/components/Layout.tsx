import { useEffect } from 'react'
import { Link, Outlet, useLocation } from 'react-router'
import { useStationSettings } from '../lib/settings-context'

export function Wordmark({ className = '' }: { className?: string }) {
  return (
    <span className={`font-display uppercase leading-none tracking-tight ${className}`}>
      <span className="text-brand-yellow-400">J.</span> Brasil
    </span>
  )
}

export default function Layout() {
  const { pathname } = useLocation()
  const settings = useStationSettings()
  // Cada página nova abre no topo.
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="bg-brand-green-800 text-white">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-4 py-3">
          <Link to="/" className="text-xl" aria-label={`${settings.stationName} — início`}>
            <Wordmark />
          </Link>
          <Link
            to="/avaliar"
            className="rounded-full bg-brand-yellow-400 px-4 py-1.5 text-sm font-semibold text-brand-green-900 hover:bg-brand-yellow-300"
          >
            Avaliar
          </Link>
        </div>
      </header>

      <div className="flex-1">
        <Outlet />
      </div>

      <footer className="border-t-4 border-brand-yellow-400 bg-brand-green-900 text-sm text-brand-green-100">
        <div className="mx-auto max-w-3xl space-y-2 px-4 py-6">
          <p className="font-semibold text-white">Auto {settings.stationName}</p>
          <p>{settings.addressText}</p>
          <p>CNPJ {settings.cnpj}</p>
          <p>
            <Link to="/privacidade" className="underline underline-offset-2 hover:text-white">
              Política de privacidade
            </Link>
          </p>
        </div>
      </footer>
    </div>
  )
}
