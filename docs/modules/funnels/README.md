# Criador de Funis

O criador fica dentro do Hub Central e desenha a jornada de aquisição, conversão e pós-venda em um canvas. Funis existentes continuam compatíveis, inclusive blocos antigos de categorias que não aparecem mais como opções principais na biblioteca.

## Contexto do funil

Cada funil pode apontar para uma oferta do Laboratório de Ofertas, um ICP, um nicho, um objetivo e os canais previstos. O vínculo herda o `productId` da oferta e habilita um atalho para a tela Crescimento com o produto e nicho selecionados. Os canais podem ser acrescentados livremente.

## Projeção e dados observados

- A projeção de visitas, receita e mídia é opcional, fica recolhida por padrão e é identificada como estimativa baseada nas taxas configuradas nos blocos.
- No inspetor, blocos de tráfego, página e oferta aceitam taxa estimada; tráfego pode receber custo por clique, e oferta aceita preço e comissão/link de afiliado. CPC começa em zero (inclusive nos blocos pagos) para não presumir custos. Valores não configurados contam como zero na projeção.
- Os dados observados podem ser lançados manualmente por período para cada etapa: visitas, conversões, investimento de mídia e receita. Cada período também pode ser ligado a um snapshot do funil e comparado a outro período registrado.
- Os períodos manuais ficam guardados no próprio funil (até 36 períodos); a visualização de cartões usa o período mais recente.
- A tela Crescimento apresenta os dados rastreados pelo Hub Journey, publicações, UTMs e pedidos do checkout para o produto vinculado. O atalho não cria nem ativa rastreamento novo.
- Pixels externos, APIs de conversão e publicação em redes sociais continuam sendo tarefas de planejamento, não integrações ativadas pelo criador de funis.

## Biblioteca de blocos

A biblioteca prioriza aquisição e venda de produtos digitais e físicos, incluindo Kwai, Facebook orgânico, blog/SEO, Instagram Direct, acesso direto/indicação, produção e distribuição de conteúdo, marcação UTM, eventos de conversão, recuperação de checkout, teste A/B, atendimento pré-venda e pós-venda, entrega digital, retenção, onboarding de parceiros, campanhas colaborativas, expedição e devolução. Parcerias e atendimento têm categorias próprias. Categorias B2B e RH deixaram de ser sugeridas na biblioteca e modelos B2B foram removidos da galeria padrão; dados e funis antigos permanecem legíveis.

Blocos de expedição e devolução ajudam a mapear operações físicas, mas não movimentam estoque ou financeiro. Para isso, use os módulos de Commerce e Financeiro. Modelos B2B não aparecem na galeria padrão; funis existentes nessa categoria não são apagados.
