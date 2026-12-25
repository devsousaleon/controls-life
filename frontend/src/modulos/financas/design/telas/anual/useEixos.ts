import { useMediaQuery, type Theme } from '@mui/material'
import { dataDaChave } from '../../../../../compartilhado/funcionalidades/tempo'
import { useValoresOcultos } from '../../../../../compartilhado/funcionalidades/valoresOcultos'

const compacto = new Intl.NumberFormat('pt-BR', { notation: 'compact', maximumFractionDigits: 1 })

/** Eixos comuns aos gráficos do ano: meses embaixo e reais ao lado. */
export function useEixos(meses: string[]) {
  const estreita = useMediaQuery((tema: Theme) => tema.breakpoints.down('sm'))
  const ocultos = useValoresOcultos()
  return {
    estreita,
    eixoMeses: {
      data: meses,
      valueFormatter: (mes: string) => {
        const nome = dataDaChave(`${mes}-01`).toLocaleDateString('pt-BR', { month: 'short' }).replace('.', '')
        return estreita ? nome.charAt(0).toUpperCase() : nome
      },
      tickLabelInterval: () => true,
    },
    eixoValores: {
      width: 52,
      valueFormatter: (centavos: number) => (ocultos ? '••' : compacto.format(centavos / 100)),
    },
  }
}
