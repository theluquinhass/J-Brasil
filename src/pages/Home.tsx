import { Link } from 'react-router'
import fachada1040 from '../assets/fachada-1040.webp'
import fachada640 from '../assets/fachada-640.webp'
import { ArrowRightIcon, CheckIcon, FuelIcon, MapPinIcon, StarIcon, WhatsAppIcon } from '../components/Icons'
import OpenBadge from '../components/OpenBadge'
import { directionsUrl, whatsappNumbers, whatsappUrl } from '../data/settings'
import { useStationSettings } from '../lib/settings-context'
import { formatBrPhone } from '../shared/phone'

/** "Diesel S10" → { label: "Diesel", code: "S10" }; "Gasolina" → { label: null, code: "Gasolina" }. */
function splitFuel(name: string): { label: string | null; code: string } {
  const m = /^(.*\S)\s+(S\d+)$/i.exec(name.trim())
  return m ? { label: m[1], code: m[2].toUpperCase() } : { label: null, code: name.trim() }
}

function SectionTitle({ eyebrow, title }: { eyebrow: string; title: string }) {
  return (
    <div>
      <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-brand-green-600">
        <span className="size-2 rounded-full bg-brand-yellow-400 ring-2 ring-brand-yellow-400/30" aria-hidden="true" />
        {eyebrow}
      </p>
      <h2 className="mt-2 font-display text-2xl uppercase leading-tight text-brand-green-900 sm:text-3xl">{title}</h2>
    </div>
  )
}

export default function Home() {
  const { address, addressText, whatsappNumber, phones, fuels, services } = useStationSettings()
  // Todo número do posto no site abre direto a conversa no WhatsApp.
  const numbers = whatsappNumbers(whatsappNumber, phones)
  const greeting = 'Olá! Vim pelo site do Posto J Brasil.'

  return (
    <main>
      {/* Topo: foto da fachada com o verde-petróleo da marca por cima. */}
      <section className="relative isolate overflow-hidden bg-brand-green-950 text-white">
        <img
          src={fachada1040}
          srcSet={`${fachada640} 640w, ${fachada1040} 1040w`}
          sizes="100vw"
          alt="Fachada do Auto Posto J Brasil, com a cobertura verde e as bombas"
          fetchPriority="high"
          decoding="async"
          className="absolute inset-x-0 top-0 -z-10 h-[24rem] w-full object-cover object-[center_42%] sm:inset-y-0 sm:left-auto sm:right-0 sm:h-full sm:w-[70%] sm:object-[center_45%]"
        />
        {/* Celular: a foto ocupa o alto e some no verde; computador: degradê da esquerda. */}
        <div
          className="absolute inset-x-0 top-0 -z-10 h-[24rem] bg-gradient-to-b from-brand-green-950/30 via-transparent to-brand-green-950 sm:inset-0 sm:h-full sm:bg-gradient-to-r sm:from-brand-green-950 sm:from-40% sm:via-brand-green-950/60 sm:via-55% sm:to-brand-green-950/0"
          aria-hidden="true"
        />
        <div className="mx-auto max-w-5xl px-4 pb-12 pt-[17rem] sm:pb-24 sm:pt-32">
          <div className="max-w-xl">
            <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.22em] text-brand-yellow-400">
              <span className="size-2 rounded-full bg-brand-yellow-400" aria-hidden="true" />
              Auto Posto · {address.city}/{address.state}
            </p>
            <h1 className="mt-3 font-display text-[2.25rem] uppercase leading-[0.98] text-silver sm:text-6xl">
              J Brasil
            </h1>
            <p className="mt-4 max-w-md text-base leading-relaxed text-brand-green-50/90 sm:text-lg">
              Abasteça, passe na conveniência e conte pra gente como foi o atendimento.
            </p>
            <div className="mt-6">
              <OpenBadge />
            </div>
            <div className="mt-7 flex flex-col gap-3 sm:flex-row">
              <a
                href={directionsUrl(addressText)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand-yellow-400 px-6 py-3.5 font-bold text-brand-green-950 shadow-lg shadow-black/20 transition hover:bg-brand-yellow-300"
              >
                <MapPinIcon />
                Como chegar
              </a>
              {numbers[0] && (
                <a
                  href={whatsappUrl(numbers[0], greeting)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-white/10 px-6 py-3.5 font-semibold text-white ring-1 ring-white/25 backdrop-blur-sm transition hover:bg-white/20"
                >
                  <WhatsAppIcon className="size-5 text-[#25D366]" />
                  WhatsApp {formatBrPhone(numbers[0])}
                </a>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Combustíveis: no estilo das placas das bombas. */}
      <section className="mx-auto max-w-5xl px-4 pt-14">
        <SectionTitle eyebrow="Nas bombas" title="Combustíveis" />
        <ul className="mt-6 grid gap-3 sm:grid-cols-3">
          {fuels.map((fuel) => {
            const { label, code } = splitFuel(fuel)
            return (
              <li
                key={fuel}
                className="bg-petrol relative flex items-center justify-between gap-4 overflow-hidden rounded-2xl px-5 py-5 text-white shadow-md shadow-brand-green-900/20 sm:flex-col sm:items-start sm:py-6"
              >
                <span className="absolute inset-x-0 top-0 h-1 bg-brand-yellow-400" aria-hidden="true" />
                <div className="flex items-center gap-3">
                  <span className="flex size-10 items-center justify-center rounded-xl bg-white/10 ring-1 ring-white/15">
                    <FuelIcon className="size-5 text-brand-yellow-400" />
                  </span>
                  {label && <span className="text-xs font-bold uppercase tracking-[0.18em] text-brand-green-100">{label}</span>}
                </div>
                <span className="font-display text-2xl uppercase leading-none text-silver sm:text-3xl">{code}</span>
              </li>
            )
          })}
        </ul>
      </section>

      {/* Serviços */}
      {services.length > 0 && (
        <section className="mx-auto max-w-5xl px-4 pt-14">
          <SectionTitle eyebrow="Na loja e na pista" title="Serviços" />
          <ul className="mt-6 flex flex-wrap gap-2.5">
            {services.map((service) => (
              <li
                key={service}
                className="inline-flex items-center gap-2 rounded-full border border-brand-green-100 bg-brand-green-50 px-4 py-2.5 text-sm font-semibold text-brand-green-900"
              >
                <CheckIcon className="size-4 text-brand-green-600" />
                {service}
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Convite para avaliar: o círculo amarelo é o ponto da logo. */}
      <section className="mx-auto max-w-5xl px-4 pt-14">
        <div className="bg-petrol relative isolate overflow-hidden rounded-3xl px-6 py-9 text-white shadow-xl shadow-brand-green-900/25 sm:px-10 sm:py-12">
          <span
            className="absolute -right-10 -top-12 -z-10 size-28 rounded-full bg-brand-yellow-400 sm:-right-12 sm:-top-16 sm:size-52"
            aria-hidden="true"
          />
          <span className="absolute -bottom-24 -left-16 -z-10 size-56 rounded-full bg-white/5" aria-hidden="true" />
          <div className="flex gap-1 text-brand-yellow-400" aria-hidden="true">
            {Array.from({ length: 5 }, (_, i) => (
              <StarIcon key={i} className="size-5" />
            ))}
          </div>
          <h2 className="mt-4 max-w-md font-display text-[1.75rem] uppercase leading-[1.02] text-silver sm:text-4xl">
            Como foi o seu atendimento?
          </h2>
          <p className="mt-3 max-w-md text-brand-green-50/90">
            Escolha o frentista pela foto e dê sua nota. Leva menos de um minuto e ajuda o posto a melhorar.
          </p>
          <Link
            to="/avaliar"
            className="mt-7 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-brand-yellow-400 px-6 py-4 font-bold text-brand-green-950 transition hover:bg-brand-yellow-300 sm:w-auto"
          >
            Avaliar o atendimento
            <ArrowRightIcon />
          </Link>
        </div>
      </section>

      {/* Onde estamos e contato */}
      <section className="mx-auto max-w-5xl px-4 py-14">
        <SectionTitle eyebrow="Venha nos visitar" title="Onde estamos" />
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <div className="rounded-2xl border border-neutral-200 bg-white p-6 shadow-sm">
            <div className="flex items-start gap-3">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-brand-green-50 text-brand-green-700">
                <MapPinIcon />
              </span>
              <address className="not-italic leading-relaxed text-neutral-700">{addressText}</address>
            </div>
            <a
              href={directionsUrl(addressText)}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-5 inline-flex items-center gap-2 font-bold text-brand-green-700 hover:text-brand-green-900"
            >
              Abrir no mapa
              <ArrowRightIcon className="size-4" />
            </a>
          </div>

          {numbers.length > 0 && (
            <div className="rounded-2xl border border-neutral-200 bg-white p-6 shadow-sm">
              <p className="font-semibold text-brand-green-900">Fale com o posto</p>
              <ul className="mt-3 divide-y divide-neutral-100">
                {numbers.map((n) => (
                  <li key={n}>
                    <a
                      href={whatsappUrl(n, greeting)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-between gap-3 py-3 text-neutral-800 hover:text-brand-green-700"
                    >
                      <span className="flex items-center gap-3 font-semibold tabular-nums">
                        <WhatsAppIcon className="size-5 text-[#25D366]" />
                        {formatBrPhone(n)}
                      </span>
                      <span className="text-sm font-bold text-brand-green-700">Chamar no WhatsApp</span>
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </section>
    </main>
  )
}
