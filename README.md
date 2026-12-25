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
├── desktop/                     janela, arquivos dos dados e escolha da pasta (Electron)
└── frontend/src/
    ├── app/                     início da aplicação
    │   ├── backup/              salva e restaura todos os módulos em JSON
    │   ├── configuracoes/       escolha da pasta dos dados
    │   ├── limpeza/             apaga os dados de todos os módulos
    │   ├── design/              temas claro e escuro, ocultar valores e switch de páginas
    │   ├── inicio/              tela Hoje, com o cartão `Resumo` de cada módulo
    │   ├── navegacao/           lista de módulos, páginas e página ativa
    │   └── recuperacao/         aviso e cópia de dados que não puderam ser lidos
    ├── compartilhado/           usado por mais de um módulo
    │   ├── design/
    │   ├── funcionalidades/
    │   └── infraestrutura/
    └── modulos/                 uma pasta por opção do switch
        ├── financas/            mesma divisão do ponto; telas: mensal/ e anual/
        ├── rotina/              mesma divisão do ponto; telas: dia/, semana/ e mes/
        └── ponto/
            ├── dominio/         regras puras: jornada, avisos e resumo
            ├── validacao/       formulário e dados salvos
            ├── funcionalidades/ ações do sistema e hooks
            ├── infraestrutura/  save do módulo
            ├── design/          somente interface
            │   ├── componentes/
            │   └── telas/       uma pasta por aba: hoje/ e historico/
            ├── testes/
            ├── composicao.ts    liga as funcionalidades ao armazenamento
            └── index.ts         o que o módulo expõe para o app
```

## Usando

- Clique no título do período para ir direto a um mês, ano ou dia. Período, aba e filtros
  continuam os mesmos ao trocar de página, até fechar o programa.
- Em Finanças, **Período** mostra de uma data a outra, útil para o ciclo da fatura. Clicar em um
  mês do gráfico anual abre o mês; clicar em uma categoria filtra a lista.
- No mês e no ano em andamento, a comparação com o anterior vai só até o mesmo dia.
- O olho no topo oculta os valores em dinheiro na tela. Formulários, a revisão da importação e
  arquivos exportados continuam com os valores.

| Atalho | O que faz |
|---|---|
| `Ctrl+1` a `Ctrl+4` | Hoje, Finanças, Rotina e Ponto |
| `←` `→` | Período anterior e próximo |
| `H` | Volta para o período de hoje |
| `N` | Novo lançamento, tarefa ou dia de ponto |
| `/` | Vai para a busca |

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
- Pagamento de fatura vem desmarcado nos dois lados: os gastos do cartão entram pela fatura.
- CSV e OFX são mais precisos que PDF. Para outro banco, adicione um leitor que devolva `Leitura`.

## Regras da arquitetura

- `dominio` não importa React, MUI nem nada das outras camadas do módulo.
- `design` mostra dados e chama `funcionalidades`. Não acessa `infraestrutura` do módulo.
- Um módulo não importa outro. O que for comum vai para `compartilhado`.
- O app usa apenas o `index.ts` de cada módulo.

Para criar um módulo, adicione a pasta em `modulos/`, registre-a em
`app/navegacao/modulos.ts` e defina sua cor em `app/design/temas.ts`.
