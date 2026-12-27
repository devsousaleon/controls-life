import { useState, type ReactNode } from 'react'
import { IconButton, ListItemIcon, Menu, MenuItem } from '@mui/material'
import {
  IconeAcoes,
  IconeCalendario,
  IconeEditar,
  IconeIniciar,
  IconeMover,
  IconePular,
  IconeVoltar,
} from '../../../../compartilhado/design/icones'
import { somarDias } from '../../../../compartilhado/funcionalidades/tempo'
import type { Ocorrencia } from '../../dominio/agenda'
import { moverTarefa, responderTarefa } from '../../funcionalidades/acoes'
import { MoverDialog } from './MoverDialog'

interface Props {
  ocorrencia: Ocorrencia
  hoje: string
  /** Sem espaço em volta do ícone. */
  justo?: boolean
  aoEditar: (ocorrencia: Ocorrencia) => void
}

/** Para onde a tarefa pode ir com um clique. */
function destinoRapido(data: string, hoje: string) {
  if (data < hoje) return { dia: hoje, nome: 'Mover para hoje' }
  return { dia: somarDias(data, 1), nome: data === hoje ? 'Mover para amanhã' : 'Mover para o dia seguinte' }
}

/** Ações de uma tarefa em um dia, sem precisar abrir a edição. */
export function MenuTarefa({ ocorrencia, hoje, justo = false, aoEditar }: Props) {
  const [ancora, setAncora] = useState<HTMLElement | null>(null)
  const [movendo, setMovendo] = useState(false)
  const { tarefa, data, situacao } = ocorrencia
  const rapido = destinoRapido(data, hoje)

  const opcao = (nome: string, icone: ReactNode, acao: () => void) => (
    <MenuItem
      key={nome}
      sx={{ borderRadius: '8px' }}
      onClick={() => {
        setAncora(null)
        acao()
      }}
    >
      <ListItemIcon>{icone}</ListItemIcon>
      {nome}
    </MenuItem>
  )

  return (
    <>
      <IconButton
        size="small"
        aria-label={`Ações de ${tarefa.nome}`}
        aria-haspopup="menu"
        sx={{ flex: 'none', p: justo ? 0 : undefined }}
        onClick={(e) => setAncora(e.currentTarget)}
      >
        <IconeAcoes fontSize="small" />
      </IconButton>
      <Menu
        open={ancora !== null}
        anchorEl={ancora}
        onClose={() => setAncora(null)}
        slotProps={{
          paper: { sx: { minWidth: 200, borderRadius: '12px' } },
          list: { 'aria-label': `Ações de ${tarefa.nome}`, sx: { p: 0.75 } },
        }}
      >
        {situacao === null &&
          opcao('Iniciar', <IconeIniciar fontSize="small" />, () => responderTarefa(tarefa.id, data, 'iniciada'))}
        {(situacao === null || situacao === 'iniciada') && [
          opcao('Pular', <IconePular fontSize="small" />, () => responderTarefa(tarefa.id, data, 'pulada')),
          opcao(rapido.nome, <IconeMover fontSize="small" />, () => moverTarefa(ocorrencia, rapido.dia)),
          opcao('Mover para outro dia', <IconeCalendario fontSize="small" />, () => setMovendo(true)),
        ]}
        {situacao !== null &&
          opcao('Voltar para a fazer', <IconeVoltar fontSize="small" />, () => responderTarefa(tarefa.id, data, null))}
        {opcao('Editar', <IconeEditar fontSize="small" />, () => aoEditar(ocorrencia))}
      </Menu>
      {movendo && (
        <MoverDialog ocorrencia={ocorrencia} sugestao={rapido.dia} aoFechar={() => setMovendo(false)} />
      )}
    </>
  )
}
