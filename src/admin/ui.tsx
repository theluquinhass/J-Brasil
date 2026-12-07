import type { ReactNode } from 'react'
import { StarIcon } from '../components/Icons'

export function Stars({ value, className = 'size-4' }: { value: number; className?: string }) {
  return (
    <span className="inline-flex" role="img" aria-label={`${value} de 5 estrelas`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <StarIcon key={n} className={`${className} ${n <= Math.round(value) ? 'text-brand-yellow-500' : 'text-neutral-200'}`} />
      ))}
    </span>
  )
}

export function PageHeader({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div>
      <h1 className="font-display text-2xl uppercase text-brand-green-800">{title}</h1>
      {children && <p className="mt-1 text-sm text-neutral-600">{children}</p>}
    </div>
  )
}

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  // Fundo branco só quando o chamador não pede outro (classes bg-* conflitantes não têm ordem garantida).
  const bg = /(^|\s)bg-/.test(className) ? '' : 'bg-white'
  return <div className={`rounded-2xl p-4 shadow-sm ring-1 ring-black/5 ${bg} ${className}`}>{children}</div>
}

export function ErrorBox({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm font-semibold text-red-700">
      {message}{' '}
      {onRetry && (
        <button type="button" className="underline" onClick={onRetry}>
          Tentar de novo
        </button>
      )}
    </p>
  )
}
