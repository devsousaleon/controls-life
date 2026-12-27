import { useEffect, useState } from 'react'
import { Alert, Divider, FormControlLabel, FormGroup, Switch } from '@mui/material'
import { mostrarRetorno } from '../../../compartilhado/funcionalidades/retorno'
import { programa, type OpcoesSegundoPlano } from '../../../compartilhado/infraestrutura/programa'

const OPCOES = [
  { id: 'bandeja', nome: 'Continuar na bandeja do Windows ao fechar' },
  { id: 'atalho', nome: 'Bater o ponto com Ctrl+Alt+P em qualquer programa' },
] as const

/** Como o programa funciona com a janela fechada. */
export function OpcoesDaBandeja() {
  const [opcoes, setOpcoes] = useState<OpcoesSegundoPlano | null>(null)

  useEffect(() => {
    // Sem resposta, as opções não aparecem; o resto do painel continua funcionando.
    programa()?.segundoPlano.obter().then(setOpcoes, () => {})
  }, [])

  if (!opcoes) return null

  const mudar = (mudanca: { bandeja?: boolean; atalho?: boolean }) =>
    programa()
      ?.segundoPlano.mudar(mudanca)
      .then(setOpcoes, () => mostrarRetorno('Não foi possível mudar esta opção.'))

  return (
    <>
      <Divider />
      <FormGroup>
        {OPCOES.map(({ id, nome }) => (
          <FormControlLabel
            key={id}
            label={nome}
            control={<Switch checked={opcoes[id]} onChange={(_, ligado) => mudar({ [id]: ligado })} />}
          />
        ))}
      </FormGroup>
      {opcoes.atalhoOcupado && (
        <Alert severity="warning">Outro programa já usa Ctrl+Alt+P, então o atalho não funciona agora.</Alert>
      )}
    </>
  )
}
