// Roda antes da interface, para a tela de abertura já sair com o tema e a cor escolhidos.
// As cores são as de src/app/design/cor.ts; um teste confere se continuam iguais.
;(function () {
  var cores = {
    verde: ['#17714b', '#57c795'],
    azul: ['#2f57c4', '#8fb0ff'],
    roxo: ['#7440b8', '#c3a0f7'],
    vermelho: ['#b81f33', '#ff8a90'],
    laranja: ['#a84b00', '#ffa552'],
  }
  var tema = null
  var cor = null
  try {
    tema = localStorage.getItem('mui-mode')
    cor = localStorage.getItem('controls-life-cor')
  } catch (erro) {
    // Sem armazenamento, valem o tema do sistema e o verde.
  }
  var escuro = tema === 'dark' || (tema !== 'light' && matchMedia('(prefers-color-scheme: dark)').matches)
  var par = Object.prototype.hasOwnProperty.call(cores, cor) ? cores[cor] : cores.verde
  var raiz = document.documentElement
  raiz.classList.toggle('abertura-escura', escuro)
  raiz.style.setProperty('--abertura-cor', par[escuro ? 1 : 0])

  // Se a interface não carregar, a animação não pode ficar rodando para sempre.
  setTimeout(function () {
    var texto = document.querySelector('#abertura .abertura__texto')
    if (texto) texto.textContent = 'O Controls Life não conseguiu abrir. Feche e abra de novo.'
  }, 20000)
})()
