import type { CSSProperties } from 'react'
import { paginas, type PaginaId } from '../navegacao/paginas'

export function SwitchModulos({ ativo }: { ativo: PaginaId }) {
  const posicao = {
    '--total': paginas.length,
    '--indice': paginas.findIndex((m) => m.id === ativo),
  } as CSSProperties

  return (
    <nav className="switch" aria-label="Módulos" style={posicao}>
      <span className="switch__marcador" aria-hidden="true" />
      {paginas.map((m) => (
        <a
          key={m.id}
          className="switch__opcao"
          href={`#/${m.id}`}
          aria-current={m.id === ativo ? 'page' : undefined}
        >
          {m.nome}
        </a>
      ))}
    </nav>
  )
}
