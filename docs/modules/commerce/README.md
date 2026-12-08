# Hub Commerce

Hub Commerce é uma área interna do Hub Central, acessada pelo mesmo menu/dock, login, organização e tema. O domínio `/ecommerce` é exclusivo para produtos físicos e suas vendas. O catálogo estratégico existente continua separado.

## Fluxos disponíveis

- Catálogo de produtos físicos em categorias personalizáveis: roupas, calçados, acessórios, casa e decoração, eletrônicos, beleza, esporte, brinquedos, alimentos, pet, papelaria, automotivo e novas categorias criadas pelo proprietário. Produtos antigos sem `productType` continuam sendo tratados como físicos.
- Cadastro separa produto próprio de produto físico afiliado. Os próprios controlam saldo por SKU; os afiliados podem registrar link e comissão sem afirmar que o Hub controla o estoque do parceiro.
- Kits físicos e combos podem ser montados com SKUs próprios. A venda, reserva, expedição e devolução movimentam os componentes; o custo do kit é calculado a partir deles.
- Preparação de vitrine com slug, campos de SEO, instruções de envio/retirada e opção de inclusão. A aba Vitrine e a prévia desktop/celular são internas; não publicam a loja nem processam checkout.
- Pedidos guardam canal, origem, campanha e conteúdo/UTMs para análise das vendas de produtos físicos.
- Variantes independentes por SKU com cor, tamanho, código de barras, custo, preço, preço mínimo e ponto de reposição.
- Até 100 variantes por produto na primeira versão, mantendo o documento mestre dentro de limites controláveis do Firestore.
- Fotos comprimidas para WebP, com limite de dimensão 1.800 px e qualidade 84, antes de enviar ao Cloudflare R2.
- Precificação por canal com comissão, taxa de pagamento, impostos, embalagem, subsídio de frete e reserva para devoluções; preço sugerido por SKU/canal e preço específico usado ao registrar pedido.
- Desempenho derivado dos pedidos por canal e produto: receita após reembolso e contribuição estimada usando custos e taxas configuradas.
- Fornecedores com contato, documento fiscal opcional, prazo, pedido mínimo, condições e compras vinculadas.
- Pedidos de compra com recebimento parcial. O estoque e o custo médio ponderado são atualizados somente quando as unidades são conferidas. O frete da compra é rateado pelas unidades recebidas.
- Estoque físico por variante, quantidade reservada, disponibilidade calculada, localização, ajustes auditados, nível de reposição e movimentações.
- Pedido manual por canal com itens, desconto, frete, cliente/contato opcionais, UTMs, reserva transacional dos produtos próprios, confirmação de pagamento, separação, envio, entrega e cancelamento.
- Devolução com motivo, condição (revendável, avariada ou sem retorno físico), valor parcial/total reembolsado e observações. Só itens revendáveis voltam ao estoque; o retorno é auditado.
- Painel Hoje com dados reais registrados no módulo, atenção de reposição e pedidos recentes.
- Visão de Canais e APIs marca cada integração externa como não conectada e mostra pré-requisitos e qualidade do catálogo. O contrato prepara IDs externos e divergências futuras de preço/estoque, mas não consulta nem publica canais até a conexão real.
- A aba **Lojas** centraliza lojas próprias, Shopify, Nuvemshop, WooCommerce e marketplaces. Cada cadastro pode guardar link público da vitrine e link do painel de gestão, com ações para abrir cada um em nova aba. Acesso usa a autenticação oficial do serviço; o Hub não grava senha, token nem sessão. O estado inicial é “Apenas links salvos”, sem sugerir sincronização.

## Persistência e limites atuais

Os documentos vivem em `organizations/{orgId}/ecommerce_*`. Regras do Firestore restringem leitura e alterações a `MANAGE_SETTINGS` e à organização atual. Links das lojas são consultados apenas quando a aba Lojas é aberta, sem adicionar um listener permanente de Firestore. Reservas de pedido, expedição, devolução, ajustes e recebimentos usam transações; os movimentos não podem ser alterados ou removidos pelo cliente.

Para manter a leitura inicial previsível, a tela carrega até 1.000 produtos, 3.000 SKUs de estoque, 300 fornecedores, 200 compras, 500 pedidos e 100 movimentações mais recentes. A navegação paginada do histórico completo é uma evolução necessária antes de o volume operacional se aproximar desses limites.

As fotos usam Cloudflare R2 porque o Hub já dispõe de upload assinado e CDN `storage.hubsymples.com.br`; as pastas seguem `ecommerce/{orgId}/products/{productId}/images/`. O endpoint exige token Firebase para essa árvore e valida a organização antes de assinar o upload. Cloudinary continua disponível nos módulos que já usam esse serviço, sem duplicar o armazenamento do Commerce.

O cadastro, estoque, compra, venda manual e acompanhamento operacional funcionam sem IA, VPS ou API externa. O estado inicial dos canais permanece manual. Ainda não são iniciados checkouts físicos, OAuth, sincronização de marketplace, cálculo de frete por API, geração de etiquetas, publicação social, OCR, recomendação de compra ou conciliação automática. Asaas continua na área financeira atual; não criamos uma segunda credencial de pagamento. Serviços, ingressos e produtos digitais ficam fora do Hub Commerce.

Os valores da visão Hoje são calculados a partir dos pedidos e saldos do módulo. Receita é valor bruto registrado, não conciliação contábil; capital em estoque é quantidade física pelo custo cadastrado; o custo de SKU passa a considerar o custo médio ponderado e o rateio de frete após recebimentos. A contribuição por canal é uma estimativa com base nas taxas e custos informados pelo usuário e deve ser atualizada conforme os contratos e o regime tributário reais.

## Manutenção

- Contratos: `src/domains/ecommerce/contracts.ts`.
- Repositório e transações: `src/domains/ecommerce/commerceRepository.ts`.
- Interface interna: `src/domains/ecommerce/EcommerceView.tsx`, `StoreLinksPanel.tsx` e `ecommerce.css`.
- Upload e compressão: `src/domains/ecommerce/imageUpload.ts`, `src/lib/r2.ts`, `api/storage_handler.ts`.
- Regras de acesso: `firestore.rules`.

Integrações futuras devem usar adaptadores separados e idempotentes, preservar o estoque como fonte do saldo disponível, validar webhooks e não duplicar dados financeiros. Consulte também o [plano de migração para VPS e Cloudflare](../../PLANO_MIGRACAO_VPS_CLOUDFLARE_N8N.md).
