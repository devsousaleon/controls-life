import { Suspense, useEffect } from 'react'
import { CssBaseline, ThemeProvider } from '@mui/material'
import { BotaoBackup } from './backup/design/BotaoBackup'
import { BotaoCor } from './design/BotaoCor'
import { BotaoTema } from './design/BotaoTema'
import { useCorDestaque } from './design/cores'
import { RetornoSnackbar } from '../compartilhado/design/RetornoSnackbar'
import { SwitchModulos } from './design/SwitchModulos'
import { temas } from './design/temas'
import { modulos } from './navegacao/modulos'
import { useModuloAtivo } from './navegacao/useModuloAtivo'

export function App() {
  const { id, nome, Tela } = useModuloAtivo()
  const cor = useCorDestaque()

  useEffect(() => {
    document.title = `${nome} | Controls Life`
  }, [nome])

  return (
    <ThemeProvider theme={temas[cor]} defaultMode="system">
      <CssBaseline enableColorScheme />
      <header className="topo">
        <div className="grupo">
          <div className="grupo__cabecalho">
            <span className="marca">Controls Life</span>
            <div className="ferramentas">
              <BotaoCor />
              <BotaoTema />
              <BotaoBackup />
            </div>
          </div>
          <SwitchModulos ativo={id} />
        </div>
      </header>
      <main className="pagina">
        <Suspense fallback={null}>
          <Tela />
        </Suspense>
      </main>
      <div className="avisos">
        {modulos.map(({ id: chave, Avisos }) => Avisos && <Avisos key={chave} />)}
      </div>
      <RetornoSnackbar />
    </ThemeProvider>
  )
}
