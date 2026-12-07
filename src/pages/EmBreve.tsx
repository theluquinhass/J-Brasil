import { Link } from 'react-router'

export default function EmBreve({ title }: { title: string }) {
  return (
    <main className="mx-auto max-w-3xl px-4 py-16 text-center">
      <h1 className="font-display text-3xl uppercase text-brand-green-800">{title}</h1>
      <p className="mt-3 text-neutral-700">Esta parte do site ainda está sendo preparada.</p>
      <Link to="/" className="mt-6 inline-block font-semibold text-brand-green-700 underline underline-offset-4">
        Voltar ao início
      </Link>
    </main>
  )
}
