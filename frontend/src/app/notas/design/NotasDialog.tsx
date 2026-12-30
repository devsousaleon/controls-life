import { useEffect } from 'react'
import { Box, Typography } from '@mui/material'
import { Janela } from '../../../compartilhado/design/janela/Janela'
import { dataDaChave } from '../../../compartilhado/funcionalidades/tempo'
import { concluirAbertura } from '../../abertura/concluirAbertura'
import { fecharNotas, mostrarNovidades, useJanelaDeNotas } from '../funcionalidades/janelaDeNotas'

/** Notas de atualização. Abre sozinha uma vez por versão, depois da tela de abertura. */
export function NotasDialog() {
  const janela = useJanelaDeNotas()

  useEffect(() => void concluirAbertura().then(mostrarNovidades), [])

  if (!janela) return null
  return (
    <Janela titulo={janela.titulo} largura="sm" acao="Entendi" aoFechar={fecharNotas} aoEnviar={fecharNotas}>
      {janela.versoes.map(({ versao, data, grupos }) => (
        <Box component="section" key={versao} sx={{ '& + &': { pt: 2, borderTop: 1, borderColor: 'divider' } }}>
          <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 1.5 }}>
            <Typography variant="h2">Versão {versao}</Typography>
            {data && (
              <Typography variant="body2" color="textSecondary">
                {dataDaChave(data).toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' })}
              </Typography>
            )}
          </Box>
          {grupos.map(({ area, itens }, i) => (
            <Box key={`${i}-${area}`} sx={{ mt: 1.5 }}>
              {area && (
                <Typography component="h3" sx={{ fontWeight: 600, color: 'primary.main' }}>
                  {area}
                </Typography>
              )}
              <Box component="ul" sx={{ m: 0, mt: 0.5, pl: 2.5, display: 'grid', gap: 0.5 }}>
                {itens.map((item) => (
                  <Typography component="li" key={item} sx={{ overflowWrap: 'anywhere' }}>
                    {item}
                  </Typography>
                ))}
              </Box>
            </Box>
          ))}
        </Box>
      ))}
    </Janela>
  )
}
