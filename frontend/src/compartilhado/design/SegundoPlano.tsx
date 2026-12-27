import { useEffect, useState } from 'react'
import { Alert, FormControlLabel, FormGroup, Switch, Typography } from '@mui/material'
import { mostrarRetorno } from '../funcionalidades/retorno'
import { programa, type OpcoesSegundoPlano } from '../infraestrutura/programa'

/** Como o programa se comporta com a janela fechada. No navegador não aparece. */
export function SegundoPlano() {
  const segundoPlano = programa()?.segundoPlano
  const [opcoes, setOpcoes] = useState<OpcoesSegundoPlano | null>(null)

  useEffect(() => {
    // Sem resposta, as opções não aparecem; o resto da tela continua funcionando.
    segundoPlano?.obter().then(setOpcoes, () => {})
  }, [segundoPlano])

  if (!segundoPlano || !opcoes) return null

  async function mudar(mudanca: Partial<Omit<OpcoesSegundoPlano, 'atalhoOcupado'>>) {
    try {
      setOpcoes(await segundoPlano!.mudar(mudanca))
    } catch {
      mostrarRetorno('Não foi possível mudar esta opção.')
    }
  }

  return (
    <FormGroup>
      <FormControlLabel
        label="Continuar avisando com a janela fechada"
        control={<Switch checked={opcoes.bandeja} onChange={(_, bandeja) => mudar({ bandeja })} />}
      />
      <Typography variant="body2" color="textSecondary">
        O programa fica ao lado do relógio do Windows. Para encerrar, clique no ícone com o botão
        direito e escolha Sair.
      </Typography>
      {opcoes.iniciar !== null && (
        <FormControlLabel
          label="Abrir junto com o Windows, sem mostrar a janela"
          control={<Switch checked={opcoes.iniciar} onChange={(_, iniciar) => mudar({ iniciar })} />}
        />
      )}
      <FormControlLabel
        label="Bater o ponto com Ctrl+Alt+P em qualquer programa"
        control={<Switch checked={opcoes.atalho} onChange={(_, atalho) => mudar({ atalho })} />}
      />
      {opcoes.atalhoOcupado && (
        <Alert severity="warning">Outro programa já usa Ctrl+Alt+P, então o atalho não funciona agora.</Alert>
      )}
    </FormGroup>
  )
}
