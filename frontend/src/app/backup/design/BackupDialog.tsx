import { useState, type ChangeEvent } from 'react'
import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material'
import { modulos } from '../../navegacao/modulos'
import { lerBackup, restaurarBackup, salvarBackup } from '../funcionalidades/acoes'
import type { BackupLido } from '../validacao/validarBackup'

/** Salva todos os módulos em um arquivo ou restaura um arquivo salvo antes. */
export function BackupDialog({
  aoFechar,
  aoApagarDados,
}: {
  aoFechar: () => void
  /** Abre a confirmação para apagar todos os dados. */
  aoApagarDados?: () => void
}) {
  const [backup, setBackup] = useState<BackupLido | null>(null)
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

  return (
    <Dialog open onClose={aoFechar} fullWidth maxWidth="xs">
      <DialogTitle>{backup ? 'Restaurar este backup?' : 'Backup'}</DialogTitle>
      <DialogContent sx={{ display: 'grid', gap: 2.5 }}>
        {erro && <Alert severity="error">{erro}</Alert>}
        {backup ? (
          <>
            <Typography>
              Salvo em{' '}
              {backup.criadoEm.toLocaleString('pt-BR', { dateStyle: 'long', timeStyle: 'short' })}.
              Os dados atuais serão trocados pelos do arquivo.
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
          </>
        ) : (
          <>
            <Box>
              <Typography sx={{ mb: 1.5 }}>
                Salve Finanças, Rotina e Ponto em um arquivo JSON. Guarde uma cópia em
                outro lugar seguro: o arquivo não tem senha e contém seus dados financeiros.
              </Typography>
              <Button variant="contained" onClick={salvarBackup}>
                Salvar backup
              </Button>
            </Box>
            <Box sx={{ pt: 2.5, borderTop: 1, borderColor: 'divider' }}>
              <Typography sx={{ mb: 1.5 }}>
                Para recuperar os dados, escolha um arquivo de backup ou um controls-life.json salvo
                aqui. Você confere antes de trocar.
              </Typography>
              <Button component="label" variant="outlined">
                Escolher arquivo
                <input
                  type="file"
                  accept=".json,application/json"
                  onChange={escolher}
                  style={{ position: 'absolute', width: 1, height: 1, opacity: 0 }}
                />
              </Button>
            </Box>
            {aoApagarDados && (
              <Box sx={{ pt: 2.5, borderTop: 1, borderColor: 'divider' }}>
                <Typography sx={{ mb: 1.5 }}>
                  Para começar do zero, apague os dados de Finanças, Rotina e Ponto.
                </Typography>
                <Button variant="outlined" color="error" onClick={aoApagarDados}>
                  Apagar todos os dados
                </Button>
              </Box>
            )}
          </>
        )}
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2.5 }}>
        {backup ? (
          <>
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
          </>
        ) : (
          <Button onClick={aoFechar}>Fechar</Button>
        )}
      </DialogActions>
    </Dialog>
  )
}
