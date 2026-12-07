import { lazy, Suspense } from 'react'
import { Route, Routes } from 'react-router'
import Layout from './components/Layout'
import EmBreve from './pages/EmBreve'
import Home from './pages/Home'
import Privacidade from './pages/Privacidade'

const AdminRoot = lazy(() => import('./admin/AdminRoot'))
const Avaliar = lazy(() => import('./pages/Avaliar'))

const loading = <p className="p-8 text-center text-neutral-500">Carregando…</p>

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="privacidade" element={<Privacidade />} />
        <Route
          path="avaliar"
          element={
            <Suspense fallback={loading}>
              <Avaliar />
            </Suspense>
          }
        />
        <Route path="*" element={<EmBreve title="Página não encontrada" />} />
      </Route>
      <Route
        path="admin/*"
        element={
          <Suspense fallback={loading}>
            <AdminRoot />
          </Suspense>
        }
      />
    </Routes>
  )
}
