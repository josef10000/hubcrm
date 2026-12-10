# Criador de Funis

O criador fica dentro do Hub Central e desenha a jornada de aquisição, conversão e pós-venda em um canvas. Funis existentes continuam compatíveis, inclusive blocos antigos de categorias que não aparecem mais como opções principais na biblioteca.

## Contexto do funil

Cada funil pode apontar para uma oferta do Laboratório de Ofertas, um produto monitorado pelo módulo Crescimento, um ICP, um nicho, um objetivo e os canais previstos. A oferta estratégica e o produto usado na medição são selecionados separadamente: o segundo deve ser o mesmo ID de produto dos pedidos e do rastreador.

## Projeção e dados observados

- A projeção de visitas, receita e mídia é opcional, fica recolhida por padrão e é identificada como estimativa baseada nas taxas configuradas nos blocos.
- No inspetor, blocos de tráfego, página e oferta aceitam taxa estimada; tráfego pode receber custo por clique, e oferta aceita preço e comissão/link de afiliado. CPC começa em zero (inclusive nos blocos pagos) para não presumir custos. Valores não configurados contam como zero na projeção.
- Os dados observados podem ser lançados manualmente por período para cada etapa: visitas, conversões, investimento de mídia e receita. Cada período também pode ser ligado a um snapshot do funil e comparado a outro período registrado.
- Os períodos manuais ficam guardados no próprio funil (até 36 períodos); a visualização de cartões usa o período mais recente.
- **Métricas ao vivo** consulta um relatório autenticado com sessões e eventos do Hub Journey, pedidos pagos e reembolsados do checkout, comissões afiliadas e observações de canal recebidas por integrações. Aceita intervalos de 7, 30 ou 90 dias.
- Visitas, páginas, cliques e leads exigem site cadastrado, instalação do `hub-journey.js` e consentimento de analytics. As compras vêm dos pedidos confirmados. Impressões, cliques sociais e gasto só aparecem quando uma integração de canal envia observações reais. Sem fonte conectada, a interface mostra “Não medido”.
- O relatório consulta apenas o produto e o período escolhidos, reaproveita o resultado por até quatro minutos por instância do servidor e atualiza automaticamente a cada cinco minutos com a aba visível.
- O relatório real apresenta eventos por etapa do produto e canal. São sessões com aquele evento por dia, não uma coorte fechada de pessoas nem métricas específicas de cada nó arbitrário do canvas. Os campos manuais continuam separados.
- Pixels externos, APIs de conversão e publicação em redes sociais não são ativados pelo criador. A atualização externa depende das permissões, credenciais e worker da integração correspondente.

## Revisão, versões e variações

- **Revisar** identifica conexões quebradas/duplicadas, blocos isolados ou sem continuação, preços ausentes em ofertas e configurações de produto/aquisição ainda vazias. É uma checagem estrutural, não uma análise automática de conversão; múltiplas entradas e finais podem ser intencionais.
- O histórico preserva snapshots dos salvamentos manuais e permite restaurar uma versão. A comparação mostra a variação de título, blocos e conexões entre snapshots disponíveis.
- **Criar variação** duplica um fluxo do canvas com IDs próprios e linhas remapeadas. Ela mantém os vínculos de contexto do produto, mas começa sem dados observados para não misturar a medição do original com o experimento.
- O contexto liga o funil a produto, oferta, ICP, nicho e canais. O Studio já lê os funis como itens relacionados a produtos e outros ativos; resultados só aparecem conforme os vínculos e fontes reais disponíveis.
- **Preparar com DaVinci** gera um briefing contextual copiável com o pedido, objetivo, produto, canais e blocos atuais. A chamada da IA/runtime ainda não está conectada; portanto, o briefing não altera o canvas. Quando a conexão existir, a proposta deverá ser apresentada como rascunho revisável e exigir confirmação antes de publicar ou executar ações externas.
- No modo tela cheia, o canvas abre limpo: cabeçalho, biblioteca, inspetor, projeções, métricas e demais ferramentas ficam ocultos. O botão **Configurar** mostra os painéis; **Ocultar painéis** retorna ao canvas puro. Escape oculta os painéis primeiro e sai da tela cheia quando pressionado novamente.

## Biblioteca de blocos

A biblioteca prioriza aquisição e venda de produtos digitais e físicos, incluindo Kwai, Facebook orgânico, blog/SEO, Instagram Direct, acesso direto/indicação, produção e distribuição de conteúdo, marcação UTM, eventos de conversão, recuperação de checkout, teste A/B, atendimento pré-venda e pós-venda, entrega digital, retenção, onboarding de parceiros, campanhas colaborativas, expedição e devolução. Parcerias e atendimento têm categorias próprias. Categorias B2B e RH deixaram de ser sugeridas na biblioteca e modelos B2B foram removidos da galeria padrão; dados e funis antigos permanecem legíveis.

Blocos de expedição e devolução ajudam a mapear operações físicas, mas não movimentam estoque ou financeiro. Para isso, use os módulos de Commerce e Financeiro. Modelos B2B não aparecem na galeria padrão; funis existentes nessa categoria não são apagados.

### Cadastros reais nos blocos

Na biblioteca, escolha Produto físico, Produto digital ou Produto afiliado. O editor da etapa permite buscar e selecionar o cadastro existente. Produtos físicos e afiliados vêm do Hub Commerce, com opções separadas por variação/SKU; digitais, cursos e software vêm de Produtos. Blocos antigos continuam utilizáveis e podem receber um vínculo.

As etapas também podem selecionar páginas salvas, criativos próprios, canais/perfis presentes nas publicações, publicações de conteúdo, ICPs, subfunis e atendimentos quando houver um cadastro compatível. Blocos de lógica, notas e estados emocionais continuam como planejamento. Canais vinculados representam perfis registrados, sem executar uma publicação ou automação.

O funil salva a referência do registro. Nome, plano, preço, comissão e links da visualização e projeção são resolvidos com os dados atuais. A consulta exata acompanha os registros vinculados em tempo real, inclusive fora da lista de 500 registros recentes; permissões e organização são verificadas em cada fonte. Cadastros ausentes ou inacessíveis mostram um aviso, sem apresentar valores antigos como atuais. A lista de escolha carrega fontes adicionais somente quando necessário.

A edição dos dados originais fica no cadastro. Desvincular retorna ao preenchimento manual. Os links permitem abrir a página pública, o aplicativo, o checkout ou o cadastro de origem; o funil não recebe destinos privados de entrega, materiais internos nem credenciais. Afiliados sem comissão cadastrada não recebem comissão presumida na projeção.

### Navegação e organização visual

Os cards usam cores por função e imagens já cadastradas quando disponíveis. O zoom reduz os detalhes para ícone e nome na visão geral e revela mais informações ao aproximar. As dimensões permanecem estáveis para preservar as posições e as portas de conexão. As linhas possuem setas e rótulos, editáveis ao selecionar uma conexão. O menu Ferramentas concentra navegação, foco, estilo das conexões e organização.

**Buscar no funil** (Ctrl/Cmd+F fora dos campos) localiza etapas, produtos e canais pelo conteúdo exibido, centraliza o resultado e o destaca temporariamente. O inspetor separa Dados vinculados, Configuração, Tarefas e Guia. As miniaturas de páginas usam a imagem de uma seção existente, sem capturar ou executar o site externo.

**Organizar por etapas** distribui os blocos em Atrair, Engajar, Converter, Entregar e Reter, criando somente as áreas utilizadas. A ação substitui suas próprias molduras automáticas e preserva molduras manuais e conexões. O posicionamento pode ser desfeito.

**Desfazer/Refazer** conserva até 100 alterações da sessão, incluindo posições, conexões, exclusões, vínculos e roteamento. Um arraste ou edição contínua de um campo corresponde a uma alteração. Atalhos: Ctrl/Cmd+Z, Ctrl/Cmd+Shift+Z e Ctrl/Cmd+Y. Campos de texto conservam seu desfazer nativo. O histórico reinicia ao carregar outro documento; versões salvas permanecem no Histórico. Os autosaves são serializados para que uma gravação antiga não sobrescreva uma alteração posterior.
