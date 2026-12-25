import { useEffect, useRef } from 'react'
import { Box, ButtonBase, IconButton, Tooltip, Typography } from '@mui/material'
import { IconeSetaDireita, IconeSetaEsquerda } from '../../../../compartilhado/design/icones'
import { dataDaChave } from '../../../../compartilhado/funcionalidades/tempo'
import { diasDoMes, diaVizinho } from '../../dominio/periodo'

interface Props {
  mes: string
  hoje: string
  /** null mostra o mês inteiro. */
  dia: string | null
  comLancamento: ReadonlySet<string>
  aoEscolher: (dia: string | null) => void
}

/** Os dias do mês. Clicar em um mostra só ele; clicar de novo volta para o mês inteiro. */
export function FaixaDeDias({ mes, hoje, dia, comLancamento, aoEscolher }: Props) {
  const faixa = useRef<HTMLDivElement>(null)
  const emFoco = dia ?? (hoje.startsWith(mes) ? hoje : null)
  const anterior = diaVizinho(dia, mes, -1, hoje)
  const proximo = diaVizinho(dia, mes, 1, hoje)

  // Em telas estreitas a faixa rola; mantém o dia à vista sem mexer na rolagem da página.
  useEffect(() => {
    const caixa = faixa.current
    const alvo = emFoco && caixa?.querySelector<HTMLElement>(`[data-dia="${emFoco}"]`)
    if (caixa && alvo) caixa.scrollLeft = alvo.offsetLeft - (caixa.clientWidth - alvo.clientWidth) / 2
  }, [emFoco])

  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
      <Tooltip title="Voltar um dia">
        <span>
          <IconButton size="small" aria-label="Dia anterior" disabled={!anterior} onClick={() => aoEscolher(anterior)}>
            <IconeSetaEsquerda />
          </IconButton>
        </span>
      </Tooltip>
      <Box ref={faixa} sx={{ position: 'relative', flex: 1, display: 'flex', gap: '2px', overflowX: 'auto', py: 0.5 }}>
        {diasDoMes(mes).map((data) => {
          const escolhido = data === dia
          const ehHoje = data === hoje
          const temLancamento = comLancamento.has(data)
          const nome = dataDaChave(data).toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })
          return (
            <ButtonBase
              key={data}
              data-dia={data}
              aria-label={temLancamento ? `${nome}, com lançamentos` : nome}
              aria-pressed={escolhido}
              aria-current={ehHoje ? 'date' : undefined}
              disabled={data > hoje}
              onClick={() => aoEscolher(escolhido ? null : data)}
              sx={{
                flex: '1 0 31px',
                display: 'grid',
                justifyItems: 'center',
                py: 0.75,
                borderRadius: '10px',
                border: '1.5px solid',
                borderColor: ehHoje ? 'primary.main' : 'transparent',
                color: escolhido ? 'primary.contrastText' : 'text.primary',
                bgcolor: escolhido ? 'primary.main' : 'transparent',
                transition: 'background-color 160ms, transform 160ms',
                '&:hover, &:focus-visible': {
                  bgcolor: escolhido ? 'primary.main' : 'action.hover',
                  transform: 'translateY(-2px)',
                },
                '&:disabled': { opacity: 0.35 },
              }}
            >
              <Typography component="span" sx={{ fontSize: '0.6875rem', opacity: 0.75, textTransform: 'uppercase' }}>
                {dataDaChave(data).toLocaleDateString('pt-BR', { weekday: 'short' }).slice(0, 3)}
              </Typography>
              <Typography component="span" sx={{ fontWeight: 650, lineHeight: 1.3, fontVariantNumeric: 'tabular-nums' }}>
                {Number(data.slice(8))}
              </Typography>
              <Box
                component="span"
                sx={{
                  width: 5,
                  height: 5,
                  borderRadius: '50%',
                  bgcolor: temLancamento ? (escolhido ? 'primary.contrastText' : 'primary.main') : 'transparent',
                }}
              />
            </ButtonBase>
          )
        })}
      </Box>
      <Tooltip title="Avançar um dia">
        <span>
          <IconButton size="small" aria-label="Próximo dia" disabled={!proximo} onClick={() => aoEscolher(proximo)}>
            <IconeSetaDireita />
          </IconButton>
        </span>
      </Tooltip>
    </Box>
  )
}
