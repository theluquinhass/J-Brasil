import { useEffect, useState } from 'react'
import { describeStatus, getOpenStatus, localTime } from '../lib/openStatus'
import { useStationSettings } from '../lib/settings-context'

/** Aviso de aberto/fechado agora, atualizado a cada minuto. Some se não houver horário cadastrado. */
export default function OpenBadge() {
  const settings = useStationSettings()
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 60_000)
    return () => clearInterval(id)
  }, [])

  const status = getOpenStatus(settings.openingHours, now, settings.timeZone)
  const text = describeStatus(status, localTime(now, settings.timeZone).day)
  if (!text) return null

  const isOpen = status.kind === 'open' || status.kind === 'always'
  return (
    <p className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1.5 text-sm font-semibold text-white ring-1 ring-white/20 backdrop-blur-sm">
      <span className="relative flex size-2.5" aria-hidden="true">
        {isOpen && <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400 opacity-60 motion-reduce:hidden" />}
        <span className={`relative inline-flex size-2.5 rounded-full ${isOpen ? 'bg-emerald-400' : 'bg-red-400'}`} />
      </span>
      {text}
    </p>
  )
}
