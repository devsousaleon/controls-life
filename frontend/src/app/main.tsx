import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { iniciarPasta } from '../compartilhado/infraestrutura/pastaLocal'
import { App } from './App'
import './design/estilos.css'

void iniciarPasta()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
