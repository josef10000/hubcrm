# Hub Central — sistema visual

## Identidade e autoridade visual

Este documento registra a identidade existente aprovada pelo usuário. O trabalho é um refinamento. Hub Central combina superfícies escuras de azul profundo, acento personalizável, ícones Lucide e tipografia Inter com suas alternativas do sistema. O tema claro já existente continua disponível.

Crescimento usa painéis de tom carvão e verde suave para hierarquia de dados, acento vinculado ao tema do Hub e dourado para a etapa de venda. Seu tema claro adapta superfícies e contraste.

Office preserva cenários e personagens pixel art; a interface de edição e acompanhamento usa os mesmos princípios de controles do Hub. Ideas Studio mantém seu acento turquesa e sua aplicação independente. Carteira e biblioteca preservam materiais e efeitos 3D como parte funcional da experiência.

## Tokens

A fonte de verdade das cores globais é `src/index.css`: `--primary-*`, `--surface-bg`, `--surface-elevated`, `--surface-glass`, `--text-main`, `--text-muted`, `--color-success`, `--color-warning`, `--color-error`. Tokens TS devem referenciar essas variáveis, sem impor outra paleta. Tokens específicos de Financeiro, Office e Studio são aliases ou extensões documentadas do mesmo sistema.

Padrões de interação ficam em `src/shared/ui-system/foundations.css` e os controles React em `src/shared/design-system`. O espaçamento usa passos de 4 px. Controles têm altura confortável, foco visível e alvo ampliado para toque. Os títulos de páginas têm hierarquia clara; textos de apoio, campos e configurações precisam ser legíveis sem zoom. Rótulos dentro de cenários e grafos podem acompanhar o zoom do conteúdo.

## Superfícies e hierarquia

Usar fundo, painel e elemento interativo para representar níveis de informação. Borda suave delimita agrupamentos; sombra e transparência são reservadas a camadas flutuantes e materiais já aprovados. Fundos ambientais permanecem discretos e não competem com texto, números ou sprites.

A ação principal de cada área se destaca pelo acento. Ações secundárias usam superfícies neutras e ações destrutivas têm texto ou ícone reconhecível. Não depender exclusivamente de cor, hover ou ícones sem nome acessível para explicar uma ação.

## Componentes e estados

Botões, campos, seletores, mensagens e janelas compartilham foco, espaçamento, bordas, estados desabilitado e de carregamento. O carregamento impede ações duplicadas; não desloca o conteúdo inesperadamente. Erros descrevem o problema e o caminho de recuperação. Estados vazios oferecem o primeiro passo; não apresentam números inventados.

Formulários extensos abrem em janela ou painel com rolagem interna, título acessível, fechamento visível, retorno de foco e suporte a Esc quando não há salvamento em andamento. A dock fica suprimida durante edição protegida. O componente deve preservar os fluxos existentes de persistência.

## Layouts por superfície

- Financeiro: números alinhados, valores com algarismos tabulares, navegação distinguível e ações de investimentos/patrimônio fáceis de localizar. Dados reais, estimativas e valores indisponíveis são identificados.
- Studio: grafo ocupa seu painel, nunca uma faixa estreita central; inspetor lateral rola independentemente no desktop. A expansão é uma ação explícita, e a aplicação cabe na altura disponível.
- Chat: histórico flexível, campo de mensagem acessível e dock sem sobreposição. Em celular, priorizar a conversa selecionada e oferecer retorno à lista.
- Office: cenário e monitores permanecem protagonistas; controles de edição e informações possuem contraste e tamanho confortáveis. Tela cheia privilegia o escritório; barras ocultáveis preservam acesso por teclado e toque.

## Movimento, responsividade e acessibilidade

Movimentos da interface sinalizam seleção, abertura e conclusão. Os tokens compartilhados definem 120 ms para controles, 160 ms para mudanças de cor e 220 ms para superfícies; use as classes `hub-motion-control`, `hub-motion-colors` e `hub-motion-surface` em vez de `transition-all`. Mantenha as propriedades animadas explícitas e não anime layout sem necessidade.

Usar `prefers-reduced-motion` para reduzir efeitos ambientais e de interface preservando os estados e o feedback de carregamento. Não interromper a representação de tarefas por uma preferência visual. Adaptação para toque, foco e teclado pertence ao componente, não a uma correção isolada por página.

Conferir desktop 1440×900, notebook 1280×720 e celular 390×844. Conferir tema claro, foco por teclado, formulários, erro, vazio, textos longos, inspeção independente e tela cheia. Capturas e testes demonstram os fluxos observados; não equivalem a certificação completa WCAG.

## Impeccable no desenvolvimento

Usar a versão 4.12.1, Apache-2.0, para contexto, detector e revisão. Instalação de skills local ao projeto, sem hooks automáticos e sem live mode no site publicado. As preferências aprovadas acima prevalecem sobre sugestões estéticas genéricas. O detector é evidência de problemas; não determina sozinho a qualidade do produto.
