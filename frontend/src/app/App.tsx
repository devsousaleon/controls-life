import { Suspense, useEffect } from 'react'
import { CssBaseline, ThemeProvider } from '@mui/material'
import { BotaoAtualizacao } from './atualizacao/BotaoAtualizacao'
import { BotaoBackup } from './backup/design/BotaoBackup'
import { BotaoCor } from './design/BotaoCor'
import { BotaoTema } from './design/BotaoTema'
import { useCorDestaque } from './design/cores'
import { RetornoSnackbar } from '../compartilhado/design/RetornoSnackbar'
import { useTipoPasta } from '../compartilhado/infraestrutura/pastaLocal'
import { SwitchModulos } from './design/SwitchModulos'
import { temas } from './design/temas'
import { modulos } from './navegacao/modulos'
import { useModuloAtivo } from './navegacao/useModuloAtivo'
import { BotaoPasta } from './pasta/BotaoPasta'
import { ConfigurarPasta } from './pasta/ConfigurarPasta'

export function App() {
  const { nome } = useModuloAtivo()
  const cor = useCorDestaque()
  const pasta = useTipoPasta()

  useEffect(() => {
    document.title = `${nome} | Controls Life`
  }, [nome])

  return (
    <ThemeProvider theme={temas[cor]} defaultMode="system">
      <CssBaseline enableColorScheme />
      {/* Os módulos só aparecem com a pasta aberta: antes disso não há onde salvar. */}
      {pasta === 'pronta' ? <Sistema /> : pasta !== 'carregando' && <ConfigurarPasta />}
      <RetornoSnackbar />
    </ThemeProvider>
  )
}

function Sistema() {
  const { id, Tela } = useModuloAtivo()

  return (
    <>
      <header className="topo">
        <div className="grupo">
          <div className="grupo__cabecalho">
            <span className="marca">Controls Life</span>
            <div className="ferramentas">
              <BotaoCor />
              <BotaoTema />
              <BotaoPasta />
              <BotaoBackup />
              <BotaoAtualizacao />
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
    </>
  )
}
