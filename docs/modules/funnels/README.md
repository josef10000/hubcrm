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

## Biblioteca de blocos

A biblioteca prioriza aquisição e venda de produtos digitais e físicos, incluindo Kwai, Facebook orgânico, blog/SEO, Instagram Direct, acesso direto/indicação, produção e distribuição de conteúdo, marcação UTM, eventos de conversão, recuperação de checkout, teste A/B, atendimento pré-venda e pós-venda, entrega digital, retenção, onboarding de parceiros, campanhas colaborativas, expedição e devolução. Parcerias e atendimento têm categorias próprias. Categorias B2B e RH deixaram de ser sugeridas na biblioteca e modelos B2B foram removidos da galeria padrão; dados e funis antigos permanecem legíveis.

Blocos de expedição e devolução ajudam a mapear operações físicas, mas não movimentam estoque ou financeiro. Para isso, use os módulos de Commerce e Financeiro. Modelos B2B não aparecem na galeria padrão; funis existentes nessa categoria não são apagados.
