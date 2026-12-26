# Regras de dropdowns e janelas

Toda a interface usa vidro semitransparente derivado do tema ativo: painéis, cartões de métrica, campos, navegação, menus e diálogos. O fundo de trás deve continuar claramente visível. Trocar de tema adapta o matiz e o contraste, sem remover a translucidez.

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

## Superfícies e blocos de métricas

- Use `hub-panel` nas superfícies compartilhadas e `.hub-metric-grid`/`.hub-metric-tile` para resumos. `--hub-panel-bg`, `--hub-panel-line` e `--hub-control-bg` são derivados dos tokens do tema; não os substitua por cores opacas fixas, `bg-black`, azul-marinho ou outra cor sólida em temas escuros ou claros. Em estilos locais, use os tokens existentes em vez de redefinir o fundo. Marque ícone, rótulo, valor, apoio e adorno com `data-hub-metric-icon`, `data-hub-metric-label`, `data-hub-metric-value`, `data-hub-metric-note` e `data-hub-metric-decoration`.
- Siga o cartão financeiro aprovado em todas as áreas: superfícies transparentes/semitranslúcidas, carvão com nuance quente e gradiente sutil no escuro, contorno leve, cantos arredondados e sombra discreta; título e apoio suaves, valor grande e tabular; ícone em uma placa pequena e translúcida. Use detalhes semânticos para receita, despesa, alerta e resultado.
- Dados auxiliares do mesmo resumo ficam em linhas limpas com divisor fino, sem mini cartões encaixados. Não usar placas azuladas, bordas de alto contraste ou brilhos grandes. Cor semântica fica reservada para estados (`data-hub-metric-tone="success|warning|critical"`), e o tema escolhido controla o acento principal.
- Aplique a mesma linguagem visual em todas as áreas, inclusive Financeiro Pessoal, CRM, Commerce, Studio, Chat, Office, relatórios, menus e diálogos. Mantenha as adaptações de conteúdo e os widgets configuráveis; gráficos e barras de progresso permanecem quando explicam os dados. Tema claro adapta as superfícies sem mudar a hierarquia.
- Exceções visuais ficam restritas a canvases e superfícies de gráfico, mídia e fotos, prévias de produtos ou cartões bancários ilustrados, ações e estados semânticos. Um cartão de conteúdo comum não é exceção: deve continuar translúcido.
- Preserve a leitura pelo contraste do texto e pela borda suave. Não aumente a opacidade da placa para resolver legibilidade; ajuste a cor do texto, o blur moderado ou o contorno.
- O Estúdio de aparência controla paleta, atmosfera, translucidez e densidade por preferências locais aplicadas ao vivo. As opções de vidro respeitam os limites de translucidez do `DESIGN.md`; cores semânticas não seguem o acento escolhido.
- Na Visão Executiva, “Recolher painéis” oculta os resumos ao redor da Terra e deixa o globo ocupar a grade; “Mostrar painéis” restaura a composição. A preferência permanece no dispositivo.

## Verificação automatizada

`npm run check:ui-controls` impede reintroduzir selects/datalists nativos ou `input[list]` fora dos componentes compartilhados.


## Navegação e leitura contextual

Use a busca global existente para destinos e registros autorizados. Prévias laterais apresentam informações disponíveis e um atalho para o cadastro completo, com Escape, foco contido e retorno ao controle de origem. Dados ausentes não viram métricas fictícias.

Meu espaço mantém atalhos recentes e favoritos por conta e organização no dispositivo. Guarda somente destinos conhecidos e filtros de navegação. Formulários e rascunhos continuam sob responsabilidade de cada módulo. O modo foco oculta o cabeçalho e a dock e oferece saída explícita.

Catálogos extensos ficam recolhíveis. Estados operacionais dependem de verificação e telemetria reais. Falta de observação, especialmente de backups, aparece como informação indisponível. Preferências de redução de movimento do dispositivo têm prioridade sobre animações CSS.


## Campos numéricos

O Hub oculta as setas nativas dos campos `type=number` em todos os temas para preservar a aparência dos controles. O campo continua numérico, editável pelo teclado e sujeito a `min`, `max` e `step`. Quando uma tarefa exigir botões de ajuste, use controles explícitos com rótulos acessíveis e cores do tema.


## Central de Negócios

A Central mostra Hoje, Resultados, Estratégia, Estrutura e Saúde. Cada grupo abre suas ferramentas no próprio fluxo da página. O seletor completo com busca é opcional. A Visão geral é a entrada padrão. Saúde dos dados apresenta primeiro pendências observadas e recolhe verificações sem problemas, sempre exibindo horário da última consulta e aviso de leitura parcial.

## Cobertura da navegação

Siga a seção Hub Central 22.0 do [documento de design](../DESIGN.md). Ao criar um destino, inclua-o no catálogo utilizado por `src/app/explore/directory.ts` e valide o caminho visual no teste de navegador Hub 22. Respeite a permissão da rota mesmo para links provenientes de favoritos.

## Hub 24.0

Cada tela deve apresentar a tarefa principal no início e manter as demais opções acessíveis por navegação visível. Em larguras pequenas, agrupe destinos por assunto, quebre filtros em linhas ou use HubSelect. Não repita a seta do seletor no fundo. Tabelas e gráficos devem ter alternativa legível em telas estreitas. Separe última confirmação, dado ausente, estimativa e demonstração local. Indique onde a preferência é salva e ofereça desfazer para ajustes visuais imediatos.

Antes da publicação, execute o teste “Hub 24” em tests/workspace-browser/workspace.spec.ts. Ele visita dez destinos autenticados em 390, 820 e 1366 pixels, verifica a largura da área principal, registra erros da página e salva capturas móveis para revisão. Uma tela sem estouro na raiz ainda pode ter controles cortados internamente. Confira também a navegação por teclado e a legibilidade dos estados vazios.
