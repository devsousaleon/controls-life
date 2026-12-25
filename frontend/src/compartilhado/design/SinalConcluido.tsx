import { useEffect, useState } from 'react'
import { useRetorno } from '../funcionalidades/retorno'
import { movimentoReduzido } from './movimento'

const CARREGANDO = 750
const NA_TELA = 1900
const RAIO = 44
const VOLTA = 2 * Math.PI * RAIO

/** O anel vai de 0 a 100% e vira um sinal de concluído. */
function Anel() {
  const [porcento, setPorcento] = useState(() => (movimentoReduzido() ? 100 : 0))
  const [visivel, setVisivel] = useState(true)
  const pronto = porcento === 100

  useEffect(() => {
    let quadro = 0
    const comeco = performance.now()
    function avancar(agora: number) {
      const parte = Math.min(1, Math.max(0, (agora - comeco) / CARREGANDO))
      setPorcento((atual) => Math.max(atual, Math.round(parte * 100)))
      if (parte < 1) quadro = requestAnimationFrame(avancar)
    }
    quadro = requestAnimationFrame(avancar)
    const fim = setTimeout(() => setVisivel(false), NA_TELA)
    return () => {
      cancelAnimationFrame(quadro)
      clearTimeout(fim)
    }
  }, [])

  if (!visivel) return null
  return (
    <div className={pronto ? 'concluido concluido--pronto' : 'concluido'} aria-hidden="true">
      <svg viewBox="0 0 100 100" className="concluido__anel">
        <circle className="concluido__trilho" cx="50" cy="50" r={RAIO} />
        <circle
          className="concluido__progresso"
          cx="50"
          cy="50"
          r={RAIO}
          strokeDasharray={VOLTA}
          strokeDashoffset={VOLTA * (1 - porcento / 100)}
        />
        {pronto && <path className="concluido__sinal" pathLength="1" d="M30 52 44 66 71 36" />}
      </svg>
      <span className="concluido__texto">{pronto ? 'Concluído' : `${porcento}%`}</span>
    </div>
  )
}

/**
 * Aparece quando uma mudança é salva. É só visual: os dados já foram gravados quando ele começa,
 * e ele não impede de continuar usando a tela. O leitor de tela já lê o aviso do RetornoSnackbar.
 */
export function SinalConcluido() {
  const retorno = useRetorno()
  return retorno?.concluido ? <Anel key={retorno.id} /> : null
}
