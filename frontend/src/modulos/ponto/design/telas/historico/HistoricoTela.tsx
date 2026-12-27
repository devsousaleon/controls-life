import { useState, type ReactNode } from 'react'
import { Box, Button, Typography } from '@mui/material'
import { Cartao } from '../../../../../compartilhado/design/Cartao'
import { Indicador } from '../../../../../compartilhado/design/Indicador'
import { PaginaModulo } from '../../../../../compartilhado/design/PaginaModulo'
import {
  dataDaChave,
  formatarData,
  formatarDuracao,
  formatarSaldo,
  somarMeses,
} from '../../../../../compartilhado/funcionalidades/tempo'
import { calcularBanco, listarMes, resumir } from '../../../dominio/resumo'
import { exportarCsv } from '../../../funcionalidades/exportarCsv'
import { exportarPdf } from '../../../funcionalidades/exportarPdf'
import { useTurno } from '../../../funcionalidades/useTurno'
import { RegistroDialog } from '../../componentes/RegistroDialog'
import { BancoHoras } from './BancoHoras'
import { CalendarioSaldos } from './CalendarioSaldos'
import { GraficoHoras } from './GraficoHoras'
import { TabelaRegistros } from './TabelaRegistros'

export default function HistoricoTela({ seletor }: { seletor: ReactNode }) {
  const { agora, dados, turno } = useTurno()
  const mesAtual = agora.dia.slice(0, 7)
  const [mes, setMes] = useState(mesAtual)
  const [editando, setEditando] = useState<{ data: string; novo: boolean } | null>(null)

  const linhas = listarMes(dados, mes, { dia: turno.data, minutos: turno.minutos })
  const resumo = resumir(linhas)
  const completos =
    resumo.diasCompletos === 1 ? '1 dia completo' : `${resumo.diasCompletos} dias completos`

  return (
    <PaginaModulo
      titulo="Histórico de ponto"
      descricao={formatarData(dataDaChave(`${mes}-01`), { month: 'long', year: 'numeric' })}
      acoes={
        <>
          <Box sx={{ bgcolor: 'background.paper', borderRadius: 1 }}>
            <Button onClick={() => setMes(somarMeses(mes, -1))}>Mês anterior</Button>
            <Button onClick={() => setMes(somarMeses(mes, 1))}>
              Próximo mês
            </Button>
          </Box>
          {seletor}
        </>
      }
    >
      <Box sx={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: 2.5 }}>
        <Box
          sx={{ display: 'grid', gap: 2.5, gridTemplateColumns: { xs: '1fr', sm: 'repeat(3, 1fr)' } }}
        >
          <Indicador
            nome="Horas trabalhadas"
            valor={formatarDuracao(resumo.total)}
            detalhe={completos}
          />
          <Indicador
            nome="Saldo de horas"
            valor={formatarSaldo(resumo.saldo)}
            detalhe="Em relação à sua jornada"
          />
          <Indicador
            nome="Média por dia"
            valor={resumo.media === null ? '--' : formatarDuracao(resumo.media)}
            detalhe="Nos dias completos"
          />
        </Box>
        <BancoHoras mes={mes} hoje={agora.dia} />
        <Cartao>
          <Typography variant="h2" sx={{ mb: 1.5 }}>
            Calendário
          </Typography>
          <CalendarioSaldos
            mes={mes}
            hoje={turno.data}
            linhas={linhas}
            aoAbrir={(data) => setEditando({ data, novo: false })}
          />
        </Cartao>
        {linhas.some((l) => l.total > 0) && (
          <Cartao>
            <Typography variant="h2">Horas por dia</Typography>
            <GraficoHoras linhas={linhas.filter((l) => l.total > 0)} />
          </Cartao>
        )}
        <Cartao>
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, alignItems: 'center', mb: 1 }}>
            <Typography variant="h2" sx={{ mr: 'auto' }}>
              Registros
            </Typography>
            {linhas.length > 0 && (
              <>
                <Button onClick={() => exportarPdf(linhas, mes, calcularBanco(dados, mes).total)}>
                  Folha em PDF
                </Button>
                <Button onClick={() => exportarCsv(linhas, mes)}>Exportar CSV</Button>
              </>
            )}
            <Button
              variant="outlined"
              onClick={() =>
                setEditando({ data: mes === mesAtual ? agora.dia : `${mes}-01`, novo: true })
              }
            >
              Adicionar dia
            </Button>
          </Box>
          {linhas.length > 0 ? (
            <TabelaRegistros
              linhas={linhas}
              hoje={turno.data}
              aoCorrigir={(data) => setEditando({ data, novo: false })}
            />
          ) : (
            <Typography color="textSecondary" sx={{ py: 5, textAlign: 'center' }}>
              Nenhum ponto registrado neste mês. Os dias aparecem aqui quando você bate o ponto.
            </Typography>
          )}
        </Cartao>
      </Box>
      {editando && (
        <RegistroDialog
          dataInicial={editando.data}
          escolherData={editando.novo}
          aoFechar={() => setEditando(null)}
        />
      )}
    </PaginaModulo>
  )
}
