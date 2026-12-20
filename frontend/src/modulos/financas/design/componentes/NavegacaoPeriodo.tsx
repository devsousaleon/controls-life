import { useEffect, useRef, useState } from 'react'
import { Box, Button, ButtonBase, IconButton, Popover, Tooltip, Typography } from '@mui/material'
import { dataDaChave, formatarData } from '../../../../compartilhado/funcionalidades/tempo'
import { formatarReais } from '../../dominio/dinheiro'
import type { ResumoMes } from '../../dominio/resumo'

export type Visao = 'mensal' | 'anual'

const nomeCurto = (mes: string) =>
  dataDaChave(`${mes}-01`).toLocaleDateString('pt-BR', { month: 'short' }).replace('.', '')

const mesesDoAno = (ano: string) => Array.from({ length: 12 }, (_, i) => `${ano}-${String(i + 1).padStart(2, '0')}`)

interface TituloProps {
  visao: Visao
  mes: string
  mesAtual: string
  anos: string[]
  aoEscolher: (mes: string) => void
}

/** O título da tela. Clicar nele abre uma grade para escolher o mês ou o ano. */
export function TituloPeriodo({ visao, mes, mesAtual, anos, aoEscolher }: TituloProps) {
  const [ancora, setAncora] = useState<HTMLElement | null>(null)
  const [anoDaGrade, setAnoDaGrade] = useState(mes.slice(0, 4))
  const texto =
    visao === 'mensal' ? formatarData(dataDaChave(`${mes}-01`), { month: 'long', year: 'numeric' }) : mes.slice(0, 4)

  function escolher(novo: string) {
    aoEscolher(novo)
    setAncora(null)
  }

  return (
    <>
      <ButtonBase
        aria-haspopup="dialog"
        aria-label={`${texto}. Escolher ${visao === 'mensal' ? 'mês' : 'ano'}`}
        onClick={(e) => {
          setAnoDaGrade(mes.slice(0, 4))
          setAncora(e.currentTarget)
        }}
        sx={{
          font: 'inherit',
          borderRadius: 2,
          px: 1,
          mx: -1,
          gap: 1,
          '&:hover, &:focus-visible': { bgcolor: 'action.hover' },
        }}
      >
        {texto}
        <Box component="span" aria-hidden sx={{ fontSize: '0.6em', color: 'text.secondary' }}>
          ▼
        </Box>
      </ButtonBase>
      <Popover
        open={ancora !== null}
        anchorEl={ancora}
        onClose={() => setAncora(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
        slotProps={{ paper: { sx: { p: 2, width: 300, borderRadius: '14px' } } }}
      >
        {visao === 'mensal' ? (
          <>
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1 }}>
              <IconButton
                aria-label="Ano anterior"
                onClick={() => setAnoDaGrade(String(Number(anoDaGrade) - 1))}
              >
                ‹
              </IconButton>
              <Typography sx={{ fontWeight: 600 }}>{anoDaGrade}</Typography>
              <IconButton
                aria-label="Próximo ano"
                disabled={anoDaGrade >= mesAtual.slice(0, 4)}
                onClick={() => setAnoDaGrade(String(Number(anoDaGrade) + 1))}
              >
                ›
              </IconButton>
            </Box>
            <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 1 }}>
              {mesesDoAno(anoDaGrade).map((m) => (
                <Button
                  key={m}
                  size="small"
                  disabled={m > mesAtual}
                  variant={m === mes ? 'contained' : 'text'}
                  aria-current={m === mes ? 'date' : undefined}
                  onClick={() => escolher(m)}
                  sx={{ textTransform: 'capitalize' }}
                >
                  {nomeCurto(m)}
                </Button>
              ))}
            </Box>
          </>
        ) : (
          <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 1 }}>
            {anos.map((ano) => (
              <Button
                key={ano}
                size="small"
                variant={ano === mes.slice(0, 4) ? 'contained' : 'text'}
                onClick={() => escolher(`${ano}${mes.slice(4)}`)}
              >
                {ano}
              </Button>
            ))}
          </Box>
        )}
      </Popover>
    </>
  )
}

interface FaixaProps {
  visao: Visao
  mes: string
  mesAtual: string
  anos: string[]
  /** Resumo de cada mês do ano mostrado, para marcar quem teve lucro. */
  meses: ResumoMes[]
  aoEscolher: (mes: string) => void
  aoMover: (sentido: 1 | -1) => void
}

/** Linha com os meses do ano (ou os anos), setas para os lados e a marca de lucro ou prejuízo. */
export function FaixaPeriodos({ visao, mes, mesAtual, anos, meses, aoEscolher, aoMover }: FaixaProps) {
  const ano = mes.slice(0, 4)
  const itens =
    visao === 'mensal'
      ? meses.map((m) => {
          const lucro = m.ganhos - m.gastos
          return {
            chave: m.mes,
            rotulo: nomeCurto(m.mes),
            ativo: m.mes === mes,
            futuro: m.mes > mesAtual,
            marca: m.temRegistro ? (lucro >= 0 ? 'success.main' : 'error.main') : null,
            dica: m.temRegistro
              ? `${lucro >= 0 ? 'Lucro' : 'Prejuízo'} de ${formatarReais(Math.abs(lucro))}`
              : 'Sem lançamentos',
          }
        })
      : anos.map((a) => ({
          chave: `${a}${mes.slice(4)}`,
          rotulo: a,
          ativo: a === ano,
          futuro: false,
          marca: null,
          dica: `Ver ${a}`,
        }))
  const proximoBloqueado = visao === 'mensal' ? mes >= mesAtual : ano >= mesAtual.slice(0, 4)
  const faixa = useRef<HTMLDivElement>(null)

  // Em telas estreitas a faixa rola; mantém o período escolhido à vista.
  useEffect(() => {
    const caixa = faixa.current
    const ativo = caixa?.querySelector<HTMLElement>('[aria-current]')
    if (!caixa || !ativo) return
    caixa.scrollTo({ left: ativo.offsetLeft - caixa.clientWidth / 2 + ativo.offsetWidth / 2, behavior: 'smooth' })
  }, [mes, visao])

  return (
    <Box
      component="nav"
      aria-label={visao === 'mensal' ? 'Meses do ano' : 'Anos'}
      sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}
    >
      <IconButton aria-label={visao === 'mensal' ? 'Mês anterior' : 'Ano anterior'} onClick={() => aoMover(-1)}>
        ‹
      </IconButton>
      <Box
        ref={faixa}
        sx={{
          flex: 1,
          position: 'relative',
          display: 'grid',
          gridAutoFlow: 'column',
          gridAutoColumns: visao === 'mensal' ? 'minmax(52px, 1fr)' : 'minmax(72px, 120px)',
          gap: 0.5,
          overflowX: 'auto',
          scrollbarWidth: 'thin',
          py: 0.5,
        }}
      >
        {itens.map((item) => (
          <Tooltip key={item.chave} title={item.futuro ? 'Ainda não chegou' : item.dica}>
            <span>
              <ButtonBase
                disabled={item.futuro}
                aria-current={item.ativo ? 'date' : undefined}
                onClick={() => aoEscolher(item.chave)}
                sx={{
                  width: '100%',
                  flexDirection: 'column',
                  gap: 0.5,
                  py: 0.75,
                  borderRadius: 2,
                  fontWeight: item.ativo ? 700 : 400,
                  textTransform: 'capitalize',
                  color: item.futuro ? 'text.disabled' : item.ativo ? 'primary.contrastText' : 'text.primary',
                  bgcolor: item.ativo ? 'primary.main' : 'transparent',
                  '&:hover, &:focus-visible': { bgcolor: item.ativo ? 'primary.dark' : 'action.hover' },
                }}
              >
                {item.rotulo}
                {visao === 'mensal' && (
                  <Box
                    component="span"
                    aria-hidden
                    sx={{
                      width: 6,
                      height: 6,
                      borderRadius: '50%',
                      bgcolor: item.marca ?? 'transparent',
                      outline: item.ativo && item.marca ? '2px solid' : 'none',
                      outlineColor: 'primary.contrastText',
                    }}
                  />
                )}
              </ButtonBase>
            </span>
          </Tooltip>
        ))}
      </Box>
      <IconButton
        aria-label={visao === 'mensal' ? 'Próximo mês' : 'Próximo ano'}
        disabled={proximoBloqueado}
        onClick={() => aoMover(1)}
      >
        ›
      </IconButton>
    </Box>
  )
}

/** Diz se a tecla deve trocar de período: só fora de campos, menus e janelas. */
export function teclaDeNavegacao(evento: KeyboardEvent): 1 | -1 | null {
  if (evento.defaultPrevented || evento.altKey || evento.ctrlKey || evento.metaKey || evento.shiftKey) return null
  const alvo = evento.target as HTMLElement | null
  if (alvo?.closest('input, textarea, select, [contenteditable="true"], [role="dialog"], [role="presentation"], [role="slider"]')) {
    return null
  }
  if (evento.key === 'ArrowLeft') return -1
  if (evento.key === 'ArrowRight') return 1
  return null
}
