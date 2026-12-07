import { useEffect } from 'react'
import { Navigate, Route, Routes } from 'react-router'
import AdminAuthProvider from './AdminAuthProvider'
import AdminLayout from './AdminLayout'
import AttendantsPage from './AttendantsPage'
import LoginPage from './LoginPage'

/** Tudo sob /admin. Carregado sob demanda: o site público não baixa o código do painel. */
export default function AdminRoot() {
  useEffect(() => {
    // O painel não deve aparecer em buscadores.
    const meta = document.createElement('meta')
    meta.name = 'robots'
    meta.content = 'noindex, nofollow'
    document.head.appendChild(meta)
    return () => meta.remove()
  }, [])

  return (
    <AdminAuthProvider>
      <Routes>
        <Route path="login" element={<LoginPage />} />
        <Route element={<AdminLayout />}>
          <Route index element={<Navigate to="frentistas" replace />} />
          <Route path="frentistas" element={<AttendantsPage />} />
          <Route path="*" element={<Navigate to="frentistas" replace />} />
        </Route>
      </Routes>
    </AdminAuthProvider>
  )
}
