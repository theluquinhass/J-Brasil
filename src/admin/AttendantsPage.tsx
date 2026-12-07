import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import AttendantAvatar from '../components/AttendantAvatar'
import type { AttendantRow } from '../lib/database.types'
import {
  createAttendant,
  deleteAttendant,
  listAttendants,
  removeAttendantPhoto,
  setAttendantPhoto,
  updateAttendant,
} from './attendantsApi'

const inputClass =
  'w-full rounded-lg border border-neutral-300 bg-white px-3 py-3 focus:border-brand-green-600 focus:outline-none focus:ring-2 focus:ring-brand-green-600/30'
const btn = 'rounded-lg px-3 py-2 text-sm font-semibold disabled:opacity-50'
const btnPrimary = `${btn} bg-brand-green-800 text-white hover:bg-brand-green-900`
const btnGhost = `${btn} border border-neutral-300 bg-white text-neutral-800 hover:bg-neutral-100`

function errorMessage(e: unknown) {
  return e instanceof Error ? e.message : 'Algo deu errado.'
}

function NewAttendantForm({ onCreated }: { onCreated: (a: AttendantRow) => void }) {
  const [name, setName] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [termSigned, setTermSigned] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      let created = await createAttendant(name)
      if (file) {
        try {
          created = await setAttendantPhoto(created, file)
        } catch (photoError) {
          setError(`Frentista cadastrado, mas a foto falhou: ${errorMessage(photoError)}`)
        }
      }
      onCreated(created)
      setName('')
      setFile(null)
      setTermSigned(false)
      if (fileRef.current) fileRef.current.value = ''
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-3 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-black/5">
      <h2 className="font-display text-lg uppercase text-brand-green-800">Novo frentista</h2>
      <label className="block">
        <span className="text-sm font-semibold">Nome de exibição</span>
        <input
          required
          maxLength={40}
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Ex.: João"
          className={`mt-1 ${inputClass}`}
        />
        <span className="mt-1 block text-xs text-neutral-500">Aparece para o cliente. Use só o primeiro nome.</span>
      </label>
      <label className="block">
        <span className="text-sm font-semibold">Foto (opcional)</span>
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          onChange={(e) => setFile(e.target.files?.[0] ?? null)}
          className="mt-1 block w-full text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-brand-green-100 file:px-3 file:py-2 file:font-semibold file:text-brand-green-800"
        />
        <span className="mt-1 block text-xs text-neutral-500">Ela é cortada em quadrado 400×400.</span>
      </label>
      {file && (
        <label className="flex gap-2 rounded-lg bg-brand-yellow-300/60 p-3 text-sm">
          <input
            type="checkbox"
            required
            checked={termSigned}
            onChange={(e) => setTermSigned(e.target.checked)}
            className="mt-0.5 size-5 shrink-0 accent-brand-green-700"
          />
          <span>
            O frentista assinou o <strong>termo de uso de imagem</strong> (modelo em docs/termo-uso-imagem.md) e o posto
            guarda a via assinada.
          </span>
        </label>
      )}
      {error && (
        <p role="alert" className="text-sm font-semibold text-red-700">
          {error}
        </p>
      )}
      <button type="submit" disabled={busy || !name.trim() || (file !== null && !termSigned)} className={`${btnPrimary} w-full py-3 sm:w-auto`}>
        {busy ? 'Salvando…' : 'Cadastrar'}
      </button>
    </form>
  )
}

function AttendantCard({
  attendant,
  onChange,
  onDeleted,
}: {
  attendant: AttendantRow
  onChange: (a: AttendantRow) => void
  onDeleted: (id: string) => void
}) {
  const [editing, setEditing] = useState(false)
  const [name, setName] = useState(attendant.display_name)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  async function run(action: () => Promise<void>) {
    setBusy(true)
    setError(null)
    try {
      await action()
    } catch (e) {
      setError(errorMessage(e))
    } finally {
      setBusy(false)
    }
  }

  return (
    <li className={`rounded-2xl bg-white p-4 shadow-sm ring-1 ring-black/5 ${attendant.active ? '' : 'opacity-70'}`}>
      <div className="flex items-start gap-4">
        <AttendantAvatar name={attendant.display_name} photoPath={attendant.photo_path} className="size-20 shrink-0" />
        <div className="min-w-0 flex-1">
          {editing ? (
            <form
              className="flex gap-2"
              onSubmit={(e) => {
                e.preventDefault()
                run(async () => {
                  onChange(await updateAttendant(attendant.id, { display_name: name.trim() }))
                  setEditing(false)
                })
              }}
            >
              <input
                required
                maxLength={40}
                value={name}
                onChange={(e) => setName(e.target.value)}
                aria-label="Nome de exibição"
                className={inputClass}
                autoFocus
              />
              <button type="submit" disabled={busy || !name.trim()} className={btnPrimary}>
                Salvar
              </button>
            </form>
          ) : (
            <p className="truncate text-lg font-semibold">{attendant.display_name}</p>
          )}
          <p className={`mt-1 text-sm font-semibold ${attendant.active ? 'text-brand-green-700' : 'text-neutral-500'}`}>
            {attendant.active ? 'Ativo — aparece para o cliente' : 'Inativo — escondido do cliente'}
          </p>
          {attendant.image_consent_at && (
            <p className="text-xs text-neutral-500">
              Termo de imagem confirmado em {new Date(attendant.image_consent_at).toLocaleDateString('pt-BR')}
            </p>
          )}
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        {!editing && (
          <button type="button" className={btnGhost} disabled={busy} onClick={() => setEditing(true)}>
            Editar nome
          </button>
        )}
        {editing && (
          <button
            type="button"
            className={btnGhost}
            onClick={() => {
              setName(attendant.display_name)
              setEditing(false)
            }}
          >
            Cancelar
          </button>
        )}
        <button
          type="button"
          className={btnGhost}
          disabled={busy}
          onClick={() => {
            if (
              !attendant.image_consent_at &&
              !window.confirm(
                `${attendant.display_name} assinou o termo de uso de imagem? Só publique a foto com a via assinada guardada no posto.`,
              )
            )
              return
            fileRef.current?.click()
          }}
        >
          {attendant.photo_path ? 'Trocar foto' : 'Adicionar foto'}
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0]
            e.target.value = ''
            if (file) run(async () => onChange(await setAttendantPhoto(attendant, file)))
          }}
        />
        {attendant.photo_path && (
          <button
            type="button"
            className={btnGhost}
            disabled={busy}
            onClick={() => run(async () => onChange(await removeAttendantPhoto(attendant)))}
          >
            Remover foto
          </button>
        )}
        <button
          type="button"
          className={btnGhost}
          disabled={busy}
          onClick={() => run(async () => onChange(await updateAttendant(attendant.id, { active: !attendant.active })))}
        >
          {attendant.active ? 'Desativar' : 'Ativar'}
        </button>
        <button
          type="button"
          className={`${btn} text-red-700 hover:bg-red-50`}
          disabled={busy}
          onClick={() => {
            if (!window.confirm(`Excluir ${attendant.display_name}? Isso não pode ser desfeito.`)) return
            run(async () => {
              await deleteAttendant(attendant)
              onDeleted(attendant.id)
            })
          }}
        >
          Excluir
        </button>
      </div>

      {busy && <p className="mt-2 text-sm text-neutral-500">Salvando…</p>}
      {error && (
        <p role="alert" className="mt-2 text-sm font-semibold text-red-700">
          {error}
        </p>
      )}
    </li>
  )
}

export default function AttendantsPage() {
  const [items, setItems] = useState<AttendantRow[] | null>(null)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(() => {
    listAttendants()
      .then((rows) => {
        setItems(rows)
        setError(null)
      })
      .catch((e) => setError(errorMessage(e)))
  }, [])

  useEffect(load, [load])

  const sort = (rows: AttendantRow[]) =>
    [...rows].sort((a, b) => Number(b.active) - Number(a.active) || a.display_name.localeCompare(b.display_name, 'pt-BR'))

  return (
    <main className="mx-auto max-w-4xl space-y-6 px-4 py-6">
      <div>
        <h1 className="font-display text-2xl uppercase text-brand-green-800">Frentistas</h1>
        <p className="mt-1 text-sm text-neutral-600">
          Quem está ativo aparece com foto na tela de avaliação. Desative quem saiu do posto: as avaliações antigas
          continuam guardadas.
        </p>
      </div>

      <NewAttendantForm onCreated={(a) => setItems((prev) => sort([...(prev ?? []), a]))} />

      {error && (
        <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm font-semibold text-red-700">
          {error}{' '}
          <button type="button" className="underline" onClick={load}>
            Tentar de novo
          </button>
        </p>
      )}
      {items === null && !error && <p className="text-neutral-500">Carregando…</p>}
      {items?.length === 0 && <p className="text-neutral-600">Nenhum frentista cadastrado ainda.</p>}
      {items && items.length > 0 && (
        <ul className="grid gap-3 sm:grid-cols-2">
          {items.map((a) => (
            <AttendantCard
              key={a.id}
              attendant={a}
              onChange={(next) => setItems((prev) => sort((prev ?? []).map((x) => (x.id === next.id ? next : x))))}
              onDeleted={(id) => setItems((prev) => (prev ?? []).filter((x) => x.id !== id))}
            />
          ))}
        </ul>
      )}
    </main>
  )
}
