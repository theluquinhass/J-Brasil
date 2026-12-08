import type { Session } from '@supabase/supabase-js'
import { createContext, useContext } from 'react'

export type AdminAuthState =
  | { status: 'unconfigured' }
  | { status: 'loading' }
  | { status: 'signed-out' }
  | { status: 'not-admin'; session: Session }
  | { status: 'admin'; session: Session }

export const AdminAuthContext = createContext<AdminAuthState>({ status: 'loading' })

export function useAdminAuth(): AdminAuthState {
  return useContext(AdminAuthContext)
}
