import type { AttendantRow } from '../lib/database.types'
import { toSquarePhoto } from '../lib/image'
import { ATTENDANT_PHOTOS_BUCKET, supabase } from '../lib/supabase'

function client() {
  if (!supabase) throw new Error('Supabase não configurado.')
  return supabase
}

export async function listAttendants(): Promise<AttendantRow[]> {
  const { data, error } = await client()
    .from('attendants')
    .select('*')
    .order('active', { ascending: false })
    .order('display_name')
  if (error) throw new Error('Não foi possível carregar os frentistas.')
  return data
}

export async function createAttendant(displayName: string): Promise<AttendantRow> {
  const { data, error } = await client()
    .from('attendants')
    .insert({ display_name: displayName.trim() })
    .select()
    .single()
  if (error) throw new Error('Não foi possível cadastrar o frentista.')
  return data
}

export async function updateAttendant(
  id: string,
  patch: { display_name?: string; active?: boolean; photo_path?: string | null; image_consent_at?: string | null },
): Promise<AttendantRow> {
  const { data, error } = await client().from('attendants').update(patch).eq('id', id).select().single()
  if (error) throw new Error('Não foi possível salvar a alteração.')
  return data
}

async function removeStoredPhoto(path: string | null) {
  if (!path) return
  // Melhor esforço: se falhar, sobra só um arquivo órfão no bucket.
  await client().storage.from(ATTENDANT_PHOTOS_BUCKET).remove([path])
}

/**
 * Converte para 400×400, envia com nome novo (evita cache antigo) e apaga a foto anterior.
 * Só chame depois de o admin confirmar o termo de uso de imagem assinado: a data fica registrada.
 */
export async function setAttendantPhoto(attendant: AttendantRow, file: File): Promise<AttendantRow> {
  const photo = await toSquarePhoto(file)
  const path = `${attendant.id}/${Date.now()}.${photo.ext}`
  const { error } = await client()
    .storage.from(ATTENDANT_PHOTOS_BUCKET)
    .upload(path, photo.blob, { contentType: photo.contentType, cacheControl: '31536000', upsert: false })
  if (error) throw new Error('Não foi possível enviar a foto.')
  const updated = await updateAttendant(attendant.id, {
    photo_path: path,
    image_consent_at: attendant.image_consent_at ?? new Date().toISOString(),
  })
  await removeStoredPhoto(attendant.photo_path)
  return updated
}

export async function removeAttendantPhoto(attendant: AttendantRow): Promise<AttendantRow> {
  const updated = await updateAttendant(attendant.id, { photo_path: null })
  await removeStoredPhoto(attendant.photo_path)
  return updated
}

export async function deleteAttendant(attendant: AttendantRow): Promise<void> {
  const { error } = await client().from('attendants').delete().eq('id', attendant.id)
  if (error) {
    // 23001 (restrict) / 23503 (foreign key): já tem avaliações.
    if (error.code === '23001' || error.code === '23503') {
      throw new Error('Este frentista já tem avaliações. Desative em vez de excluir.')
    }
    throw new Error('Não foi possível excluir o frentista.')
  }
  await removeStoredPhoto(attendant.photo_path)
}
