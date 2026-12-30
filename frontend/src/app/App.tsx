import { useEffect } from 'react'
import { CssBaseline, ThemeProvider } from '@mui/material'
import { concluirAbertura } from './abertura/concluirAbertura'
import { AvisoAtualizacao } from './atualizacao/design/AvisoAtualizacao'
import { BotaoBackup } from './backup/design/BotaoBackup'
import { BotaoConfiguracoes } from './configuracoes/design/BotaoConfiguracoes'
import { BotaoCor } from './design/BotaoCor'
import { BotaoOcultar } from './design/BotaoOcultar'
import { BotaoTema } from './design/BotaoTema'
import { ComboModulos } from './design/ComboModulos'
import { Dock } from './design/Dock'
import { FundoAnimado } from './design/FundoAnimado'
import { useCor } from './design/cor'
import { ligarEfeitoClique } from '../compartilhado/design/efeitoClique'
import { SinalConcluido } from '../compartilhado/design/SinalConcluido'
import { RetornoSnackbar } from '../compartilhado/design/RetornoSnackbar'
import { temas } from './design/temas'
import { modulos } from './navegacao/modulos'
import { AvisoCopias } from './recuperacao/design/AvisoCopias'
import { ligarBotaoVoltar } from './navegacao/botaoVoltar'
import { NotasDialog } from './notas/design/NotasDialog'
import { useModuloAtivo } from './navegacao/useModuloAtivo'

export function App() {
  const modulo = useModuloAtivo()
  const cor = useCor()
  const { nome, Tela } = modulo

  useEffect(() => {
    document.title = `${nome} | Controls Life`
  }, [nome])

  useEffect(() => void concluirAbertura(), [])
  useEffect(ligarEfeitoClique, [])
  useEffect(ligarBotaoVoltar, [])

  return (
    <ThemeProvider theme={temas[cor]} defaultMode="system">
      <CssBaseline enableColorScheme />
      <FundoAnimado />
      <header className="topo">
        <div className="painel">
          <span className="marca">
            Controls <span className="marca__destaque">Life</span>
          </span>
          <ComboModulos ativo={modulo} />
          <Dock>
            <BotaoOcultar />
            <BotaoBackup />
            <BotaoConfiguracoes />
            <BotaoCor />
            <BotaoTema />
          </Dock>
        </div>
      </header>
      <main className="pagina">
        <AvisoCopias />
        <Tela />
      </main>
      <div className="avisos">
        <AvisoAtualizacao />
        {modulos.map(({ id: chave, Avisos }) => Avisos && <Avisos key={chave} />)}
      </div>
      <NotasDialog />
      <RetornoSnackbar />
      <SinalConcluido />
    </ThemeProvider>
  )
}
