# Regras de dropdowns e janelas

As telas usam controles consistentes do Hub, com superfície opaca, cores do tema ativo e comportamento uniforme em claro, escuro, tela cheia e dispositivos touch.

## Dropdowns

- Use `HubSelect` para escolher entre valores e `HubAutocomplete` para texto livre com sugestões.
- Não adicione `<select>`, `<datalist>` ou `input[list]` diretamente às telas. `HubSelect` preserva formulário, FormData e validação através de um select nativo oculto; o verificador permite isso somente no componente compartilhado.
- O painel se posiciona junto ao controle, ajusta-se à viewport, funciona com teclado e fecha por clique fora, Escape ou seleção. Menus em tela cheia e diálogos nativos mantêm o painel na camada correta.
- Estilize o controle visível pelo `className` e pelos tokens do sistema. Não dependa do popup nativo do navegador.

## Janelas e menus flutuantes

- Diálogos com backdrop fecham quando o clique começa fora do conteúdo; cliques dentro não dispensam o diálogo.
- Confirmações retornam `false` e prompts retornam `null` quando descartados externamente, preservando o contrato de cancelamento.
- Menus e popovers usam `useOutsideDismiss`. O clique fecha as camadas atingidas por fora, de dentro para fora, até encontrar a primeira que contém o alvo. Painéis portados recebem `data-hub-popup` para não dispensar acidentalmente uma janela ancestral que contém esse painel.
- Escape fecha a camada mais interna. Em chamada ativa, tela cheia ou edição que não deve perder conteúdo, mantenha um controle explícito para sair.
- Ao adicionar ou alterar uma janela, confira clique fora, clique dentro, Escape, dropdown aninhado e modo de tela cheia.

## Blocos de métricas

- Use `.hub-metric-grid` no conjunto de indicadores e `.hub-metric-tile` em cada métrica resumida. Marque rótulo, valor e apoio com `data-hub-metric-label`, `data-hub-metric-value` e `data-hub-metric-note`.
- Mantenha o fundo integrado à tela: sem placa individual, contorno, sombra ou quadrado colorido atrás do ícone. Hierarquia vem do espaço, tipografia e contraste do valor. Ícones podem aparecer pequenos e sem moldura.
- Use cor semântica só quando transmitir estado ou sinal de atenção; marque o valor com `data-hub-metric-tone="success|warning|critical"`. Não transforme painéis de conteúdo, formulários, tabelas, gráficos nem widgets configuráveis em métricas planas.
- Barras de progresso e gráficos que explicam uma proporção podem permanecer; retire apenas a decoração de fundo do bloco (`data-hub-metric-decoration`). Preserve a legibilidade em tema claro/escuro e em telas estreitas.

## Verificação automatizada

`npm run check:ui-controls` impede reintroduzir selects/datalists nativos ou `input[list]` fora dos componentes compartilhados.
