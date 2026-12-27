import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { Box, ButtonBase, Checkbox, Typography } from '@mui/material'
import { formatarHorario } from '../../../../../compartilhado/funcionalidades/tempo'
import type { Agora } from '../../../../../compartilhado/funcionalidades/useAgora'
import type { Ocorrencia } from '../../../dominio/agenda'
import { deslocar, distribuir, MINIMO_VISIVEL, type Bloco } from '../../../dominio/linhaDoTempo'
import { alternarConclusao, reagendar } from '../../../funcionalidades/acoes'
import { CORES, horarioDaTarefa } from '../../../funcionalidades/textos'
import { useRotina } from '../../../funcionalidades/useRotina'
import { MenuTarefa } from '../../componentes/MenuTarefa'

/** Pixels por minuto. */
const ESCALA = 1.2
const ALTURA = 24 * 60 * ESCALA
const LARGURA_HORAS = 56
/** Movimento mínimo do mouse para virar arraste, e não clique. */
const FOLGA = 5

interface Props {
  ocorrencias: Ocorrencia[]
  dia: string
  agora: Agora
  aoEditar: (ocorrencia: Ocorrencia) => void
}

/** O dia em horas. Arrastar uma tarefa muda o horário dela; as que se cruzam ficam lado a lado. */
export function LinhaDoTempo({ ocorrencias, dia, agora, aoEditar }: Props) {
  const area = useRef<HTMLDivElement>(null)
  const { categorias } = useRotina()
  const [arraste, setArraste] = useState<{ id: string; de: number; pixels: number } | null>(null)
  const arrastou = useRef(false)
  const blocos = distribuir(ocorrencias)
  const hoje = dia === agora.dia

  // Abre perto do que interessa: a hora atual ou a primeira tarefa.
  useEffect(() => {
    const foco = hoje ? agora.minutos : (blocos[0]?.inicio ?? 7 * 60)
    area.current?.scrollTo({ top: Math.max(0, foco - 75) * ESCALA })
    // Só ao trocar de dia; seguir o relógio tiraria a tela do lugar.
  }, [dia])

  // A rolagem durante o arraste também conta.
  const posicao = (evento: PointerEvent) => evento.clientY + (area.current?.scrollTop ?? 0)

  function mover(evento: PointerEvent) {
    if (!arraste) return
    const pixels = posicao(evento) - arraste.de
    if (Math.abs(pixels) >= FOLGA) arrastou.current = true
    if (arrastou.current) setArraste({ ...arraste, pixels })
  }

  function soltar(bloco: Bloco) {
    if (arraste && arrastou.current) reagendar(bloco, arraste.pixels / ESCALA)
    setArraste(null)
  }

  return (
    <Box
      ref={area}
      role="group"
      aria-label="Horários do dia"
      sx={{ position: 'relative', height: 560, overflowY: 'auto', mt: 1.5 }}
    >
      <Box sx={{ position: 'relative', height: ALTURA }}>
        {Array.from({ length: 24 }, (_, hora) => (
          <Box
            key={hora}
            aria-hidden="true"
            sx={{ position: 'absolute', top: hora * 60 * ESCALA, left: 0, right: 0, borderTop: 1, borderColor: 'divider' }}
          >
            <Typography variant="body2" color="textSecondary" sx={{ fontSize: '0.75rem', pt: 0.25 }}>
              {formatarHorario(hora * 60)}
            </Typography>
          </Box>
        ))}
        <Box sx={{ position: 'absolute', top: 0, bottom: 0, left: LARGURA_HORAS, right: 8 }}>
          {blocos.map((bloco) => {
            const { ocorrencia, inicio, fim, coluna, colunas, conflito } = bloco
            const { tarefa, situacao } = ocorrencia
            const encerrada = situacao === 'concluida' || situacao === 'pulada'
            const movendo = arraste?.id === tarefa.id && arrastou.current
            const destino = movendo ? deslocar(bloco, arraste.pixels / ESCALA) : null
            const cor = categorias.find((c) => c.id === tarefa.categoriaId)?.cor
            const tom = cor ? CORES[cor].valor : 'var(--mui-palette-primary-main)'
            const altura = Math.max(MINIMO_VISIVEL, fim - inicio) * ESCALA
            return (
              <Box
                key={tarefa.id}
                sx={{
                  position: 'absolute',
                  zIndex: movendo ? 2 : 1,
                  height: altura - 2,
                  overflow: 'hidden',
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: 0.5,
                  px: 0.5,
                  border: 1,
                  borderColor: conflito ? 'warning.main' : tom,
                  borderRadius: '8px',
                  bgcolor: `color-mix(in srgb, ${tom} 20%, var(--mui-palette-background-paper))`,
                }}
                // Muda a cada movimento do mouse, então não passa pelo gerador de classes do sx.
                style={{
                  top: (destino?.inicio ?? inicio) * ESCALA,
                  left: `${(coluna / colunas) * 100}%`,
                  width: `calc(${100 / colunas}% - 4px)`,
                }}
              >
                <Checkbox
                  size="small"
                  checked={situacao === 'concluida'}
                  sx={{ p: 0.125 }}
                  slotProps={{ input: { 'aria-label': `Concluir ${tarefa.nome}` } }}
                  onChange={() => alternarConclusao(ocorrencia)}
                />
                <ButtonBase
                  onPointerDown={(evento) => {
                    arrastou.current = false
                    // No toque, arrastar rola a tela.
                    if (encerrada || evento.button !== 0 || evento.pointerType === 'touch') return
                    evento.currentTarget.setPointerCapture(evento.pointerId)
                    setArraste({ id: tarefa.id, de: posicao(evento), pixels: 0 })
                  }}
                  onPointerMove={mover}
                  onPointerUp={() => soltar(bloco)}
                  onPointerCancel={() => setArraste(null)}
                  onClick={() => {
                    if (!arrastou.current) aoEditar(ocorrencia)
                    arrastou.current = false
                  }}
                  sx={{
                    flex: 1,
                    minWidth: 0,
                    alignSelf: 'stretch',
                    flexDirection: 'column',
                    alignItems: 'stretch',
                    justifyContent: 'flex-start',
                    textAlign: 'left',
                    borderRadius: 0.5,
                    cursor: encerrada ? 'pointer' : movendo ? 'grabbing' : 'grab',
                    '&:focus-visible': { outline: '2px solid', outlineColor: 'text.primary', outlineOffset: -2 },
                  }}
                >
                  <Typography
                    component="span"
                    noWrap
                    sx={{
                      fontSize: '0.875rem',
                      lineHeight: 1.6,
                      color: encerrada ? 'text.secondary' : 'text.primary',
                      textDecoration: encerrada ? 'line-through' : 'none',
                    }}
                  >
                    {tarefa.nome}
                  </Typography>
                  <Typography component="span" noWrap variant="body2" color="textSecondary" sx={{ fontSize: '0.75rem' }}>
                    {horarioDaTarefa(destino ?? tarefa)}
                    {conflito && (
                      <Box component="span" sx={{ color: 'warning.main' }}>
                        {' · Conflito de horário'}
                      </Box>
                    )}
                  </Typography>
                </ButtonBase>
                {colunas <= 2 && <MenuTarefa justo ocorrencia={ocorrencia} hoje={agora.dia} aoEditar={aoEditar} />}
              </Box>
            )
          })}
        </Box>
        {hoje && (
          <Box
            role="img"
            aria-label={`Agora são ${formatarHorario(agora.minutos)}`}
            style={{ top: agora.minutos * ESCALA }}
            sx={{
              position: 'absolute',
              left: LARGURA_HORAS - 8,
              right: 0,
              height: 2,
              bgcolor: 'error.main',
              // Atrás das tarefas, para não parecer que o nome está riscado.
              zIndex: 0,
              pointerEvents: 'none',
            }}
          />
        )}
      </Box>
    </Box>
  )
}
