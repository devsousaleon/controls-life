import { useState, type FormEvent } from 'react'
import { Box, Button, IconButton, Typography } from '@mui/material'
import { IconeCalendario, IconeLixeira } from '../../../../../compartilhado/design/icones'
import { Calendario } from '../../../../../compartilhado/design/janela/Calendario'
import { CampoBloco } from '../../../../../compartilhado/design/janela/CampoBloco'
import { Etiquetas } from '../../../../../compartilhado/design/janela/Etiquetas'
import { Janela } from '../../../../../compartilhado/design/janela/Janela'
import { Opcoes } from '../../../../../compartilhado/design/janela/Opcoes'
import { dataDaChave, formatarDuracao, formatarSaldo, nomeDoDia } from '../../../../../compartilhado/funcionalidades/tempo'
import type { Compensacao } from '../../../dominio/tipos'
import {
  adicionarCompensacao,
  definirSaldoInicial,
  removerCompensacao,
} from '../../../funcionalidades/acoes'
import { usePonto } from '../../../funcionalidades/usePonto'
import { lerSaldo } from '../../../validacao/lerSaldo'

const TIPOS: Record<Compensacao['tipo'], string> = { compensada: 'Compensada com folga', paga: 'Paga' }

/** Saldo de antes do programa e horas que saíram do banco. */
export function BancoDialog({ hoje, aoFechar }: { hoje: string; aoFechar: () => void }) {
  const { inicial, compensacoes } = usePonto().banco
  const [saldo, setSaldo] = useState(formatarSaldo(inicial))
  const [erroSaldo, setErroSaldo] = useState(false)
  const [data, setData] = useState(hoje)
  const [horas, setHoras] = useState('')
  const [tipo, setTipo] = useState<Compensacao['tipo']>('compensada')
  const [erroHoras, setErroHoras] = useState(false)
  const [aberta, setAberta] = useState<string | null>(null)

  function salvarSaldo(evento: FormEvent) {
    evento.preventDefault()
    const minutos = lerSaldo(saldo)
    setErroSaldo(minutos === null)
    if (minutos !== null && definirSaldoInicial(minutos)) setSaldo(formatarSaldo(minutos))
  }

  function descontar(evento: FormEvent) {
    evento.preventDefault()
    const minutos = lerSaldo(horas)
    const valido = minutos !== null && minutos > 0
    setErroHoras(!valido)
    if (valido && adicionarCompensacao({ data, minutos, tipo })) setHoras('')
  }

  return (
    <Janela titulo="Banco de horas" aoFechar={aoFechar}>
      <Box component="form" noValidate onSubmit={salvarSaldo} sx={{ display: 'flex', gap: 1, alignItems: 'flex-start' }}>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <CampoBloco
            rotulo="Saldo inicial"
            valor={saldo}
            erro={erroSaldo && 'Use um valor como 10h30 ou -2h.'}
            ajuda="O que você já tinha antes do primeiro registro."
            entrada={{
              onFocus: (e) => e.target.select(),
              onChange: (e) => {
                setSaldo(e.target.value)
                setErroSaldo(false)
              },
            }}
          />
        </Box>
        <Button type="submit" sx={{ mt: 1.5 }}>
          Salvar
        </Button>
      </Box>
      <Box
        component="form"
        noValidate
        onSubmit={descontar}
        sx={{ display: 'grid', gap: 1.5, pt: 2, borderTop: 1, borderColor: 'divider' }}
      >
        <Typography variant="h2">Descontar horas</Typography>
        <Opcoes
          rotulo="Motivo"
          opcoes={(['compensada', 'paga'] as const).map((id) => ({ valor: id, nome: TIPOS[id] }))}
          valor={tipo}
          aoEscolher={setTipo}
        />
        <CampoBloco
          rotulo="Horas"
          valor={horas}
          erro={erroHoras && 'Use um valor como 2h ou 1h30.'}
          entrada={{
            placeholder: '2h',
            onChange: (e) => {
              setHoras(e.target.value)
              setErroHoras(false)
            },
          }}
        />
        <Etiquetas
          aberta={aberta}
          aoAbrir={setAberta}
          itens={[
            {
              id: 'dia',
              icone: <IconeCalendario />,
              texto: nomeDoDia(data, hoje),
              marcada: true,
              painel: (
                <Calendario
                  valor={data}
                  aoEscolher={(dia) => {
                    setData(dia)
                    setAberta(null)
                  }}
                />
              ),
            },
          ]}
        />
        <Typography variant="body2" color="textSecondary">
          Marque como folga o dia que você tirou: assim ele não desconta duas vezes.
        </Typography>
        <Button type="submit" variant="contained" sx={{ justifySelf: 'end' }}>
          Descontar do banco
        </Button>
      </Box>
      {compensacoes.length > 0 && (
        <Box component="ul" sx={{ listStyle: 'none', p: 0, m: 0 }}>
          {compensacoes.toReversed().map((c) => {
            const dia = dataDaChave(c.data).toLocaleDateString('pt-BR')
            return (
              <Box component="li" key={c.id} sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <Typography sx={{ mr: 'auto' }}>
                  {dia}, {TIPOS[c.tipo].toLowerCase()}
                </Typography>
                <Typography sx={{ fontWeight: 600 }}>{formatarDuracao(c.minutos)}</Typography>
                <IconButton aria-label={`Excluir desconto de ${dia}`} onClick={() => removerCompensacao(c)}>
                  <IconeLixeira />
                </IconButton>
              </Box>
            )
          })}
        </Box>
      )}
    </Janela>
  )
}
