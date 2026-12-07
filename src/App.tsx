import { lazy, Suspense } from 'react'
import { Route, Routes } from 'react-router'
import Layout from './components/Layout'
import Avaliar from './pages/Avaliar'
import EmBreve from './pages/EmBreve'
import Home from './pages/Home'
import Privacidade from './pages/Privacidade'

const AdminRoot = lazy(() => import('./admin/AdminRoot'))

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="privacidade" element={<Privacidade />} />
        <Route path="avaliar" element={<Avaliar />} />
        <Route path="*" element={<EmBreve title="Página não encontrada" />} />
      </Route>
      <Route
        path="admin/*"
        element={
          <Suspense fallback={<p className="p-8 text-center text-neutral-500">Carregando…</p>}>
            <AdminRoot />
          </Suspense>
        }
      />
    </Routes>
  )
}
