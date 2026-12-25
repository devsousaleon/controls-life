# Controls Life

Aplicação web pessoal com três módulos: finanças, rotina e controle de ponto.

## Rodando

```
cd frontend
npm install
npm run dev
```

- `npm test` roda os testes das regras
- `npm run build` verifica os tipos e gera a versão de produção em `frontend/dist/`

## Estrutura

```
controls-life/
├── docs/ideias/                 imagens das telas planejadas
└── frontend/src/
    ├── app/                     início da aplicação
    │   ├── backup/              salva e restaura todos os módulos em JSON
    │   ├── design/              temas claro e escuro e switch de módulos
    │   └── navegacao/           lista de módulos e módulo ativo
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
            ├── infraestrutura/  armazenamento no navegador
            ├── design/          somente interface
            │   ├── componentes/
            │   └── telas/       uma pasta por aba: hoje/ e historico/
            ├── testes/
            ├── composicao.ts    liga as funcionalidades ao armazenamento
            └── index.ts         o que o módulo expõe para o app
```

## Dados

Cada módulo grava em JSON no `localStorage` do navegador a cada mudança, em uma chave
própria (`controls-life:financas`, `:rotina` e `:ponto`). O backup junta os três em um
arquivo. Todo dado lido passa pela `validacao` do módulo antes de ser usado.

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
