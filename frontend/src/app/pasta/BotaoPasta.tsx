import { useState } from 'react'
import { Divider, IconButton, ListItemText, Menu, MenuItem, SvgIcon, Tooltip } from '@mui/material'
import { mostrarRetorno } from '../../compartilhado/funcionalidades/retorno'
import { ARQUIVO } from '../../compartilhado/infraestrutura/formatoArquivo'
import { escolherPasta, mostrarPasta, permitirPasta, usePasta } from '../../compartilhado/infraestrutura/pastaLocal'

function descreverSalvamento(salvoEm: Date | null) {
  if (!salvoEm) return 'Ainda não salvo'
  return `Salvo às ${salvoEm.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`
}

/** Mostra onde os dados são salvos e permite trocar a pasta. */
export function BotaoPasta() {
  const estado = usePasta()
  const [ancora, setAncora] = useState<HTMLElement | null>(null)
  if (estado.tipo !== 'pronta') return null

  const situacao = estado.erro
    ? 'Não foi possível salvar'
    : estado.salvando
      ? 'Salvando…'
      : descreverSalvamento(estado.salvoEm)

  async function executar(acao: () => Promise<string | null>) {
    setAncora(null)
    const erro = await acao()
    if (erro) mostrarRetorno(erro)
  }

  return (
    <>
      <Tooltip title={`Pasta de dados: ${estado.caminho ?? estado.nome}. ${situacao}.`}>
        <IconButton
          aria-label="Pasta de dados"
          aria-haspopup="menu"
          aria-expanded={ancora ? true : undefined}
          color={estado.erro ? 'warning' : 'default'}
          onClick={(e) => setAncora(e.currentTarget)}
        >
          <SvgIcon>
            <path
              d="M3.5 7.5a2 2 0 0 1 2-2h4l2 2.5h7a2 2 0 0 1 2 2v7.5a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinejoin="round"
            />
            {estado.erro && <path d="M12 11v3M12 16.5h.01" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />}
          </SvgIcon>
        </IconButton>
      </Tooltip>
      <Menu anchorEl={ancora} open={Boolean(ancora)} onClose={() => setAncora(null)}>
        <MenuItem disabled sx={{ '&.Mui-disabled': { opacity: 1 } }}>
          <ListItemText primary={`${estado.caminho ?? estado.nome} / ${ARQUIVO}`} secondary={situacao} />
        </MenuItem>
        <Divider />
        {estado.erro && (
          <MenuItem onClick={() => executar(permitirPasta)}>Tentar salvar de novo</MenuItem>
        )}
        {estado.caminho && (
          <MenuItem onClick={() => executar(mostrarPasta)}>Abrir no Explorador de Arquivos</MenuItem>
        )}
        <MenuItem onClick={() => executar(escolherPasta)}>Trocar pasta…</MenuItem>
      </Menu>
    </>
  )
}
