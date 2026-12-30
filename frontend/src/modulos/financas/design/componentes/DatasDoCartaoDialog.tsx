import { useState } from 'react'
import { Button, Typography } from '@mui/material'
import { CampoBloco } from '../../../../compartilhado/design/janela/CampoBloco'
import { Janela } from '../../../../compartilhado/design/janela/Janela'
import { PermissaoNotificacoes } from '../../../../compartilhado/design/PermissaoNotificacoes'
import type { DatasDoCartao } from '../../dominio/tipos'
import { mudarCartao } from '../../funcionalidades/acoes'
import { validarDatasDoCartao, type ErrosDatas } from '../../validacao/validarDatasDoCartao'

const CAMPOS = [
  { id: 'fechamento', nome: 'Dia em que fecha', ajuda: 'Compras a partir deste dia vão para a fatura seguinte.' },
  { id: 'vencimento', nome: 'Dia em que vence', ajuda: 'Você será lembrado três dias antes e no dia.' },
] as const

interface Props {
  datas: DatasDoCartao | null
  aoFechar: () => void
}

/** Fechamento e vencimento, para separar a fatura que vence agora da próxima. */
export function DatasDoCartaoDialog({ datas, aoFechar }: Props) {
  const [form, setForm] = useState({
    fechamento: datas ? String(datas.fechamento) : '',
    vencimento: datas ? String(datas.vencimento) : '',
  })
  const [erros, setErros] = useState<ErrosDatas>({})

  function enviar() {
    const resultado = validarDatasDoCartao(form)
    if (!resultado.ok) setErros(resultado.erros)
    else if (mudarCartao(resultado.datas)) aoFechar()
  }

  return (
    <Janela
      titulo="Datas do cartão"
      acao="Salvar"
      extras={datas && <Button onClick={() => mudarCartao(null) && aoFechar()}>Remover</Button>}
      aoFechar={aoFechar}
      aoEnviar={enviar}
    >
      <Typography color="textSecondary">Os dois dias estão no app do banco e na própria fatura.</Typography>
      {CAMPOS.map(({ id, nome, ajuda }, i) => (
        <CampoBloco
          key={id}
          rotulo={nome}
          valor={form[id]}
          erro={erros[id]}
          ajuda={ajuda}
          entrada={{
            autoFocus: i === 0,
            inputMode: 'numeric',
            maxLength: 2,
            onChange: (e) => {
              setForm({ ...form, [id]: e.target.value })
              setErros({})
            },
          }}
        />
      ))}
      <div>
        <PermissaoNotificacoes />
      </div>
    </Janela>
  )
}
