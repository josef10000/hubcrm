# Crescimento e jornada

A tela fica em `/growth` e pode ser acessada por Produtos → Crescimento e jornada ou pela busca de comandos. As vistas compartilham filtros de nicho, produto, canal, perfil e datas. O funil pode ser exibido dentro do resumo ou aberto pela aba Funil. Um clique em uma etapa abre seus registros; um visitante abre a linha do tempo.

## Dados e significado dos números

As vendas próprias vêm dos pedidos existentes em `organizations/{orgId}/orders`. Somente pagamentos confirmados com status `paid` compõem a receita própria, antes de taxas e tributos. Reembolsos e chargebacks são apresentados separadamente. Pedidos legados sem `paidAt` ficam fora do recorte temporal até serem reconciliados com o provedor.

Comissões de afiliados entram pelo contrato `worker-affiliate-sale` e são contabilizadas pelo valor da comissão. Contadores manuais antigos sem data de recebimento permanecem em Distribuição e desempenho. Eles não são presumidos como receita do período.

Cada etapa do rastreador conta uma sessão por dia, produto e site. Repetir a mesma etapa na sessão não aumenta seu agregado. Uma sessão pode visitar vários produtos. Por isso o agregado de vários produtos não representa pessoas únicas. Os pedidos pagos são resultados do período, e as taxas entre etapas não representam uma coorte fechada. Retornos, checkouts diretos e cadastro opcional podem gerar etapas fora de sequência.

O alcance do funil usa apenas observações diárias entregues pelo provedor. Contadores cumulativos cadastrados manualmente continuam visíveis nos detalhes das publicações e não são usados para inventar alcance de um período.

Os agregados diários são consultados por intervalo de até 90 dias. Há limites de leitura de 15 mil agregados e 10 mil pedidos de cada origem por consulta. Uma resposta que atinge o limite apresenta aviso de totais parciais. O detalhamento individual usa até mil sessões recentes, e cada jornada tem paginação de 50 eventos. O tempo mediano usa o primeiro contato salvo no pedido ou a sessão recente vinculada e informa quantos pedidos foram medidos.

## Instalação nos sites

1. Cadastre o produto e associe seu nicho no painel.
2. Em Conexões, cadastre a origem HTTPS exata e os produtos daquele site. Cada subdomínio tem sua própria origem.
3. Copie o código de instalação. O código define uma função de inicialização e espera a chamada do seu gerenciador de consentimento para analytics.
4. Após consentimento, chame `iniciarJornadaAposConsentimento()`. Ao revogar, chame `HubJourney.revoke()`.
5. Após um formulário confirmar o cadastro, chame `HubJourney.track('lead_created')`. Em uma SPA, chame `page_view` na mudança de rota e `product_view` com o produto correspondente. A documentação do método é `HubJourney.track(kind, extra)`.

O rastreador é servido em `/assets/hub-journey.js`. Ele usa um cookie próprio por até 30 dias e sessões com inatividade de 30 minutos. Não usa impressão digital do dispositivo. Campos de URL registrados são reduzidos ao caminho, sem query string. Não inclua dados pessoais em UTMs.

Links para `/checkout` ou `/pay` na origem do Hub recebem os identificadores pseudônimos e as UTMs. Essa decoração pressupõe consentimento concedido. O checkout do servidor associa o histórico já existente ao pedido criado, preserva primeiro e último contato e evita substituir uma identidade anterior conflitante. A associação pelo link é uma evidência de navegador e não valida a identidade civil da pessoa. Domínios externos e outros aparelhos não são unidos automaticamente.

O endpoint público é `POST /api/public_checkout?action=track&siteId=...`. Ele aceita apenas os eventos de navegação do contrato, verifica origem, site habilitado, produto, consentimento, horário e limite diário. Eventos de venda não são aceitos por esse endpoint. Um ID de evento repetido é idempotente. O limite diário bloqueia novas escritas com 429. O navegador respeita Retry-After.

Enquanto o D1 está desativado, o rastreamento usa o Firestore com um limite compartilhado de **1.000 eventos novos por dia do Pacífico**. Cada evento pode usar até seis gravações. O orçamento é atômico, atravessa sites e organizações e deixa margem para o resto do Hub. O limite de cada site continua valendo. O teto abrange as gravações do rastreador, e consultas, checkouts e outros módulos ainda consomem as cotas do projeto.

### Cloudflare D1

1. Crie um banco D1 dedicado. O backend cria as tabelas, índices e gatilhos de forma idempotente no primeiro acesso ao banco. O [esquema SQL](../../../deploy/growth-d1/schema.sql) também fica disponível para auditoria e migrações manuais.
2. Configure `HUB_JOURNEY_D1_ACCOUNT_ID`, `HUB_JOURNEY_D1_DATABASE_ID` e `HUB_JOURNEY_D1_FROM_DAY` no servidor. O token pode estar em `HUB_JOURNEY_D1_TOKEN` ou, na Vercel, em `CodexD1Vercel`. O ID da conta usa `R2_ACCOUNT_ID` como padrão quando `HUB_JOURNEY_D1_ACCOUNT_ID` não estiver definido. Defina uma data futura em `AAAA-MM-DD`. O início vale à meia-noite de São Paulo. Mantenha o token apenas no servidor e habilite `CRON_SECRET` para a retenção executada pelo cron diário existente.
3. Valide em um site de teste com consentimento, da chegada ao checkout. Verifique a jornada, as etapas do funil e os limites em ambos os provedores. Use o mesmo banco D1 e data de corte entre deploys. Se precisar interromper a ingestão, pause os sites e preserve a configuração de leitura até recuperar o D1.

O D1 recebe eventos brutos, sessões e agregados a partir da data de corte. O histórico anterior continua acessível no Firestore. A aplicação consulta a configuração de cada site no Firebase e a reutiliza por até um minuto por instância. Identidades vinculadas ao checkout e pedidos continuam no Firebase. Sem dual-write, uma falha no D1 retorna erro temporário e o mesmo ID pode ser reprocessado com segurança.

O D1 aplica um teto compartilhado de 5.000 eventos novos por dia UTC e o limite local por site. Acompanhe leituras, gravações e armazenamento na conta da Cloudflare conforme o tráfego crescer. A rotina diária remove eventos e sessões após 90 dias em lotes e preserva os agregados. Os documentos legados do Firestore incluem `expiresAt`; a limpeza via TTL do Firebase depende da configuração e do plano do projeto. A remoção dos cookies não apaga registros já armazenados.

## Contrato com a VPS

Todas as operações autenticadas usam `/api/system_handler?action=growth&op=...`. A conta proprietária usa Firebase ID token. O worker usa o token de pareamento já existente `hubrt_...` da organização, com expiração e revogação verificadas no Hub.

O corpo das operações de escrita é `{ orgId, input }`. O contrato tipado fica em `src/shared/growth/contracts.ts`.

| Operação | Utilização |
| --- | --- |
| overview | GET com orgId, from e to |
| journey | GET com orgId, visitorKey e before opcional |
| save-product | Associa um produto existente a um nicho |
| save-site | Cadastra, altera ou pausa coleta de um site |
| save-connection | Configura canal, conta, BM/gerenciador, aplicativo, modalidade e credencial |
| queue | Prepara uma publicação com chave idempotente, formato, destino, horário e orçamento |
| cancel | Cancela somente itens ainda na fila |
| worker-config | Entrega configurações habilitadas e credenciais ao gateway autenticado |
| worker-verify | Registra confirmação real de conta e permissões pelo adaptador |
| worker-claim | Reserva uma publicação vencida para um dos canais suportados pelo worker |
| worker-result | Recebe identificador e URL retornados pelo provedor |
| worker-metrics | Recebe totais diários de impressões, cliques e investimento por publicação/conta/produto |
| worker-affiliate-sale | Recebe venda ou estorno de afiliado, com comissão e identificador externo |
| worker-touch | Registra um comentário ou contato de inbox recebido por integração autenticada |
| worker-identify | Relaciona um visitante a um lead existente da mesma organização |

Observações de métricas e recibos de afiliados usam `updatedAt` para evitar regressão por entregas fora de ordem. O valor de métricas é o total observado naquele dia, e deve substituir o registro anterior daquele mesmo agrupamento. Recibos de afiliados usam plataforma e externalId para deduplicação.

## Publicação automática

A fila distingue conteúdo orgânico de campanhas pagas. Campanhas exigem formato `campaign`, objetivo e orçamento diário positivo. A mídia e as permissões necessárias precisam ser validadas pelo adaptador antes de criar qualquer objeto remoto. Mudar conta ou modalidade depois do agendamento invalida o item antes da publicação.

O worker está em `deploy/operations-gateway/growth-worker.mjs`. Ele vem integrado ao gateway e fica habilitado somente quando `HUB_ENABLE_GROWTH_PUBLISHING=true` e existe um módulo local definido em `HUB_GROWTH_ADAPTER_MODULE`.

Esse módulo exporta um objeto com chaves de canal e adaptadores. Cada adaptador implementa `verify(connection, context)`, `reconcile(job, context)` e `publish(job, context)`. O contexto inclui um AbortSignal. A confirmação de publicação contém `remoteId` e `remoteUrl` HTTPS. O job inclui formato, mídia, destino rastreado, objetivo, orçamento, conta, credencial e chave idempotente.

Cada adaptador deve utilizar a API oficial, renovar OAuth quando necessário, validar escopos, tratar limites do canal e reconciliar pelo identificador idempotente antes de repetir uma requisição de resultado incerto. A reserva dura dez minutos. O worker salva o recibo remoto no disco antes de avisar o Hub e reutiliza esse recibo se a confirmação de rede falhar. Depois de cinco tentativas sem confirmação, o item exige revisão.

Os adaptadores nativos, autorizações OAuth e aprovações de aplicativos das plataformas ainda devem ser conectados na VPS. Credenciais podem ser cadastradas agora no Hub se HUB_OPERATIONS_ENCRYPTION_KEY estiver configurada. Elas são criptografadas com o armazenamento existente e não são devolvidas ao navegador.

| Canal | Preparação prevista |
| --- | --- |
| Instagram | Conta profissional, aplicativo Meta, permissões de publicação e BM quando aplicável |
| Facebook | Página, aplicativo Meta e permissões correspondentes |
| TikTok | Aplicativo, autorização de conteúdo e aprovações necessárias para a conta |
| Kwai | API ou acesso de parceiro disponível para a conta e modalidade |
| Pinterest | Aplicativo, conta e permissão de Pins |
| YouTube | Projeto/aplicativo e autorização do canal para vídeos |
| Google Ads | Conta de anúncios, gerenciador quando aplicável, OAuth e developer token |
| Blog | Adaptador do CMS usado no site |

Impressões dentro das redes, comentários e inbox dependem das permissões e dados oferecidos por cada provedor. O rastreador dos sites registra apenas os contatos observados nesses sites.

Contatos de inbox e comentários são recebidos pelo contrato worker-touch e precisam de um adaptador com as permissões do provedor. Eventos desse tipo não são aceitos do rastreador público. Quando o gateway associa identidades observadas ao mesmo lead, a jornada pode reunir até 20 identidades conhecidas da organização. A página informa quando esse limite foi atingido.
