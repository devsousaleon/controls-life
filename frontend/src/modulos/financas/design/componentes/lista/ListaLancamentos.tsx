import { Fragment, useState } from 'react'
import { Box, Button, Typography } from '@mui/material'
import { Cartao } from '../../../../../compartilhado/design/Cartao'
import { dataDaChave, formatarData } from '../../../../../compartilhado/funcionalidades/tempo'
import { agruparPorDia, filtrar } from '../../../dominio/filtros'
import { resumir } from '../../../dominio/resumo'
import type { Lancamento } from '../../../dominio/tipos'
import { exportarCsv } from '../../../funcionalidades/exportarCsv'
import { useFinancas } from '../../../funcionalidades/useFinancas'
import { useFiltros } from '../../../funcionalidades/useFiltros'
import { useReais } from '../../../funcionalidades/useReais'
import { BarraSelecao } from './BarraSelecao'
import { FiltrosLancamentos } from './FiltrosLancamentos'
import { ItemLancamento } from './ItemLancamento'

/** Para rolar a página até a lista. */
export const ID_DA_LISTA = 'lancamentos'

const POR_VEZ = 100

interface Props {
  /** Lançamentos do período aberto. */
  lancamentos: Lancamento[]
  /** Usado no nome do arquivo exportado. */
  periodo: string
  aoEditar: (lancamento: Lancamento) => void
}

export function ListaLancamentos({ lancamentos, periodo, aoEditar }: Props) {
  const livro = useFinancas()
  const reais = useReais()
  const { filtros } = useFiltros()
  const [limite, setLimite] = useState(POR_VEZ)
  /** null fora do modo de seleção. */
  const [marcados, setMarcados] = useState<ReadonlySet<string> | null>(null)

  const encontrados = filtrar(filtros.todoHistorico ? livro.lancamentos : lancamentos, filtros)
  // O que saiu do filtro deixa de estar selecionado: só muda o que está na lista.
  const selecionados = encontrados.filter((l) => marcados?.has(l.id))
  const visiveis = encontrados.slice(0, limite)
  const porData = filtros.ordem === 'recentes' || filtros.ordem === 'antigos'
  const totais = resumir(encontrados)

  function clicar(l: Lancamento) {
    if (!marcados) {
      aoEditar(l)
      return
    }
    const novos = new Set(marcados)
    if (!novos.delete(l.id)) novos.add(l.id)
    setMarcados(novos)
  }

  const item = (l: Lancamento) => (
    <ItemLancamento
      key={l.id}
      lancamento={l}
      mostrarData={!porData}
      marcado={marcados && marcados.has(l.id)}
      aoClicar={() => clicar(l)}
    />
  )

  function rotuloDoDia(data: string) {
    const doAno = data.slice(0, 4) === lancamentos[0]?.data.slice(0, 4) && !filtros.todoHistorico
    return formatarData(dataDaChave(data), {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      ...(!doAno && { year: 'numeric' }),
    })
  }

  return (
    <Cartao id={ID_DA_LISTA} sx={{ scrollMarginTop: 110 }}>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', mb: 1.5 }}>
        <Typography variant="h2" sx={{ mr: 'auto' }}>
          Lançamentos
        </Typography>
        {encontrados.length > 0 && (
          <>
            {!marcados && <Button onClick={() => setMarcados(new Set())}>Selecionar</Button>}
            <Button onClick={() => exportarCsv(encontrados, filtros.todoHistorico ? 'historico' : periodo)}>
              Exportar CSV
            </Button>
          </>
        )}
      </Box>
      {livro.lancamentos.length > 0 && <FiltrosLancamentos />}
      {marcados && (
        <BarraSelecao
          selecionados={selecionados}
          total={encontrados.length}
          aoSelecionarTodos={() => setMarcados(new Set(encontrados.map((l) => l.id)))}
          aoConcluir={() => setMarcados(null)}
        />
      )}
      {encontrados.length === 0 ? (
        <Typography color="textSecondary" sx={{ py: 4, textAlign: 'center' }}>
          {lancamentos.length === 0 && !filtros.todoHistorico
            ? 'Nenhum lançamento neste período.'
            : 'Nenhum lançamento encontrado com esses filtros.'}
        </Typography>
      ) : (
        <Typography variant="body2" color="textSecondary" aria-live="polite" sx={{ mb: 1 }}>
          {[
            encontrados.length === 1 ? '1 lançamento' : `${encontrados.length} lançamentos`,
            totais.gastos > 0 && `gastos ${reais(totais.gastos)}`,
            totais.ganhos > 0 && `ganhos ${reais(totais.ganhos)}`,
            totais.investido !== 0 && `investido ${reais(totais.investido)}`,
          ]
            .filter(Boolean)
            .join(' · ')}
        </Typography>
      )}
      <Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0 }}>
        {porData
          ? agruparPorDia(visiveis).map(({ data, total, itens }) => (
              <Fragment key={data}>
                <Box
                  component="li"
                  sx={{ display: 'flex', justifyContent: 'space-between', gap: 2, px: 0.5, pt: 2, pb: 0.5 }}
                >
                  <Typography variant="body2" sx={{ fontWeight: 600 }}>
                    {rotuloDoDia(data)}
                  </Typography>
                  <Typography variant="body2" color="textSecondary" sx={{ fontVariantNumeric: 'tabular-nums' }}>
                    {total > 0 ? '+ ' : total < 0 ? '− ' : ''}
                    {reais(Math.abs(total))}
                  </Typography>
                </Box>
                {itens.map(item)}
              </Fragment>
            ))
          : visiveis.map(item)}
      </Box>
      {encontrados.length > limite && (
        <Button fullWidth sx={{ mt: 1 }} onClick={() => setLimite(limite + POR_VEZ)}>
          Mostrar mais {Math.min(POR_VEZ, encontrados.length - limite)}
        </Button>
      )}
    </Cartao>
  )
}
