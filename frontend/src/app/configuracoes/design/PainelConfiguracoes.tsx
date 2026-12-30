import { Fragment, useEffect, useState } from 'react'
import { Alert, Box, Button, Typography } from '@mui/material'
import { IconePasta } from '../../../compartilhado/design/icones'
import { SegundoPlano } from '../../../compartilhado/design/SegundoPlano'
import { PainelAtualizacao } from '../../atualizacao/design/PainelAtualizacao'
import type { Programa } from '../../../compartilhado/infraestrutura/programa'

interface Props {
  local: Programa['local']
  aoFechar: () => void
}

function Caminho({ nome, pasta }: { nome: string; pasta: string }) {
  return (
    <Box sx={{ display: 'flex', gap: 1.5, p: 1.25, borderRadius: '11px', bgcolor: 'action.hover' }}>
      <IconePasta sx={{ color: 'primary.main', mt: 0.25 }} />
      <Box sx={{ minWidth: 0 }}>
        <Typography variant="body2" color="textSecondary">
          {nome}
        </Typography>
        <Typography sx={{ overflowWrap: 'anywhere' }}>
          {/* Prefere quebrar a linha depois das barras. */}
          {pasta.split(/(?<=[\\/])/).map((parte, i) => (
            <Fragment key={i}>
              {parte}
              <wbr />
            </Fragment>
          ))}
        </Typography>
      </Box>
    </Box>
  )
}

/** A pasta em que o programa guarda os dados, como ele se comporta com a janela fechada e as atualizações. */
export function PainelConfiguracoes({ local, aoFechar }: Props) {
  const [atual, setAtual] = useState<Awaited<ReturnType<Props['local']['obter']>> | null>(null)
  /** Local escolhido e ainda não gravado. Vazio é a pasta padrão. */
  const [nova, setNova] = useState<string | null>(null)
  const [erro, setErro] = useState<string | null>(null)
  const [reiniciando, setReiniciando] = useState(false)

  const mostrarErro = (falha: unknown) =>
    setErro(falha instanceof Error ? falha.message : 'Não foi possível concluir.')

  useEffect(() => {
    local.obter().then(setAtual, mostrarErro)
  }, [local])

  async function escolher() {
    setErro(null)
    try {
      const escolhida = await local.escolher()
      if (escolhida) setNova(escolhida)
    } catch (falha) {
      mostrarErro(falha)
    }
  }

  async function gravar(pasta: string) {
    setErro(null)
    setReiniciando(true)
    try {
      const { mudou } = await local.mudar(pasta)
      if (!mudou) aoFechar()
    } catch (falha) {
      mostrarErro(falha)
      setReiniciando(false)
    }
  }

  return (
    <Box sx={{ display: 'grid', gap: 1.5 }}>
      {erro && <Alert severity="error">{erro}</Alert>}
      {atual && <Caminho nome="Seus dados estão em" pasta={atual.pasta} />}
      {nova === null ? (
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
          <Button variant="contained" disabled={!atual} onClick={escolher}>
            Modificar
          </Button>
          <Button disabled={!atual} onClick={() => local.abrirPasta().catch(mostrarErro)}>
            Abrir pasta
          </Button>
          {atual?.escolhida && <Button onClick={() => setNova('')}>Usar a pasta padrão</Button>}
        </Box>
      ) : (
        <>
          <Caminho nome={nova ? 'Mudar para' : 'Voltar para a pasta padrão'} pasta={nova || (atual?.padrao ?? '')} />
          <Typography variant="body2" color="textSecondary">
            {nova && 'O programa cria a pasta ControlsLife nesse local. '}
            Todos os dados são levados para lá, e o programa reinicia.
          </Typography>
          <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 1 }}>
            <Button
              disabled={reiniciando}
              onClick={() => {
                setNova(null)
                setErro(null)
              }}
            >
              Cancelar
            </Button>
            <Button variant="contained" disabled={reiniciando} onClick={() => gravar(nova)}>
              {reiniciando ? 'Reiniciando…' : 'Gravar e reiniciar'}
            </Button>
          </Box>
        </>
      )}
      <SegundoPlano />
      <PainelAtualizacao aoFechar={aoFechar} />
    </Box>
  )
}
