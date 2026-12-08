import { useState, type FormEvent } from 'react'
import { Navigate, useLocation } from 'react-router'
import Logo from '../components/Logo'
import { supabase } from '../lib/supabase'
import { useAdminAuth } from './auth-context'

export default function LoginPage() {
  const auth = useAdminAuth()
  const location = useLocation()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  if (auth.status === 'admin' || auth.status === 'not-admin') {
    const from = (location.state as { from?: string } | null)?.from
    return <Navigate to={from?.startsWith('/admin') ? from : '/admin'} replace />
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    if (!supabase) return
    setSubmitting(true)
    setError(null)
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password })
    setSubmitting(false)
    if (error) setError(error.message === 'Invalid login credentials' ? 'E-mail ou senha incorretos.' : 'Não foi possível entrar. Tente de novo.')
  }

  return (
    <main className="bg-petrol flex min-h-dvh items-center justify-center px-4">
      <form onSubmit={onSubmit} className="w-full max-w-sm space-y-4 overflow-hidden rounded-2xl bg-white p-6 pt-0 shadow-2xl shadow-black/30">
        <div className="bg-petrol -mx-6 mb-6 flex flex-col items-center border-b-4 border-brand-yellow-400 px-6 pb-5 pt-6">
          <Logo className="h-14" />
          <p className="mt-3 text-xs font-bold uppercase tracking-[0.2em] text-brand-green-100">Painel administrativo</p>
        </div>

        {auth.status === 'unconfigured' && (
          <p className="rounded-lg bg-brand-yellow-300 p-3 text-sm">Supabase não configurado (.env).</p>
        )}

        <label className="block">
          <span className="text-sm font-semibold">E-mail</span>
          <input
            type="email"
            autoComplete="username"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-3 focus:border-brand-green-600 focus:outline-none focus:ring-2 focus:ring-brand-green-600/30"
          />
        </label>
        <label className="block">
          <span className="text-sm font-semibold">Senha</span>
          <input
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-3 focus:border-brand-green-600 focus:outline-none focus:ring-2 focus:ring-brand-green-600/30"
          />
        </label>

        {error && (
          <p role="alert" className="text-sm font-semibold text-red-700">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={submitting || auth.status === 'unconfigured'}
          className="w-full rounded-lg bg-brand-green-800 px-5 py-3 font-semibold text-white hover:bg-brand-green-900 disabled:opacity-60"
        >
          {submitting ? 'Entrando…' : 'Entrar'}
        </button>
      </form>
    </main>
  )
}
