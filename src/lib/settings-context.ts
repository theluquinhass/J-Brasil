import { createContext, useContext } from 'react'
import { defaultLiveSettings, type LiveSettings } from './stationSettings'

export type SettingsContextValue = { settings: LiveSettings; reload: () => void }

export const SettingsContext = createContext<SettingsContextValue>({
  settings: defaultLiveSettings(),
  reload: () => {},
})

/** Dados do posto: tabela settings do Supabase, com os valores de src/data/settings.ts como reserva. */
export function useStationSettings(): LiveSettings {
  return useContext(SettingsContext).settings
}

export function useReloadSettings(): () => void {
  return useContext(SettingsContext).reload
}
