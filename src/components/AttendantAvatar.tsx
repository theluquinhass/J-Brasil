import { attendantPhotoUrl } from '../lib/supabase'

type Props = { name: string; photoPath: string | null; className?: string }

/** Foto do frentista; sem foto, mostra a inicial do nome. */
export default function AttendantAvatar({ name, photoPath, className = 'size-16' }: Props) {
  const url = attendantPhotoUrl(photoPath)
  if (url) {
    return <img src={url} alt="" width={400} height={400} loading="lazy" className={`${className} rounded-xl object-cover`} />
  }
  return (
    <div
      aria-hidden="true"
      className={`${className} flex items-center justify-center rounded-xl bg-brand-green-100 font-display text-2xl text-brand-green-800`}
    >
      {name.trim().charAt(0).toUpperCase() || '?'}
    </div>
  )
}
