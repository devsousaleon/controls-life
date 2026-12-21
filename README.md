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

## Aplicativo para Windows (Electron)

O mesmo sistema roda como aplicativo, com o Chromium do Electron por trás. Na raiz do projeto:

```
npm install
npm run desktop        # compila a interface e abre o aplicativo
npm run desktop:dev    # abre o aplicativo sobre o Vite, recarregando ao salvar
npm run test:desktop   # testes do lado desktop (pasta de dados e contrato da Release)
```

- A interface é servida pelo protocolo próprio `controls-life://app/`, então o armazenamento do
  navegador (tema, cor) fica estável entre versões. O perfil fica em `%APPDATA%\Controls Life`.
- No aplicativo, a pasta de dados é lida e gravada pelo processo principal (`desktop/pasta-dados.cjs`):
  a pasta escolhida abre direto na próxima vez, sem pedir permissão de novo. O formato do
  `controls-life.json` é o mesmo do navegador.
- Ao fechar, a janela espera as gravações pendentes terminarem.

### Atualização pelo GitHub

Na abertura, o `ControlsLife.exe` portátil consulta a última Release do repositório
(`devsousaleon/controls-life` por padrão). Se houver versão mais nova, baixa, confere tamanho e
SHA-256, troca o executável e reinicia. Se a nova versão não abrir em até 2 minutos, a anterior volta
(fica uma cópia `ControlsLife.previous.exe` ao lado). O botão **Atualizações** no topo mostra a versão,
procura atualizações, liga/desliga a verificação na abertura e configura repositório e token (para
repositório privado, um token com `Contents: read`, guardado criptografado pelo Windows).

Para publicar uma versão:

1. Suba o `version` do `package.json` da raiz (ex.: `0.2.0`).
2. `npm run release:windows` gera em `dist/` o `ControlsLife.exe` e o `controls-life-update.json`.
3. Crie no GitHub a Release `v0.2.0` (não pré-lançamento) e anexe os dois arquivos.

## Estrutura

```
controls-life/
├── desktop/                     aplicativo Electron: janela, pasta de dados e atualização
├── tools/                       geração do executável, da Release e do ícone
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
  a mesma data e valor de um lançamento existente vêm desmarcados.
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
