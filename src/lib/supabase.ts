import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import type { Database } from './database.types'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

/**
 * Cliente do navegador, só com a chave pública (anon). Fica `null` enquanto o .env não estiver
 * preenchido, para o site público continuar funcionando sem o Supabase.
 */
export const supabase: SupabaseClient<Database> | null =
  url && anonKey ? createClient<Database>(url, anonKey) : null

export const ATTENDANT_PHOTOS_BUCKET = 'attendant-photos'

export function attendantPhotoUrl(path: string | null): string | null {
  if (!path || !supabase) return null
  return supabase.storage.from(ATTENDANT_PHOTOS_BUCKET).getPublicUrl(path).data.publicUrl
}
