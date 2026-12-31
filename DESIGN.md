# Hub Central — sistema visual

## Identidade e autoridade visual

Hub Central usa uma linguagem unificada de vidro translúcido. O fundo ambiental precisa continuar visível através dos painéis, widgets, controles de navegação, menus e diálogos em todas as áreas e temas. No escuro, a superfície usa carvão com um leve matiz derivado do acento atual; no claro, vidro fosco claro. Bordas finas, cantos arredondados e sombra curta separam os níveis sem criar placas sólidas. Métricas apresentam números grandes e tabulares; rótulos menores e suaves; ícones ficam em pequenas placas translúcidas. Verde, vermelho e âmbar comunicam estados positivos, críticos e de atenção. O acento principal continua personalizável pelo tema selecionado.

O estilo de referência aprovado é um cartão financeiro compacto: superfície escura com leve gradiente ambiental, contorno de baixo contraste e sombra curta; título e descrição alinhados; valor em destaque; dados auxiliares organizados em linhas sem mini cartões internos; gráfico ou indicador fino quando explicar a tendência. Não usar cartões chapados azulados, bordas fortes, brilho difuso pesado ou caixas para cada número.

Crescimento usa as mesmas superfícies translúcidas do Hub; verde suave e dourado marcam estados e etapas de venda. Seu tema claro adapta superfícies e contraste sem criar uma paleta de painéis à parte.

Office preserva cenários e personagens pixel art; a interface de edição e acompanhamento usa os mesmos princípios de controles do Hub. Ideas Studio mantém seu acento turquesa e sua aplicação independente. Carteira e biblioteca preservam materiais e efeitos 3D como parte funcional da experiência.

## Tokens

A fonte de verdade das cores globais é `src/index.css`: `--primary-*`, `--surface-bg`, `--surface-elevated`, `--surface-glass`, `--text-main`, `--text-muted`, `--color-success`, `--color-warning`, `--color-error`. Tokens TS devem referenciar essas variáveis, sem impor outra paleta. Tokens específicos de Financeiro, Office e Studio são aliases ou extensões documentadas do mesmo sistema.

Padrões de interação ficam em `src/shared/ui-system/foundations.css` e os controles React em `src/shared/design-system`. O espaçamento usa passos de 4 px. Controles têm altura confortável, foco visível e alvo ampliado para toque. Os títulos de páginas têm hierarquia clara; textos de apoio, campos e configurações precisam ser legíveis sem zoom. Rótulos dentro de cenários e grafos podem acompanhar o zoom do conteúdo.

## Superfícies e hierarquia

Toda a aplicação — incluindo financeiro pessoal, CRM, Commerce, Studio, Chat, Office, relatórios, modais e menus — usa superfícies semitransparentes com os mesmos tokens de painel. Empregar `hub-panel` para superfícies compartilhadas e `hub-metric-grid`/`hub-metric-tile` para métricas. Variações por domínio ficam nos dados, gráficos e acentos semânticos, não em uma paleta de cartões independente.

Os tokens `--surface-elevated`, `--surface-glass`, `--hub-panel-bg`, `--hub-panel-line` e `--hub-control-bg` são semitransparentes em todos os temas. No escuro, `--surface-elevated` tem até 42% de opacidade, `--surface-glass` até 34% e `--hub-panel-bg` até 30%; no claro, `--surface-elevated` tem até 76%, mantendo o aspecto de vidro fosco. Ao trocar o tema, a translucidez permanece e só matiz, contraste e acento se adaptam. Não use fundos opacos fixos para painéis e campos, nem reintroduza azul-marinho, preto chapado ou cores locais de domínio. Isso vale para Financeiro Pessoal, Visão Executiva, CRM, Commerce, Studio, Chat, Office, relatórios, menus, cabeçalhos e diálogos.

Implemente painéis compartilhados com `hub-panel`, métricas com `.hub-metric-grid`/`.hub-metric-tile`, e campos com `--hub-control-bg`. Estilos locais devem derivar desses tokens em vez de redefinir `background`, `--surface-elevated` ou `--surface-glass` com uma cor sólida. Use blur moderado e bordas discretas para manter a leitura, sem escurecer o painel para simular profundidade. Mantenha texto legível com contraste próprio; não dependa de reduzir sua opacidade.

### Preferências de aparência

Configurações oferece paleta/acento, atmosfera do fundo (âmbar, oceano, aurora, neutro), intensidade do vidro (sutil, equilibrado, definido) e densidade (confortável/compacta). São preferências locais ao dispositivo, aplicadas ao vivo e restauráveis. A intensidade sutil baixa a opacidade sem ultrapassar o limite translúcido; a opção definida permanece abaixo dos máximos publicados acima. Indicadores semânticos nunca acompanham a cor de destaque. Na tela Visão Executiva, o controle “Recolher painéis” oculta os resumos em torno da Terra, expande o globo e salva a preferência local; “Mostrar painéis” restaura a composição.

Exceções precisam corresponder à função do elemento: área de visualização de canvas ou gráfico, mídia, imagem de produto, cartão bancário ilustrado, botão de ação ou indicador semântico. Essas peças preservam o estilo necessário à sua função; não servem como justificativa para manter painéis comuns opacos.

Usar três níveis: fundo ambiental escuro, painel escuro ligeiramente elevado e controles/ações claramente interativos. Bordas quentes e discretas delimitam painéis; gradientes são sutis; sombra curta ajuda separar cartões sem efeito neon. Em dados auxiliares relacionados, preferir uma linha divisória fina em vez de novos cartões. A versão clara mantém estrutura, contraste e acentos, adaptando as superfícies para tons claros.

A ação principal de cada área se destaca pelo acento. Ações secundárias usam superfícies neutras e ações destrutivas têm texto ou ícone reconhecível. Não depender exclusivamente de cor, hover ou ícones sem nome acessível para explicar uma ação.

## Componentes e estados

Botões, campos, seletores, mensagens e janelas compartilham foco, espaçamento, bordas, estados desabilitado e de carregamento. O carregamento impede ações duplicadas; não desloca o conteúdo inesperadamente. Erros descrevem o problema e o caminho de recuperação. Estados vazios oferecem o primeiro passo; não apresentam números inventados.

Formulários extensos abrem em janela ou painel com rolagem interna, título acessível, fechamento visível, retorno de foco e suporte a Esc quando não há salvamento em andamento. A dock fica suprimida durante edição protegida. O componente deve preservar os fluxos existentes de persistência.

## Layouts por superfície

- Financeiro, inclusive o pessoal: seguir os cartões de resumo da referência; números tabulares, entradas/saídas em cores semânticas, ícones em placas discretas, dados secundários alinhados e sem caixas aninhadas. Privacidade mascara todos os valores sem interromper gráficos ou movimento.
- Studio: grafo ocupa seu painel, nunca uma faixa estreita central; inspetor lateral rola independentemente no desktop. A expansão é uma ação explícita, e a aplicação cabe na altura disponível.
- Chat: histórico flexível, campo de mensagem acessível e dock sem sobreposição. Em celular, priorizar a conversa selecionada e oferecer retorno à lista.
- Office: cenário e monitores permanecem protagonistas; controles de edição e informações possuem contraste e tamanho confortáveis. Tela cheia privilegia o escritório; barras ocultáveis preservam acesso por teclado e toque.

## Movimento, responsividade e acessibilidade

Use a composição `Interactions` para revisar curvas de entrada, troca de capas e confirmação. O adaptador `SymplesUI` ocupa até 4 KiB com gzip. A fila, os gestos e a reprodução respondem de imediato. Vincule confirmações a respostas reais e preserve os indicadores de progresso ao desativar o movimento. Ao ocultar o aplicativo, cancele efeitos e mantenha o áudio independente.

**Remotion é o padrão de animação do Hub Central, Symples Music e Symples Play.** Crie novas animações de marca, aberturas, sequências e transições coreografadas em `scripts/brand-motion`. Use `npm run motion` para revisar os quadros no Studio. Compartilhe curvas e arte com o navegador por meio de `npm run motion:compile` e valide com `npm run motion:check`. Mantenha o editor e os vídeos fora do carregamento dos apps. A tela pronta determina a saída da abertura, inclusive em conexões rápidas. Respeite a preferência por movimento reduzido.

Movimentos da interface sinalizam seleção, abertura e conclusão. Os tokens compartilhados definem 120 ms para controles, 160 ms para mudanças de cor e 220 ms para superfícies; use as classes `hub-motion-control`, `hub-motion-colors` e `hub-motion-surface` em vez de `transition-all`. Mantenha as propriedades animadas explícitas e não anime layout sem necessidade.

Usar `prefers-reduced-motion` para reduzir efeitos ambientais e de interface preservando os estados e o feedback de carregamento. Não interromper a representação de tarefas por uma preferência visual. Adaptação para toque, foco e teclado pertence ao componente, não a uma correção isolada por página.

Conferir desktop 1440×900, notebook 1280×720 e celular 390×844. Conferir tema claro, foco por teclado, formulários, erro, vazio, textos longos, inspeção independente e tela cheia. Capturas e testes demonstram os fluxos observados; não equivalem a certificação completa WCAG.

## Impeccable no desenvolvimento

Usar a versão 4.12.1, Apache-2.0, para contexto, detector e revisão. Instalação de skills local ao projeto, sem hooks automáticos e sem live mode no site publicado. As preferências aprovadas acima prevalecem sobre sugestões estéticas genéricas. O detector é evidência de problemas; não determina sozinho a qualidade do produto.


### Conforto e navegação

Menus de preferências e catálogos extensos usam seções recolhíveis. Estados vazios explicam a próxima ação. Carregamento de rotas usa estrutura visual translúcida com anúncio acessível, sem indicar sincronização de dados quando apenas o código da tela está carregando.

A busca oferece prévias laterais para registros autorizados. Meu espaço guarda atalhos recentes e favoritos no dispositivo. Foco tem saída visível e Escape, preservando o fechamento prioritário de diálogos. Movimento reduzido do dispositivo prevalece sobre as animações CSS.

## Experiência 19 — navegação e continuidade

- Para áreas com muitas seções, usar `SectionNav` de `src/shared/experience`. Agrupar por tarefa, manter texto e ícone, identificar a seleção com `aria-current` e deixar a ação primária em um único lugar. Em espaços estreitos, oferecer um seletor pesquisável com todas as opções. Manter os destinos acessíveis por URL quando a rota já oferece esse recurso.
- Favoritos e recentes dependem da conta e da organização. Salvar identificadores de telas e preferências de apresentação. Nunca incluir chaves, mensagens, saldos ou respostas do agente nesses registros.
- Usar `Drawer` para detalhes com rolagem vertical independente. Garantir Escape, clique externo, retorno do foco e proteção de rascunhos. Respeitar o modo privacidade inclusive em cópias, painéis abertos e exportações.
- Para relatórios agregados, usar `ReportTable` com identificação única na primeira coluna. Abaixo de 490 px úteis, cada registro traz os rótulos junto aos valores. Em Kanban, mapas e editores, manter o deslocamento da área de trabalho separado do menu.
- Navegação e ações devem caber sem rolagem lateral. Validar em 390, 820 e 1366 px e com teclado. Respeitar `prefers-reduced-motion`, superfícies translúcidas do tema e as três densidades existentes.
- Informar o escopo das métricas. Ausência de telemetria requer indicação explícita. Não mostrar uma estimativa como saldo, tarefa real ou confirmação de execução.

## Hub Central 22.0 — navegação sem busca obrigatória

**Toda ferramenta principal deve ter um caminho visual de até três ações a partir da barra do Hub.** O percurso de referência é abrir Explorar o Hub, escolher a área e selecionar a ferramenta. A contagem termina na entrada da ferramenta. Abrir um registro, confirmar uma operação ou autenticar-se continua exigindo as etapas próprias da ação.

- A busca, os atalhos, os favoritos e os recentes aceleram caminhos que já existem. Toda opção de busca que abre uma ferramenta também deve estar no diretório ou ter um controle visível na tela correspondente. Mantenha o catálogo de destinos e as permissões alinhados com as rotas.
- Organize por intenção, com nomes em português, ícones reconhecíveis e descrições curtas para destinos ambíguos. Reserve números de versão para documentação. A dock compacta oferece o diretório quando os grupos deixam de caber.
- Exiba as áreas principais sem barra lateral permanente nem rolagem horizontal. Mostre as ferramentas da área escolhida e identifique a seleção com texto e estado acessível. Use menus de três pontos para ações secundárias. Toda ação essencial deve funcionar por toque, mouse e teclado, sem depender de passar o ponteiro.
- Preserve a URL, filtros, seleção e posição ao voltar quando aplicável. Mantenha um caminho visível para a área superior e uma saída explícita de modos imersivos. Diálogos têm título, foco inicial, retorno de foco, Escape, fechamento externo e proteção contra perda de rascunhos.
- Na Central de Negócios, use Hoje, Resultados, Estratégia, Estrutura e Saúde. No Hub Space, use Meu espaço, Notas, Biblioteca, Tarefas, Metas e Favoritos. Hub Office identifica o escritório dos agentes. Diferencie os materiais empresariais do acervo pessoal.
- A captura rápida deve preservar a tela de origem e informar se a gravação foi confirmada. O conteúdo pessoal exige autorização explícita para uso futuro por IA. Mantenha o modo privacidade e o vidro translúcido do tema.
- Antes de publicar, percorra os destinos com a busca vazia, sem favoritos, em 390, 820 e 1366 px. Teste permissões, teclado, toque, retorno e um título longo. Atualize os testes do diretório quando criar ou mover uma ferramenta.

## Hub Central 24.0 — telas adaptativas

- Dê prioridade à tarefa atual. Apresente uma ação principal, seções identificadas e filtros secundários sob demanda. Mantenha explícito o caminho de volta.
- Use a mesma origem de dados para atalhos, detalhes e painéis. Informe a última leitura, sinalize dados parciais e identifique demonstrações e projeções. Separe planejamento de conexão confirmada.
- Em telas estreitas, use navegação agrupada e detalhes por seleção. A agenda sinaliza eventos com pontos e lista o conteúdo do dia escolhido. O Office ajusta a câmera sem deslocar os móveis.
- Respeite o tema, a transparência e a privacidade em estados vazios, filtros, gráficos e telas ampliadas. Use um único ícone de abertura por seletor.
- Verifique os fluxos de 390, 820 e 1366 px descritos em [Regras de interação](docs/ui-interaction-rules.md). Os caminhos por área estão em [Hub 24](docs/HUB_24.md).

## Hub Central 25.0 a 26.0

- Na dock, use Início, Negócios, Criação, Inteligência, Ambientes e Pessoal. Escolha um destino principal por ferramenta. Deixe os destinos autorizados acessíveis em Explorar, sem depender da busca.
- Escreva **E Commerce** e **Funis**. Preserve Hub Central, Hub City e DaVinci. Mude rótulos sem renomear URLs ou chaves de dados.
- Ofereça um resumo no próprio contexto. Mostre o produto no topo e uma ação para limpar a seleção. Explique o alcance do filtro. Não altere o significado de totais globais.
- Respeite privacidade, permissões, densidade e movimento reduzido. Mantenha painéis translúcidos e dê contraste próprio aos menus sobrepostos. Preserve a saída por toque externo, botão e Escape.
- Identifique dados fictícios, projeções e históricos locais. A autorização de contexto para um agente vale por envio e deve ser explícita.
