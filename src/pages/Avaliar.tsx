import { Link } from 'react-router'
import TeamGrid from '../components/TeamGrid'

// Provisória da Fase 2: mostra a equipe ativa. O fluxo de avaliação entra na Fase 3.
export default function Avaliar() {
  return (
    <main className="mx-auto max-w-3xl px-4 py-8">
      <h1 className="font-display text-3xl uppercase text-brand-green-800">Avaliar o atendimento</h1>
      <p className="mt-2 text-neutral-700">A avaliação estará disponível em breve. Conheça a nossa equipe:</p>
      <div className="mt-6">
        <TeamGrid />
      </div>
      <Link to="/" className="mt-8 inline-block font-semibold text-brand-green-700 underline underline-offset-4">
        Voltar ao início
      </Link>
    </main>
  )
}
