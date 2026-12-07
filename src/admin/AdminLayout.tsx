import { Navigate, NavLink, Outlet, useLocation } from 'react-router'
import { Wordmark } from '../components/Layout'
import { supabase } from '../lib/supabase'
import { useAdminAuth } from './auth-context'
import MfaPage from './MfaPage'

function Centered({ children }: { children: React.ReactNode }) {
  return <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-4 px-4 text-center">{children}</main>
}

/** Protege as rotas do painel: só entra quem está logado e na tabela `admins`. */
export default function AdminLayout() {
  const auth = useAdminAuth()
  const location = useLocation()

  if (auth.status === 'unconfigured') {
    return (
      <Centered>
        <h1 className="font-display text-2xl uppercase text-brand-green-800">Painel indisponível</h1>
        <p>O Supabase ainda não está configurado. Preencha VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY no .env.</p>
      </Centered>
    )
  }
  if (auth.status === 'loading') {
    return (
      <Centered>
        <p className="text-neutral-600">Carregando…</p>
      </Centered>
    )
  }
  if (auth.status === 'signed-out') {
    return <Navigate to="/admin/login" replace state={{ from: location.pathname }} />
  }
  if (auth.status === 'mfa-required') {
    return <MfaPage mode={auth.mode} />
  }
  if (auth.status === 'not-admin') {
    return (
      <Centered>
        <h1 className="font-display text-2xl uppercase text-brand-green-800">Sem acesso</h1>
        <p>O e-mail {auth.session.user.email} não está autorizado a usar o painel.</p>
        <button
          type="button"
          onClick={() => supabase?.auth.signOut()}
          className="mx-auto rounded-lg bg-brand-green-800 px-5 py-3 font-semibold text-white"
        >
          Sair
        </button>
      </Centered>
    )
  }

  const navClass = ({ isActive }: { isActive: boolean }) =>
    `shrink-0 rounded-lg px-3 py-2 text-sm font-semibold ${isActive ? 'bg-white text-brand-green-800' : 'text-brand-green-50 hover:bg-white/10'}`
  const links = [
    ['/admin/resumo', 'Resumo'],
    ['/admin/feedbacks', 'Feedbacks'],
    ['/admin/contatos', 'Contatos'],
    ['/admin/frentistas', 'Frentistas'],
    ['/admin/configuracoes', 'Configurações'],
  ] as const

  return (
    <div className="min-h-dvh bg-neutral-50">
      <header className="bg-brand-green-800 text-white">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-2 px-4 pt-3">
          <div className="flex items-baseline gap-2">
            <Wordmark className="text-lg" />
            <span className="text-sm text-brand-green-100">Painel</span>
          </div>
          <button
            type="button"
            onClick={() => supabase?.auth.signOut()}
            className="rounded-lg px-3 py-2 text-sm font-semibold text-brand-green-50 hover:bg-white/10"
          >
            Sair
          </button>
        </div>
        <nav className="mx-auto flex max-w-4xl gap-1 overflow-x-auto px-4 py-2 [scrollbar-width:none]" aria-label="Painel">
          {links.map(([to, label]) => (
            <NavLink key={to} to={to} className={navClass}>
              {label}
            </NavLink>
          ))}
        </nav>
      </header>
      <Outlet />
    </div>
  )
}
