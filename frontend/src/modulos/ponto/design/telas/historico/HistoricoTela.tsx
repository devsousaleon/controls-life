import { useState, type ReactNode } from 'react'
import { Alert, Box, Button, Typography } from '@mui/material'
import { Cartao } from '../../../../../compartilhado/design/Cartao'
import { GradeMeses } from '../../../../../compartilhado/design/GradeMeses'
import { Indicador } from '../../../../../compartilhado/design/Indicador'
import { PaginaModulo } from '../../../../../compartilhado/design/PaginaModulo'
import { SeletorPeriodo } from '../../../../../compartilhado/design/SeletorPeriodo'
import { useEstadoDaTela } from '../../../../../compartilhado/funcionalidades/estadoDaTela'
import {
  dataDaChave,
  formatarData,
  formatarDuracao,
  formatarSaldo,
  somarMeses,
} from '../../../../../compartilhado/funcionalidades/tempo'
import { useAgora } from '../../../../../compartilhado/funcionalidades/useAgora'
import { useAtalhos } from '../../../../../compartilhado/funcionalidades/useAtalhos'
import { META_DIARIA } from '../../../dominio/jornada'
import { diasIncompletos, listarMes, resumir, saldoAcumulado } from '../../../dominio/resumo'
import { exportarCsv } from '../../../funcionalidades/exportarCsv'
import { usePonto } from '../../../funcionalidades/usePonto'
import { RegistroDialog } from '../../componentes/RegistroDialog'
import { GraficoHoras } from './GraficoHoras'
import { TabelaRegistros } from './TabelaRegistros'

export default function HistoricoTela({ seletor }: { seletor: ReactNode }) {
  const agora = useAgora()
  const { dias } = usePonto()
  const mesAtual = agora.dia.slice(0, 7)
  // Enquanto a pessoa não navega, acompanha o mês atual.
  const [escolhido, setEscolhido] = useEstadoDaTela<string | null>('ponto:mes', null)
  const mes = escolhido ?? mesAtual
  const irPara = (novo: string) => setEscolhido(novo >= mesAtual ? null : novo)
  const [editando, setEditando] = useState<{ data: string; novo: boolean } | null>(null)

  const linhas = listarMes(dias, mes, agora)
  const resumo = resumir(linhas)
  const incompletos = diasIncompletos(linhas, agora.dia)
  const adicionarDia = () =>
    setEditando({ data: mes === mesAtual ? agora.dia : `${mes}-01`, novo: true })
  useAtalhos({ n: adicionarDia })
  const completos =
    resumo.diasCompletos === 1 ? '1 dia completo' : `${resumo.diasCompletos} dias completos`

  return (
    <PaginaModulo
      titulo={
        <SeletorPeriodo
          titulo={formatarData(dataDaChave(`${mes}-01`), { month: 'long', year: 'numeric' })}
          aoAnterior={() => irPara(somarMeses(mes, -1))}
          aoProximo={mes < mesAtual ? () => irPara(somarMeses(mes, 1)) : undefined}
          aoHoje={mes < mesAtual ? () => setEscolhido(null) : undefined}
        >
          {(fechar) => (
            <GradeMeses
              mes={mes}
              maximo={mesAtual}
              comRegistro={new Set(Object.keys(dias).map((data) => data.slice(0, 7)))}
              aoEscolher={(novo) => {
                irPara(novo)
                fechar()
              }}
            />
          )}
        </SeletorPeriodo>
      }
      descricao="Histórico de ponto"
      acoes={seletor}
    >
      <Box sx={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: 2.5 }}>
        <Box
          sx={{ display: 'grid', gap: 2.5, gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', md: 'repeat(4, 1fr)' } }}
        >
          <Indicador
            nome="Horas trabalhadas"
            valor={formatarDuracao(resumo.total)}
            detalhe={completos}
          />
          <Indicador
            nome="Saldo do mês"
            valor={formatarSaldo(resumo.saldo)}
            detalhe={`Em relação a ${META_DIARIA / 60}h por dia completo`}
          />
          <Indicador
            nome="Saldo acumulado"
            valor={formatarSaldo(saldoAcumulado(dias, mes))}
            detalhe={mes === mesAtual ? 'Todos os dias completos' : 'Até o fim deste mês'}
          />
          <Indicador
            nome="Média por dia"
            valor={resumo.media === null ? '--' : formatarDuracao(resumo.media)}
            detalhe={`Meta de ${META_DIARIA / 60}h`}
          />
        </Box>
        {incompletos.length > 0 && (
          <Alert severity="warning">
            {incompletos.length === 1
              ? '1 dia está incompleto e não entra no saldo.'
              : `${incompletos.length} dias estão incompletos e não entram no saldo.`}{' '}
            Use Corrigir para informar o que faltou.
          </Alert>
        )}
        {linhas.length > 0 && (
          <Cartao>
            <Typography variant="h2">Horas por dia</Typography>
            <GraficoHoras linhas={linhas} />
          </Cartao>
        )}
        <Cartao>
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, alignItems: 'center', mb: 1 }}>
            <Typography variant="h2" sx={{ mr: 'auto' }}>
              Registros
            </Typography>
            {linhas.length > 0 && (
              <Button onClick={() => exportarCsv(linhas, mes)}>Exportar CSV</Button>
            )}
            <Button
              variant="outlined"
              onClick={adicionarDia}
            >
              Adicionar dia
            </Button>
          </Box>
          {linhas.length > 0 ? (
            <TabelaRegistros
              linhas={linhas}
              hoje={agora.dia}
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
