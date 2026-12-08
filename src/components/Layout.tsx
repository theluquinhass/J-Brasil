import { useEffect } from 'react'
import { Link, Outlet, useLocation } from 'react-router'
import { useStationSettings } from '../lib/settings-context'
import { whatsappNumbers, whatsappUrl } from '../data/settings'
import { formatBrPhone } from '../shared/phone'
import { StarIcon, WhatsAppIcon } from './Icons'
import Logo from './Logo'

export default function Layout() {
  const { pathname } = useLocation()
  const settings = useStationSettings()
  const numbers = whatsappNumbers(settings.whatsappNumber, settings.phones)
  // Cada página nova abre no topo.
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-30 border-b border-white/10 bg-brand-green-900/95 text-white shadow-sm shadow-black/10 backdrop-blur-md">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-2.5">
          <Link to="/" aria-label={`${settings.stationName} — início`} className="-ml-1 rounded-lg p-1">
            <Logo className="h-9 sm:h-10" />
          </Link>
          <Link
            to="/avaliar"
            className="inline-flex items-center gap-1.5 rounded-full bg-brand-yellow-400 px-4 py-2 text-sm font-bold text-brand-green-950 shadow-sm transition hover:bg-brand-yellow-300"
          >
            <StarIcon className="size-4" />
            Avaliar
          </Link>
        </div>
      </header>

      <div className="flex-1">
        <Outlet />
      </div>

      <footer className="bg-brand-green-950 text-sm text-brand-green-100">
        <div className="h-1 bg-gradient-to-r from-brand-yellow-400 via-brand-yellow-400 to-brand-green-700" aria-hidden="true" />
        <div className="mx-auto grid max-w-5xl gap-8 px-4 py-10 sm:grid-cols-[1.2fr_1fr]">
          <div>
            <Logo className="h-12" />
            <p className="mt-4 max-w-sm leading-relaxed text-brand-green-200">{settings.addressText}</p>
          </div>
          <div className="space-y-3">
            {numbers.length > 0 && (
              <ul className="space-y-1">
                {numbers.map((n) => (
                  <li key={n}>
                    <a
                      href={whatsappUrl(n, 'Olá! Vim pelo site do Posto J Brasil.')}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 font-semibold text-white hover:text-brand-yellow-300"
                    >
                      <WhatsAppIcon className="size-4 text-[#25D366]" />
                      {formatBrPhone(n)}
                    </a>
                  </li>
                ))}
              </ul>
            )}
            <p className="text-brand-green-200">
              {settings.legalName} · CNPJ {settings.cnpj}
            </p>
            <p>
              <Link to="/privacidade" className="underline decoration-brand-green-600 underline-offset-4 hover:text-white">
                Política de privacidade
              </Link>
            </p>
          </div>
        </div>
      </footer>
    </div>
  )
}
