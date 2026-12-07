import type { Session } from '@supabase/supabase-js'
import { useEffect, useState, type ReactNode } from 'react'
import { supabase } from '../lib/supabase'
import { AdminAuthContext, type AdminAuthState } from './auth-context'

type AdminCheck = { userId: string; isAdmin: boolean }

/** Acompanha a sessão do Supabase Auth e confere se o usuário está na tabela `admins`. */
export default function AdminAuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null | undefined>(undefined)
  const [check, setCheck] = useState<AdminCheck | null>(null)

  useEffect(() => {
    if (!supabase) return
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    // Só guarda a sessão aqui: chamar o Supabase dentro deste callback pode travar o Auth.
    const { data } = supabase.auth.onAuthStateChange((_event, next) => setSession(next))
    return () => data.subscription.unsubscribe()
  }, [])

  const userId = session?.user.id
  useEffect(() => {
    if (!supabase || !userId) return
    let cancelled = false
    supabase
      .from('admins')
      .select('user_id')
      .eq('user_id', userId)
      .maybeSingle()
      .then(({ data, error }) => {
        if (!cancelled) setCheck({ userId, isAdmin: !error && data !== null })
      })
    return () => {
      cancelled = true
    }
  }, [userId])

  let state: AdminAuthState
  if (!supabase) state = { status: 'unconfigured' }
  else if (session === undefined) state = { status: 'loading' }
  else if (session === null) state = { status: 'signed-out' }
  else if (check?.userId !== session.user.id) state = { status: 'loading' }
  else state = check.isAdmin ? { status: 'admin', session } : { status: 'not-admin', session }

  return <AdminAuthContext.Provider value={state}>{children}</AdminAuthContext.Provider>
}
