import { useState } from 'react'
import { Typography } from '@mui/material'
import { CampoBloco } from '../../../../compartilhado/design/janela/CampoBloco'
import { Janela } from '../../../../compartilhado/design/janela/Janela'
import { formatarDecimal } from '../../dominio/dinheiro'
import type { Saldos } from '../../dominio/tipos'
import { ajustarSaldos } from '../../funcionalidades/acoes'
import { validarSaldos, type ErrosSaldos } from '../../validacao/validarSaldos'

const CAMPOS = [
  { id: 'caixa', nome: 'Em caixa', ajuda: 'O que está disponível para Pix agora. Se estiver negativo, use o sinal de menos.' },
  { id: 'investido', nome: 'Total investido', ajuda: 'Caixinhas e outros investimentos, já com rendimento.' },
] as const

interface Props {
  atuais: Saldos
  aoFechar: () => void
}

/** Informa quanto há de verdade no banco, no começo ou para corrigir diferenças. */
export function SaldosDialog({ atuais, aoFechar }: Props) {
  const [form, setForm] = useState({
    caixa: formatarDecimal(atuais.caixa),
    investido: formatarDecimal(atuais.investido),
  })
  const [erros, setErros] = useState<ErrosSaldos>({})

  function enviar() {
    const resultado = validarSaldos(form)
    if (!resultado.ok) {
      setErros(resultado.erros)
      return
    }
    if (ajustarSaldos(resultado.saldos)) aoFechar()
  }

  return (
    <Janela titulo="Quanto você tem hoje" acao="Salvar" aoFechar={aoFechar} aoEnviar={enviar}>
      <Typography color="textSecondary">
        Copie os valores do seu banco. O ajuste não conta como ganho nem como gasto.
      </Typography>
      {CAMPOS.map(({ id, nome, ajuda }, i) => (
        <CampoBloco
          key={id}
          rotulo={`${nome} (R$)`}
          valor={form[id]}
          erro={erros[id]}
          ajuda={ajuda}
          entrada={{
            autoFocus: i === 0,
            inputMode: 'decimal',
            onFocus: (e) => e.target.select(),
            onChange: (e) => {
              setForm({ ...form, [id]: e.target.value })
              setErros({})
            },
          }}
        />
      ))}
    </Janela>
  )
}
