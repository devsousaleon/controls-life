import { useRef, useState, type ChangeEvent, type ReactNode } from 'react'
import {
  Alert,
  Box,
  Button,
  ButtonBase,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material'
import { IconeLixeira, IconeRecuperar, IconeSalvar } from '../../../compartilhado/design/icones'
import { formatosDoSeletor } from '../../../compartilhado/infraestrutura/android'
import { ConfirmarLimpeza } from '../../limpeza/design/ConfirmarLimpeza'
import { modulos } from '../../navegacao/modulos'
import { lerBackup, restaurarBackup, salvarBackup } from '../funcionalidades/acoes'
import type { BackupLido } from '../validacao/validarBackup'

interface PropsOpcao {
  icone: ReactNode
  nome: string
  explicacao: string
  perigo?: boolean
  aoClicar: () => void
}

function Opcao({ icone, nome, explicacao, perigo = false, aoClicar }: PropsOpcao) {
  const cor = perigo ? 'error' : 'primary'
  return (
    <ButtonBase
      onClick={aoClicar}
      sx={{
        width: '100%',
        justifyContent: 'flex-start',
        gap: 1.5,
        p: 1,
        borderRadius: '11px',
        textAlign: 'left',
        '&:hover, &:focus-visible': { bgcolor: 'action.hover' },
        '& .icone': { transition: 'transform 160ms' },
        '&:hover .icone': { transform: 'scale(1.1)' },
      }}
    >
      <Box
        component="span"
        className="icone"
        sx={{
          display: 'grid',
          placeItems: 'center',
          flex: 'none',
          width: 40,
          height: 40,
          borderRadius: '11px',
          color: `${cor}.main`,
          bgcolor: `color-mix(in srgb, var(--mui-palette-${cor}-main) 16%, transparent)`,
        }}
      >
        {icone}
      </Box>
      <span>
        <Typography component="span" sx={{ display: 'block', fontWeight: 600, color: perigo ? 'error.main' : undefined }}>
          {nome}
        </Typography>
        <Typography component="span" variant="body2" color="textSecondary">
          {explicacao}
        </Typography>
      </span>
    </ButtonBase>
  )
}

/** Salva todos os módulos em um arquivo, recupera um arquivo salvo antes ou apaga tudo. */
export function PainelBackup({ aoFechar }: { aoFechar: () => void }) {
  const entrada = useRef<HTMLInputElement>(null)
  const [backup, setBackup] = useState<BackupLido | null>(null)
  const [apagando, setApagando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)

  async function escolher(evento: ChangeEvent<HTMLInputElement>) {
    const campo = evento.target
    const arquivo = campo.files?.[0]
    if (!arquivo) return
    const resultado = await lerBackup(arquivo)
    // Permite escolher o mesmo arquivo outra vez.
    campo.value = ''
    setBackup(resultado.ok ? resultado.backup : null)
    setErro(resultado.ok ? null : resultado.erro)
  }

  function restaurar(escolhido: BackupLido) {
    const falha = restaurarBackup(escolhido)
    if (falha) setErro(falha)
    else aoFechar()
  }

  if (apagando) return <ConfirmarLimpeza aoCancelar={() => setApagando(false)} aoApagar={aoFechar} />

  if (backup) {
    return (
      <Box sx={{ display: 'grid', gap: 2 }}>
        {erro && <Alert severity="error">{erro}</Alert>}
        <Typography>
          Restaurar o arquivo de{' '}
          {backup.criadoEm.toLocaleString('pt-BR', { dateStyle: 'long', timeStyle: 'short' })}? Os
          dados atuais serão trocados pelos dele.
        </Typography>
        <Table size="small" sx={{ '& th, & td': { px: 0.5 } }}>
          <TableHead>
            <TableRow>
              <TableCell>Módulo</TableCell>
              <TableCell>Agora</TableCell>
              <TableCell>No arquivo</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {modulos.map(({ id, nome, dados }) => (
              <TableRow key={id}>
                <TableCell component="th" scope="row">
                  {nome}
                </TableCell>
                <TableCell>{dados.descrever(dados.obter())}</TableCell>
                <TableCell>
                  {backup.itens.find((item) => item.id === id)?.descricao ?? 'Não muda'}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 1 }}>
          <Button
            onClick={() => {
              setBackup(null)
              setErro(null)
            }}
          >
            Voltar
          </Button>
          <Button variant="contained" onClick={() => restaurar(backup)}>
            Restaurar
          </Button>
        </Box>
      </Box>
    )
  }

  return (
    <Box sx={{ display: 'grid', gap: 0.5, mx: -1 }}>
      {erro && (
        <Alert severity="error" sx={{ mx: 1 }}>
          {erro}
        </Alert>
      )}
      <Opcao
        icone={<IconeSalvar />}
        nome="Salvar em arquivo"
        explicacao="Guarde em lugar seguro: o arquivo não tem senha."
        aoClicar={salvarBackup}
      />
      <Opcao
        icone={<IconeRecuperar />}
        nome="Recuperar arquivo"
        explicacao="Você confere os dados antes de trocar."
        aoClicar={() => entrada.current?.click()}
      />
      <Opcao
        perigo
        icone={<IconeLixeira />}
        nome="Apagar todos os dados"
        explicacao="Finanças, Rotina e Ponto começam do zero."
        aoClicar={() => setApagando(true)}
      />
      <input ref={entrada} type="file" accept={formatosDoSeletor('.json,application/json')} onChange={escolher} hidden />
    </Box>
  )
}
