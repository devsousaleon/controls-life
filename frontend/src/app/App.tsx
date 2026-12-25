import { useEffect } from 'react'
import { CssBaseline, ThemeProvider } from '@mui/material'
import { BotaoBackup } from './backup/design/BotaoBackup'
import { BotaoConfiguracoes } from './configuracoes/design/BotaoConfiguracoes'
import { BotaoTema } from './design/BotaoTema'
import { RetornoSnackbar } from '../compartilhado/design/RetornoSnackbar'
import { SwitchModulos } from './design/SwitchModulos'
import { temas } from './design/temas'
import { modulos } from './navegacao/modulos'
import { AvisoCopias } from './recuperacao/design/AvisoCopias'
import { useModuloAtivo } from './navegacao/useModuloAtivo'

export function App() {
  const { id, nome, Tela } = useModuloAtivo()

  useEffect(() => {
    document.title = `${nome} | Controls Life`
  }, [nome])

  return (
    <ThemeProvider theme={temas[id]} defaultMode="system">
      <CssBaseline enableColorScheme />
      <div className="topo">
        <span className="marca">Controls Life</span>
        <SwitchModulos ativo={id} />
        <div className="ferramentas">
          <BotaoBackup />
          <BotaoConfiguracoes />
          <BotaoTema />
        </div>
      </div>
      <main className="pagina">
        <AvisoCopias />
        <Tela />
      </main>
      <div className="avisos">
        {modulos.map(({ id: chave, Avisos }) => Avisos && <Avisos key={chave} />)}
      </div>
      <RetornoSnackbar />
    </ThemeProvider>
  )
}
