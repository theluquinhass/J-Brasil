import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { SettingsContext } from '../lib/settings-context'
import { defaultLiveSettings, fromSettingsRow, type LiveSettings } from '../lib/stationSettings'
import { supabase } from '../lib/supabase'

export default function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<LiveSettings>(defaultLiveSettings)
  const [version, setVersion] = useState(0)

  useEffect(() => {
    if (!supabase) return
    let cancelled = false
    supabase
      .from('settings')
      .select('*')
      .eq('id', 1)
      .maybeSingle()
      .then(({ data }) => {
        if (!cancelled && data) setSettings(fromSettingsRow(data))
      })
    return () => {
      cancelled = true
    }
  }, [version])

  const reload = useCallback(() => setVersion((v) => v + 1), [])
  return <SettingsContext.Provider value={{ settings, reload }}>{children}</SettingsContext.Provider>
}
