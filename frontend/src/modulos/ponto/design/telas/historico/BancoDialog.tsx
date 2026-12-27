import { useState, type FormEvent } from 'react'
import {
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  MenuItem,
  TextField,
  Typography,
} from '@mui/material'
import { CampoData } from '../../../../../compartilhado/design/CampoData'
import { IconeLixeira } from '../../../../../compartilhado/design/icones'
import { dataDaChave, formatarDuracao, formatarSaldo } from '../../../../../compartilhado/funcionalidades/tempo'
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
    <Dialog open onClose={aoFechar} fullWidth maxWidth="xs">
      <DialogTitle>Banco de horas</DialogTitle>
      <DialogContent sx={{ display: 'grid', gap: 3 }}>
        <Box component="form" noValidate onSubmit={salvarSaldo} sx={{ display: 'flex', gap: 1, alignItems: 'flex-start', pt: 1 }}>
          <TextField
            fullWidth
            size="small"
            label="Saldo inicial"
            value={saldo}
            error={erroSaldo}
            helperText={erroSaldo ? 'Use um valor como 10h30 ou -2h.' : 'O que você já tinha antes do primeiro registro.'}
            onFocus={(e) => e.target.select()}
            onChange={(e) => {
              setSaldo(e.target.value)
              setErroSaldo(false)
            }}
          />
          <Button type="submit" variant="outlined">
            Salvar
          </Button>
        </Box>
        <Box component="form" noValidate onSubmit={descontar} sx={{ display: 'grid', gap: 2 }}>
          <Typography variant="h2">Descontar horas</Typography>
          <TextField
            select
            size="small"
            label="Motivo"
            value={tipo}
            onChange={(e) => setTipo(e.target.value as Compensacao['tipo'])}
          >
            {Object.entries(TIPOS).map(([id, nome]) => (
              <MenuItem key={id} value={id}>
                {nome}
              </MenuItem>
            ))}
          </TextField>
          <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1 }}>
            <CampoData label="Dia" valor={data} aoMudar={setData} />
            <TextField
              size="small"
              label="Horas"
              placeholder="2h"
              value={horas}
              error={erroHoras}
              helperText={erroHoras ? 'Use um valor como 2h ou 1h30.' : undefined}
              onChange={(e) => {
                setHoras(e.target.value)
                setErroHoras(false)
              }}
            />
          </Box>
          <Typography variant="body2" color="textSecondary">
            Marque como folga o dia que você tirou: assim ele não desconta duas vezes.
          </Typography>
          <Button type="submit" variant="contained">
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
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2.5 }}>
        <Button onClick={aoFechar}>Fechar</Button>
      </DialogActions>
    </Dialog>
  )
}
