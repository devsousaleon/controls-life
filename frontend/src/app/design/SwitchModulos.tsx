import type { CSSProperties } from 'react'
import { modulos, type ModuloId } from '../navegacao/modulos'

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
          {m.nome}
        </a>
      ))}
    </nav>
  )
}
