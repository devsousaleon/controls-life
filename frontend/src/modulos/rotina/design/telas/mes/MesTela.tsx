import { useState } from 'react'
import { Box, Button, Popover, Typography } from '@mui/material'
import {
  dataDaChave,
  diasDoCalendario,
  formatarData,
} from '../../../../../compartilhado/funcionalidades/tempo'
import { tarefasDoDia } from '../../../dominio/agenda'
import { DIAS_SEMANA, textoDoProgresso } from '../../../funcionalidades/textos'
import { ListaTarefas } from '../../componentes/ListaTarefas'
import type { PropsDaTela } from '../propsDaTela'
import { CelulaDia } from './CelulaDia'

interface Props extends PropsDaTela {
  aoAbrirDia: (data: string) => void
}

/** Calendário do mês. Clicar em um dia abre um pop-up com as tarefas dele. */
export function MesTela({ agenda, agora, dia, aoAbrir, aoAbrirDia }: Props) {
  const [popup, setPopup] = useState<{ data: string; ancora: HTMLElement } | null>(null)
  const mes = dia.slice(0, 7)
  const doPopup = popup ? tarefasDoDia(agenda, popup.data) : []

  return (
    <>
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: 'repeat(7, minmax(0, 1fr))',
          gap: { xs: 0.5, sm: 1 },
        }}
      >
        {DIAS_SEMANA.map(({ curto }) => (
          <Typography key={curto} variant="body2" color="textSecondary" sx={{ pl: 1 }}>
            {curto}
          </Typography>
        ))}
        {diasDoCalendario(mes).map((data) => (
          <CelulaDia
            key={data}
            data={data}
            agora={agora}
            foraDoMes={!data.startsWith(mes)}
            ocorrencias={tarefasDoDia(agenda, data)}
            aoAbrir={(ancora) => setPopup({ data, ancora })}
          />
        ))}
      </Box>
      <Popover
        open={popup !== null}
        anchorEl={popup?.ancora}
        onClose={() => setPopup(null)}
        anchorOrigin={{ vertical: 'center', horizontal: 'center' }}
        transformOrigin={{ vertical: 'center', horizontal: 'center' }}
        slotProps={{
          paper: {
            role: 'dialog',
            'aria-labelledby': 'titulo-do-dia',
            sx: { p: 2.5, width: 400, maxWidth: 'calc(100% - 32px)' },
          },
        }}
      >
        {popup && (
          <>
            <Typography variant="h2" id="titulo-do-dia">
              {formatarData(dataDaChave(popup.data), {
                weekday: 'long',
                day: 'numeric',
                month: 'long',
              })}
            </Typography>
            <Typography variant="body2" color="textSecondary">
              {textoDoProgresso(doPopup)}
            </Typography>
            <ListaTarefas
              ocorrencias={doPopup}
              agora={agora}
              aoEditar={(ocorrencia) => aoAbrir({ data: popup.data, ocorrencia })}
              aoAdicionar={() => aoAbrir({ data: popup.data })}
            />
            <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 1, mt: 1 }}>
              <Button onClick={() => aoAbrirDia(popup.data)}>Ver o dia</Button>
              <Button onClick={() => setPopup(null)}>Fechar</Button>
            </Box>
          </>
        )}
      </Popover>
    </>
  )
}
