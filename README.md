# Controls Life

Programa pessoal para Windows com três módulos: finanças, rotina e controle de ponto. A interface
é web e roda em uma janela própria, com Electron.

## Rodando

```
npm install
npm --prefix frontend install
npm run desktop
```

- `npm test` roda os testes do programa e das regras
- `npm run build:windows` gera o instalador `dist/ControlsLife-Setup.exe`
- `npm --prefix frontend run dev` abre só a interface no navegador, para desenvolvimento. Nesse modo
  os dados ficam no `localStorage`, separados dos dados do programa

## Estrutura

```
controls-life/
├── mobile/                      app Android (Capacitor)
├── desktop/                     janela, bandeja, dados, escolha da pasta e atualização (Electron)
└── frontend/src/
    ├── app/                     início da aplicação
    │   ├── abertura/            tira a tela de abertura quando tudo está pronto
    │   ├── atualizacao/         aviso de versão nova e opções de atualização
    │   ├── backup/              salva e restaura todos os módulos em JSON
    │   ├── configuracoes/       escolha da pasta dos dados e segundo plano
    │   ├── limpeza/             apaga os dados de todos os módulos
    │   ├── design/              painel do topo, combo de módulos, temas e cor do sistema
    │   ├── navegacao/           lista de módulos e módulo ativo
    │   └── recuperacao/         aviso e cópia de dados que não puderam ser lidos
    ├── compartilhado/           usado por mais de um módulo
    │   ├── design/              peças comuns; janela/ tem a janela, as etiquetas, o calendário e o horário
    │   ├── funcionalidades/
    │   └── infraestrutura/
    └── modulos/                 uma pasta por opção do combo
        ├── financas/            mesma divisão do ponto; telas: mensal/ e anual/
        ├── rotina/              mesma divisão do ponto; telas: dia/, semana/, mes/ e constancia/
        └── ponto/
            ├── dominio/         regras puras: jornada, avisos, resumo e banco de horas
            ├── validacao/       formulários e dados salvos
            ├── funcionalidades/ ações do sistema e hooks
            ├── infraestrutura/  save do módulo
            ├── design/          somente interface
            │   ├── componentes/
            │   └── telas/       uma pasta por aba: hoje/ e historico/
            ├── testes/
            ├── composicao.ts    liga as funcionalidades ao armazenamento
            └── index.ts         o que o módulo expõe para o app
```

## Dados

Cada módulo grava o seu arquivo JSON a cada mudança: `financas.json`, `rotina.json` e `ponto.json`,
na pasta `data` do local dos dados. O arquivo aparece no primeiro registro do módulo.

- O local padrão é `%APPDATA%\ControlsLife`. Em **Configurações**, a pessoa escolhe outra pasta: o
  programa reinicia e leva a pasta inteira para `<escolhida>\ControlsLife`. Em branco, volta ao padrão.
- A escolha fica em `%APPDATA%\ControlsLife-local.json`.
- Se o destino já tiver uma pasta `ControlsLife` com arquivos, a mudança é recusada. Se a cópia
  falhar, os dados continuam onde estavam. Se a pasta não estiver disponível ao abrir, o programa avisa.
- Desinstalar não apaga os dados.

O backup junta os três em um arquivo. Todo dado lido passa pela `validacao` do módulo antes de ser usado. O que não passa é
guardado em `<módulo>.corrompido.json`, e o programa avisa e oferece baixar a cópia.

Tema, cor do sistema e valores ocultos são preferências da interface: ficam no `localStorage` e não
entram no backup.

## Ponto

- **Jornada:** cada dia da semana tem entrada habitual, trabalho e almoço. Uma jornada vale a partir de uma
  data, então mudar não altera saldos antigos. Saves de antes da jornada configurável mantêm a meta de 8h
  em todos os dias já registrados.
- **Previsão:** a saída prevista é a que fecha a meta do dia. Compensa almoço adiantado ou atrasado e pausas.
- **Tipos de dia:** folga, feriado e férias não têm meta, e o que for trabalhado é hora extra. Atestado não gera
  saldo negativo nem positivo. Falta desconta a meta. Um dia sem registro não desconta nada.
- **Pausas:** são descontadas do trabalho. O almoço não é uma pausa.
- **Virada da noite:** os horários do dia seguinte continuam a conta do dia da entrada (01:00 vira 1500). Um
  turno aberto continua até 4h depois da saída prevista, e no mínimo até as 3h.
- **Banco de horas:** saldo inicial + saldos dos dias completos − horas compensadas ou pagas.
- **Folha em PDF:** `exportarPdf.ts` escreve o arquivo sem biblioteca, em uma página A4.

## Android

`mobile/` coloca a mesma interface em um app Android, com os três módulos.

```
npm --prefix mobile install
npm run build:android
```

Precisa do JDK (`JAVA_HOME`) e do SDK do Android (`ANDROID_HOME`). O resultado é `dist/ControlsLife.apk`,
um APK de teste, assinado com a chave de depuração deste computador. A cada versão, mude `versionName` e aumente
`versionCode` em `mobile/android/app/build.gradle`. Compilar para testar, sem
gerar o APK final, é `gradlew testDebugUnitTest assembleDebug` em `mobile/android`.

- Os dados ficam em arquivos no espaço privado do app, com os mesmos nomes do Windows. Desinstalar o app
  apaga tudo, e eles não entram no backup do Google: use o backup do próprio programa.
- Celular e computador não sincronizam. O backup leva os dados de um para o outro, e restaurar substitui
  os dados dos módulos.
- Backup, CSV e PDF abrem a tela do sistema para escolher onde salvar.
- Os avisos aparecem só com o app aberto na tela. Lembretes agendados ainda não existem.
- O que muda entre as plataformas fica em `compartilhado/infraestrutura`. A parte nativa está em
  `ArquivosPlugin.java`, `Saves.java`, `AtualizacaoPlugin.java` e `Baixador.java`.
- **Atualizações:** ao abrir, e a cada 6 horas de uso, o app procura a última Release e avisa se ela for mais nova.
  O `ControlsLife.apk` só é baixado quando a pessoa toca em **Atualizar agora**. O app confere o SHA-256 e abre a
  instalação do Android, que pede a confirmação. A Release precisa ter o APK, assinado com a mesma chave.

## Tela de abertura

A moeda, o calendário e a digital animados ficam em `frontend/index.html`, para aparecerem antes de a interface
carregar. `public/abertura.js` aplica o tema e a cor, e `app/abertura/concluirAbertura.ts` tira a tela quando os dados
foram lidos e a busca por atualização respondeu. Ela dura no mínimo 2 segundos, e a internet segura no máximo 4.

## Animações

- `compartilhado/design/digitacao.ts` mostra os textos como se fossem digitados ao abrir uma tela. Usa a
  CSS Custom Highlight API: só pinta o texto, sem mexer no conteúdo da página.
- `compartilhado/design/efeitoClique.ts` anima todos os botões a partir de um único ouvinte.
- `SinalConcluido` aparece quando `mostrarRetorno` recebe uma ação que pode ser desfeita. É só visual: os
  dados já foram gravados quando ele começa.
- Todas respeitam a opção do sistema de reduzir animações.

## Conta e cartão

- Cada gasto é pago pela **conta** (Pix, débito, boleto), que sai do caixa na hora, ou pelo **cartão**,
  que vai para a fatura em aberto. Nos dois casos conta como gasto no dia da compra.
- O tipo **Fatura** registra o pagamento: sai do caixa e abate a fatura, sem contar como gasto.
- A fatura em aberto é calculada (`faturaEmAberto`, em `dominio/resumo.ts`), nunca gravada. Dados salvos
  antes dessa separação são lidos como conta.
- Com o dia de fechamento e o de vencimento (`cartao`), `dominio/cartao.ts` separa a fatura fechada da atual,
  e `FinancasAvisos` lembra três dias antes e no dia. Os pagamentos quitam primeiro a mais antiga.
- Uma compra parcelada vira um lançamento por mês, com o mesmo `compraId`. São os únicos com data futura.
- `dominio/previsao.ts` calcula o fim do mês com o caixa, os fixos que faltam e a fatura.

## Categorias

Em Finanças, **Categorias** cria, renomeia e remove as categorias de cada tipo, que ficam salvas em
`financas.json`. Renomear atualiza os lançamentos e os fixos; remover passa os dois para "Outros", a
única que não pode ser mudada. As iniciais estão em `modulos/financas/dominio/tipos.ts` e valem para
quem ainda não tem categorias salvas. As de gasto podem ter um limite por mês (`limites`).

## Rotina

- **Rotinas** juntam tarefas para ligar e desligar todas de uma vez. Desligar grava uma pausa a partir
  de hoje: os dias passados, e o que já foi respondido hoje, não mudam. As prontas estão em
  `modulos/rotina/dominio/rotinas.ts`.
- Uma tarefa se repete por dias da semana (`diasSemana`) ou por `cadencia` (todo mês ou a cada N dias).
  `ate` é o primeiro dia em que ela deixa de valer.
- Mover ou arrastar uma tarefa que se repete muda só aquele dia: ela sai da série e vira avulsa.
- **Ficou para trás** mostra só tarefas avulsas; as que se repetem já voltam sozinhas.
- A sequência da **Constância** conta dias com todas as tarefas concluídas. Puladas e dias vazios não
  interrompem.
- Os campos novos de `rotina.json` são opcionais na leitura, então saves e backups antigos continuam valendo.

## Segundo plano

Fechar a janela deixa o programa ao lado do relógio, para os lembretes continuarem. **Sair**, no menu do
ícone, encerra. Em **Configurações** ou em **Rotina > Lembretes** dá para desligar isso e, no programa
instalado, abrir junto com o Windows. A escolha fica em `segundo-plano.json`, na pasta dos dados, e não
entra no backup.

O menu do ícone mostra o resumo do dia e bate o ponto, e o atalho global Ctrl+Alt+P faz o mesmo em qualquer
programa. A batida é feita pela interface, que continua carregada com a janela fechada. Tudo isso está em
`desktop/segundo-plano.cjs`.

## Atualizações

O programa instalado procura a última Release estável deste repositório ao abrir e a cada 6 horas. Ele baixa o instalador, confere o tamanho e o SHA-256 informados pelo GitHub e instala na
próxima abertura, ou na hora, em **Atualizar agora**. Em **Configurações** dá para procurar na hora ou
desligar a busca automática. O repositório é público, então não há token.

- `desktop/atualizador.cjs` procura e baixa; `desktop/instalacao.cjs` prepara a instalação.
- `desktop/atualizacao/auxiliar.ps1` roda fora do programa: espera ele fechar, instala e abre a versão nova.
  Se ela não abrir em 4 minutos, reinstala a anterior. `janela.ps1` mostra o andamento.
- Uma versão que falhou não é tentada de novo sozinha, só a pedido.
- Downloads e registros ficam em `atualizacoes`, na pasta dos dados, com uma cópia dos arquivos dos módulos
  feita antes de instalar. O motivo de uma falha fica em `atualizacoes/<id>/failure.log`.
- `nsis.guid`, no `package.json`, não pode mudar: é por ele que a instalação existente é encontrada.
- A versão 0.1.0 não tem atualizador. Quem a usa precisa instalar a 0.2.0 manualmente, uma vez.

As **notas de atualização** ficam em `frontend/src/app/notas/notas.json`, da mais nova à mais antiga. A janela
aparece uma vez por versão, depois de atualizar, e continua disponível em **Configurações**. Antes de instalar,
**O que muda** mostra a descrição da Release.

Para publicar uma versão:

1. `npm version patch --no-git-tag-version` (ou `minor`) na raiz, em `frontend` e em `mobile`, e a versão em `build.gradle`.
2. Escreva as notas da versão em `notas.json`. Sem elas, `npm test` falha.
3. `npm test`, `npm run build:windows` e `npm run notas`, que gera `dist/notas.md`.
4. Crie uma Release com a tag igual à versão (`0.2.1` ou `v0.2.1`) e anexe `dist/ControlsLife-Setup.exe`, sem
   mudar o nome. Cole `dist/notas.md` na descrição. Ela não pode ser rascunho nem pré-lançamento.

## Importar do banco

Em Finanças, **Importar do banco** lê a fatura do cartão ou o extrato da conta do Nubank em
PDF, CSV ou OFX. Tudo é lido no navegador (o PDF com `pdfjs-dist`, carregado só quando usado);
nenhum arquivo sai do computador. Antes de gravar, a pessoa revisa tipo e categoria sugeridos.

- Os leitores ficam em `modulos/financas/dominio/importacao/` (um por formato) e viram
  `Movimento`s; `classificar.ts` sugere tipo e categoria e monta os itens da revisão.
- Cada item ganha um id estável, então importar o mesmo arquivo de novo não duplica. Itens com
  a mesma data, valor e sentido (entrada ou saída) de um lançamento existente vêm desmarcados.
- Vários arquivos podem ser importados juntos. São lidos um por vez, e cada um é comparado com
  os anteriores do lote: a mesma transação em dois arquivos vem desmarcada no segundo.
- Os itens da fatura entram como **Cartão** e os do extrato como **Conta**. O pagamento da fatura vem
  marcado no extrato e desmarcado na fatura, para não contar duas vezes.
- Se o extrato trouxer o saldo (OFX e PDF), a revisão compara com o caixa daquele dia e oferece o ajuste.
- A categoria que a pessoa trocou é sugerida de novo para o mesmo lugar (`aprender.ts`).
- Importar de novo uma fatura antiga passa para o cartão as compras que estavam salvas como conta.
- CSV e OFX são mais precisos que PDF. Para outro banco, adicione um leitor que devolva `Leitura`.

## Regras da arquitetura

- `dominio` não importa React, MUI nem nada das outras camadas do módulo.
- `design` mostra dados e chama `funcionalidades`. Não acessa `infraestrutura` do módulo.
- Um módulo não importa outro. O que for comum vai para `compartilhado`.
- O app usa apenas o `index.ts` de cada módulo.

Para criar um módulo, adicione a pasta em `modulos/` e registre-a, com ícone e descrição, em
`app/navegacao/modulos.ts`. As cores do sistema estão em `app/design/cor.ts`.
