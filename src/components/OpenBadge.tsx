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
    <p
      className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-sm font-semibold ${
        isOpen ? 'bg-white text-brand-green-800' : 'bg-neutral-900/70 text-white'
      }`}
    >
      <span className={`size-2 rounded-full ${isOpen ? 'bg-brand-green-600' : 'bg-red-500'}`} aria-hidden="true" />
      {text}
    </p>
  )
}
