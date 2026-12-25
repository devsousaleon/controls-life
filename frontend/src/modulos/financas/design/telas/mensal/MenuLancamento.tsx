import { ListItemIcon, Menu, MenuItem } from '@mui/material'
import { IconeEditar, IconeLixeira } from '../../../../../compartilhado/design/icones'
import type { Lancamento } from '../../../dominio/tipos'
import { excluirLancamento } from '../../../funcionalidades/acoes'

export interface AlvoDoMenu {
  lancamento: Lancamento
  x: number
  y: number
}

interface Props {
  alvo: AlvoDoMenu
  aoEditar: (lancamento: Lancamento) => void
  aoFechar: () => void
}

/** Aberto com o botão direito em cima de um lançamento. */
export function MenuLancamento({ alvo: { lancamento, x, y }, aoEditar, aoFechar }: Props) {
  return (
    <Menu
      open
      onClose={aoFechar}
      onContextMenu={(evento) => {
        evento.preventDefault()
        aoFechar()
      }}
      anchorReference="anchorPosition"
      anchorPosition={{ left: x, top: y }}
      slotProps={{
        paper: { sx: { minWidth: 170, borderRadius: '12px' } },
        list: { 'aria-label': `Ações de ${lancamento.nome}`, sx: { p: 0.75 } },
      }}
    >
      <MenuItem
        sx={{ borderRadius: '8px' }}
        onClick={() => {
          aoFechar()
          aoEditar(lancamento)
        }}
      >
        <ListItemIcon>
          <IconeEditar fontSize="small" />
        </ListItemIcon>
        Editar
      </MenuItem>
      <MenuItem
        sx={{ borderRadius: '8px', color: 'error.main' }}
        onClick={() => {
          aoFechar()
          excluirLancamento(lancamento.id)
        }}
      >
        <ListItemIcon sx={{ color: 'inherit' }}>
          <IconeLixeira fontSize="small" />
        </ListItemIcon>
        Excluir
      </MenuItem>
    </Menu>
  )
}
