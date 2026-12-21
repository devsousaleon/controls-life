const api = window.controlsLifeAbertura
const $ = id => document.getElementById(id)

function mostrar(estado) {
  $('versao').textContent = estado.versao ? 'Versão ' + estado.versao : ''
  $('titulo').textContent = estado.titulo
  $('detalhe').textContent = estado.detalhe
  $('contagem').textContent = estado.contagem
  const barra = $('barra')
  barra.hidden = estado.erro
  barra.classList.toggle('medida', estado.progresso !== null)
  barra.firstElementChild.style.width = estado.progresso !== null ? Math.round(estado.progresso * 100) + '%' : ''
  $('pular').hidden = !estado.podePular
  $('tentar').hidden = !estado.erro
}

$('fechar').addEventListener('click', () => api.fechar())
$('pular').addEventListener('click', () => api.pular())
$('tentar').addEventListener('click', () => api.tentar())
api.observar(mostrar)
api.estado().then(mostrar).catch(() => {})
