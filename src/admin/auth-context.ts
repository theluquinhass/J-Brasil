import type { Session } from '@supabase/supabase-js'
import { createContext, useContext } from 'react'

export type AdminAuthState =
  | { status: 'unconfigured' }
  | { status: 'loading' }
  | { status: 'signed-out' }
  | { status: 'not-admin'; session: Session }
  /** Admin logado só com senha: precisa cadastrar (enroll) ou digitar (verify) o código do app autenticador. */
  | { status: 'mfa-required'; session: Session; mode: 'enroll' | 'verify' }
  | { status: 'admin'; session: Session }

export const AdminAuthContext = createContext<AdminAuthState>({ status: 'loading' })

export function useAdminAuth(): AdminAuthState {
  return useContext(AdminAuthContext)
}
