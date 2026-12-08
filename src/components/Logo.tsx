/** Logo oficial (vetorial, extraída do arquivo do posto). Feita para fundo escuro (verde-petróleo). */
export default function Logo({ className = 'h-10' }: { className?: string }) {
  return (
    <img
      src="/brand/logo-jbrasil.svg"
      alt="Auto Posto J Brasil"
      width={440}
      height={164}
      className={`w-auto select-none ${className}`}
      draggable={false}
    />
  )
}
