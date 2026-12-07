import { Link } from 'react-router'
import { CheckIcon, FuelIcon, MapPinIcon, StarIcon, WhatsAppIcon } from '../components/Icons'
import { Wordmark } from '../components/Layout'
import OpenBadge from '../components/OpenBadge'
import { directionsUrl, whatsappUrl } from '../data/settings'
import { useStationSettings } from '../lib/settings-context'

export default function Home() {
  const { address, addressText, whatsappNumber, fuels, services } = useStationSettings()

  return (
    <main>
      {/* Topo: nome e aviso de aberto/fechado. A foto da fachada entra aqui quando o dono enviar. */}
      <section className="relative overflow-hidden bg-brand-green-700 text-white">
        <div
          className="absolute inset-0 bg-[linear-gradient(135deg,transparent_74%,var(--color-brand-yellow-400)_74%,var(--color-brand-yellow-400)_80%,transparent_80%)] opacity-90"
          aria-hidden="true"
        />
        <div className="relative mx-auto max-w-3xl px-4 pb-10 pt-8">
          <p className="text-sm font-semibold uppercase tracking-widest text-brand-yellow-300">Auto Posto</p>
          <h1 className="mt-1 text-5xl sm:text-6xl">
            <Wordmark />
          </h1>
          <p className="mt-3 flex items-center gap-1.5 text-brand-green-50">
            <MapPinIcon className="size-4 shrink-0" />
            {address.district} · {address.city}/{address.state}
          </p>
          <div className="mt-5">
            <OpenBadge />
          </div>
        </div>
      </section>

      {/* Ações principais */}
      <section className="mx-auto -mt-5 grid max-w-3xl gap-3 px-4 sm:grid-cols-2">
        <a
          href={directionsUrl(addressText)}
          target="_blank"
          rel="noopener noreferrer"
          className="relative flex items-center justify-center gap-2 rounded-xl bg-white px-5 py-4 font-semibold text-brand-green-800 shadow-lg ring-1 ring-black/5 hover:bg-brand-green-50"
        >
          <MapPinIcon />
          Como chegar
        </a>
        {whatsappNumber && (
          <a
            href={whatsappUrl(whatsappNumber, 'Olá! Vim pelo site do Posto J Brasil.')}
            target="_blank"
            rel="noopener noreferrer"
            className="relative flex items-center justify-center gap-2 rounded-xl bg-[#25D366] px-5 py-4 font-semibold text-white shadow-lg hover:brightness-95"
          >
            <WhatsAppIcon />
            Falar no WhatsApp
          </a>
        )}
      </section>

      {/* Combustíveis e serviços */}
      <section className="mx-auto mt-10 grid max-w-3xl gap-8 px-4 sm:grid-cols-2">
        <div>
          <h2 className="font-display text-xl uppercase text-brand-green-800">Combustíveis</h2>
          <ul className="mt-3 space-y-2">
            {fuels.map((fuel) => (
              <li key={fuel} className="flex items-center gap-3 rounded-lg bg-brand-green-50 px-4 py-3 font-medium">
                <FuelIcon className="size-5 text-brand-green-700" />
                {fuel}
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h2 className="font-display text-xl uppercase text-brand-green-800">Serviços</h2>
          <ul className="mt-3 space-y-2">
            {services.map((service) => (
              <li key={service} className="flex items-center gap-3 rounded-lg bg-brand-green-50 px-4 py-3 font-medium">
                <CheckIcon className="size-5 text-brand-green-700" />
                {service}
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Chamada para avaliar */}
      <section className="mx-auto mt-10 max-w-3xl px-4">
        <div className="rounded-2xl bg-brand-yellow-400 p-6 text-brand-green-900">
          <div className="flex gap-1 text-brand-green-800" aria-hidden="true">
            {Array.from({ length: 5 }, (_, i) => (
              <StarIcon key={i} className="size-6" />
            ))}
          </div>
          <h2 className="mt-3 font-display text-2xl uppercase leading-tight">Como foi o seu atendimento?</h2>
          <p className="mt-2">Avalie o frentista que te atendeu. Leva menos de um minuto.</p>
          <Link
            to="/avaliar"
            className="mt-5 inline-flex w-full items-center justify-center rounded-xl bg-brand-green-800 px-5 py-4 font-semibold text-white hover:bg-brand-green-900 sm:w-auto"
          >
            Avaliar o atendimento
          </Link>
        </div>
      </section>

      {/* Endereço */}
      <section className="mx-auto my-10 max-w-3xl px-4">
        <h2 className="font-display text-xl uppercase text-brand-green-800">Endereço</h2>
        <address className="mt-3 not-italic text-neutral-700">{addressText}</address>
        <a
          href={directionsUrl(addressText)}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-3 inline-flex items-center gap-1.5 font-semibold text-brand-green-700 underline underline-offset-4"
        >
          <MapPinIcon className="size-4" />
          Abrir no mapa
        </a>
      </section>
    </main>
  )
}
