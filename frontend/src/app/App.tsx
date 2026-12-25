import { useEffect } from 'react'
import { CssBaseline, ThemeProvider } from '@mui/material'
import { BotaoBackup } from './backup/design/BotaoBackup'
import { BotaoConfiguracoes } from './configuracoes/design/BotaoConfiguracoes'
import { BotaoOcultar } from './design/BotaoOcultar'
import { BotaoTema } from './design/BotaoTema'
import { RetornoSnackbar } from '../compartilhado/design/RetornoSnackbar'
import { SwitchModulos } from './design/SwitchModulos'
import { temas } from './design/temas'
import { modulos } from './navegacao/modulos'
import { AvisoCopias } from './recuperacao/design/AvisoCopias'
import { paginas } from './navegacao/paginas'
import { usePaginaAtiva } from './navegacao/usePaginaAtiva'

export function App() {
  const { id, nome, Tela } = usePaginaAtiva()

  useEffect(() => {
    document.title = `${nome} | Controls Life`
  }, [nome])

  // Ctrl+1, Ctrl+2… abrem as páginas na ordem do switch.
  useEffect(() => {
    function ouvir(evento: KeyboardEvent) {
      if (!evento.ctrlKey || evento.altKey || evento.shiftKey) return
      if (document.querySelector('.MuiModal-root')) return
      const pagina = /^[1-9]$/.test(evento.key) ? paginas[Number(evento.key) - 1] : undefined
      if (!pagina) return
      evento.preventDefault()
      window.location.hash = `#/${pagina.id}`
    }
    window.addEventListener('keydown', ouvir)
    return () => window.removeEventListener('keydown', ouvir)
  }, [])

  // Cada página começa do topo; senão herdaria a rolagem da anterior.
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [id])

  return (
    <ThemeProvider theme={temas[id]} defaultMode="system">
      <CssBaseline enableColorScheme />
      <div className="topo">
        <span className="marca">Controls Life</span>
        <SwitchModulos ativo={id} />
        <div className="ferramentas">
          <BotaoOcultar />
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
