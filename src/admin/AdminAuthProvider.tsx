import type { Session } from '@supabase/supabase-js'
import { useEffect, useState, type ReactNode } from 'react'
import { supabase } from '../lib/supabase'
import { AdminAuthContext, type AdminAuthState } from './auth-context'

type Check = { token: string; isAdmin: boolean; aal: 'aal1' | 'aal2'; hasFactor: boolean }

/**
 * Acompanha a sessão do Supabase Auth, confere se o usuário está em `admins` e se já passou
 * pelo segundo fator (MFA). O banco só libera dados para sessões aal2 (ver private.is_admin()).
 */
export default function AdminAuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null | undefined>(undefined)
  const [check, setCheck] = useState<Check | null>(null)

  useEffect(() => {
    if (!supabase) return
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    // Só guarda a sessão aqui: chamar o Supabase dentro deste callback pode travar o Auth.
    const { data } = supabase.auth.onAuthStateChange((_event, next) => setSession(next))
    return () => data.subscription.unsubscribe()
  }, [])

  const token = session?.access_token
  const userId = session?.user.id
  useEffect(() => {
    const client = supabase
    if (!client || !token || !userId) return
    let cancelled = false
    Promise.all([
      client.from('admins').select('user_id').eq('user_id', userId).maybeSingle(),
      client.auth.mfa.getAuthenticatorAssuranceLevel(),
    ]).then(([admin, aal]) => {
      if (cancelled) return
      setCheck({
        token,
        isAdmin: !admin.error && admin.data !== null,
        aal: aal.data?.currentLevel === 'aal2' ? 'aal2' : 'aal1',
        hasFactor: aal.data?.nextLevel === 'aal2',
      })
    })
    return () => {
      cancelled = true
    }
  }, [token, userId])

  let state: AdminAuthState
  if (!supabase) state = { status: 'unconfigured' }
  else if (session === undefined) state = { status: 'loading' }
  else if (session === null) state = { status: 'signed-out' }
  else if (check?.token !== session.access_token) state = { status: 'loading' }
  else if (!check.isAdmin) state = { status: 'not-admin', session }
  else if (check.aal !== 'aal2') state = { status: 'mfa-required', session, mode: check.hasFactor ? 'verify' : 'enroll' }
  else state = { status: 'admin', session }

  return <AdminAuthContext.Provider value={state}>{children}</AdminAuthContext.Provider>
}
