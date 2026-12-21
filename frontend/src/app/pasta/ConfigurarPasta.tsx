import { useState } from 'react'
import { Alert, Box, Button, Paper, Typography } from '@mui/material'
import { desktop } from '../../compartilhado/infraestrutura/desktop'
import { ARQUIVO } from '../../compartilhado/infraestrutura/formatoArquivo'
import {
  escolherPasta,
  permitirPasta,
  usePasta,
} from '../../compartilhado/infraestrutura/pastaLocal'

/** Aparece no lugar do sistema enquanto não há uma pasta de dados liberada. */
export function ConfigurarPasta() {
  const estado = usePasta()
  const [erro, setErro] = useState<string | null>(null)
  const [ocupado, setOcupado] = useState(false)

  async function executar(acao: () => Promise<string | null>) {
    setOcupado(true)
    setErro(await acao())
    setOcupado(false)
  }

  return (
    <Box sx={{ display: 'grid', placeItems: 'center', minHeight: '100dvh', p: 2 }}>
      <Paper variant="outlined" sx={{ width: 'min(100%, 30rem)', p: 3, display: 'grid', gap: 2, borderRadius: 4 }}>
        <Typography variant="h1">Controls Life</Typography>

        {estado.tipo === 'sem-suporte' && (
          <Typography>
            Para salvar os dados numa pasta do computador, abra o Controls Life no Chrome ou no Edge.
            Este navegador não permite que sites gravem em pastas.
          </Typography>
        )}

        {estado.tipo === 'sem-pasta' && (
          <>
            <Typography>
              Escolha a pasta onde seus dados vão ficar. O sistema grava tudo no arquivo{' '}
              <strong>{ARQUIVO}</strong> dessa pasta, a cada alteração.
            </Typography>
            <Typography color="textSecondary">
              Se a pasta já tiver esse arquivo, os dados dele são abertos. Uma pasta sincronizada
              (OneDrive, Google Drive) também serve como cópia de segurança.
            </Typography>
            <Button variant="contained" disabled={ocupado} onClick={() => executar(escolherPasta)}>
              Escolher pasta
            </Button>
          </>
        )}

        {estado.tipo === 'sem-permissao' && (
          <>
            {desktop ? (
              <Typography>
                Não foi possível abrir a pasta <strong>{estado.nome}</strong>. Ela pode ter sido
                movida, apagada ou estar num disco desconectado.
              </Typography>
            ) : (
              <Typography>
                Seus dados estão na pasta <strong>{estado.nome}</strong>. O navegador pede sua
                confirmação para abri-la de novo.
              </Typography>
            )}
            <Button variant="contained" disabled={ocupado} onClick={() => executar(permitirPasta)}>
              {desktop ? 'Tentar de novo' : `Abrir pasta ${estado.nome}`}
            </Button>
            <Button disabled={ocupado} onClick={() => executar(escolherPasta)}>
              Escolher outra pasta
            </Button>
          </>
        )}

        {erro && <Alert severity="error">{erro}</Alert>}
      </Paper>
    </Box>
  )
}
