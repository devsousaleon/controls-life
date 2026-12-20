import type { CSSProperties, ReactNode } from 'react'
import { modulos, type ModuloId } from '../navegacao/modulos'

/** Traços de 24×24, desenhados com a cor do texto. */
const icones: Record<ModuloId, ReactNode> = {
  // Moeda
  financas: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M15.5 8.5h-5a2 2 0 0 0 0 4h3a2 2 0 0 1 0 4h-5M12 6.5v11" />
    </>
  ),
  // Calendário
  rotina: (
    <>
      <rect x="3.5" y="4.5" width="17" height="16" rx="2" />
      <path d="M8 2.5v4M16 2.5v4M3.5 10h17M8 14h.01M12 14h.01M16 14h.01M8 17h.01M12 17h.01" />
    </>
  ),
  // Digital
  ponto: (
    <path d="M12 10a2 2 0 0 0-2 2c0 1-.1 2.5-.26 4M14 13.1c0 2.4 0 6.4-1 8.9M17.3 21c.12-.6.43-2.3.5-3M2 12a10 10 0 0 1 18-6M2 16h.01M21.8 16c.2-2 .13-5.35 0-6M5 19.5C5.5 18 6 15 6 12a6 6 0 0 1 .34-2M8.65 22c.21-.66.45-1.32.57-2M9 6.8a6 6 0 0 1 9 5.2v2" />
  ),
}

export function SwitchModulos({ ativo }: { ativo: ModuloId }) {
  const posicao = {
    '--total': modulos.length,
    '--indice': modulos.findIndex((m) => m.id === ativo),
  } as CSSProperties

  return (
    <nav className="switch" aria-label="Módulos" style={posicao}>
      <span className="switch__marcador" aria-hidden="true" />
      {modulos.map((m) => (
        <a
          key={m.id}
          className="switch__opcao"
          href={`#/${m.id}`}
          aria-current={m.id === ativo ? 'page' : undefined}
        >
          <svg
            className="switch__icone"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            {icones[m.id]}
          </svg>
          {m.nome}
        </a>
      ))}
    </nav>
  )
}
