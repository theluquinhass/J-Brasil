import { useEffect, useState } from 'react'
import type { AttendantRow } from '../lib/database.types'
import { supabase } from '../lib/supabase'
import AttendantAvatar from './AttendantAvatar'

type PublicAttendant = Pick<AttendantRow, 'id' | 'display_name' | 'photo_path'>

/** Frentistas ativos (a RLS só devolve os ativos para o público). */
export default function TeamGrid() {
  const [team, setTeam] = useState<PublicAttendant[] | null>(null)

  useEffect(() => {
    if (!supabase) return
    supabase
      .from('attendants')
      .select('id, display_name, photo_path')
      .eq('active', true)
      .order('display_name')
      .then(({ data }) => setTeam(data ?? []))
  }, [])

  if (!supabase || !team || team.length === 0) return null

  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
      {team.map((a) => (
        <li key={a.id} className="rounded-2xl bg-brand-green-50 p-3 text-center">
          <AttendantAvatar name={a.display_name} photoPath={a.photo_path} className="aspect-square w-full" />
          <p className="mt-2 font-semibold">{a.display_name}</p>
        </li>
      ))}
    </ul>
  )
}
