# Hub Central 21.0

Entrega única sobre a navegação da [19.6](HUB_19.md). Cada processo continua com um único cadastro. As telas só exibem dados e confirmações recebidos no espaço selecionado.

## Onde trabalhar

| Objetivo | Onde entrar | O que conferir |
| --- | --- | --- |
| Acompanhar a esteira do DaVinci | Integrações e agentes → Equipe e habilidades, Conselho e metas e Conhecimento | Níveis de autonomia de 0 a 4 derivados das permissões, simulação de delegação e escopo da [AI Memory do Akita](AI_MEMORY.md). O Office reflete bloqueios e revisões observados. |
| Conferir economia das execuções | Modelos e custos e Consumo e políticas | JEV, orçamento, tempos e custos estimados ou registrados. Cada nova tentativa começa com contadores próprios e preserva o histórico financeiro. |
| Proteger canais e marcas | Central de negócios → Ativos digitais, depois Integrações e agentes → Saúde e custos → Hub Shield | Perfil por marca, dependências, impacto, suspensões e recuperação. A mesma conexão controla as publicações. |
| Analisar crescimento | Crescimento | Comparar canais e períodos, segmentar, revisar atribuição, definir metas e exportar. SEO usa o CSV diário do Search Console no navegador. A recompra exige pagadores identificáveis. CAC, churn e LTV de cenário dependem das premissas informadas. |
| Ensaiar e revisar | Central de negócios → Simulador e Decisões | Ensaiar duplicação, falha, recuperação e reversão em memória. A retrospectiva usa pagamentos digitais confirmados posteriores à decisão. A coincidência temporal não prova causalidade. |
| Conferir entrega de dados | Integrações e agentes → Homologação → Hub Events e Hub Data | Consultar fila, tipos e pendências. O reprocessamento não dispara uma nova compra, mensagem ou postagem. |

## Segurança e recuperação

Três falhas consecutivas de publicação suspendem aquela conta. Investigue a causa, verifique novamente a conexão, confirme no provedor o estado das publicações pendentes e só então libere a conta. Revogar uma credencial comprometida também exige revogação no provedor.

O plano de ambiente exportado em Saúde e custos usa a revisão da marca. A VPS precisa criar o isolamento solicitado, testar acesso privado, negação entre marcas e restauração e só depois informar o resultado autenticado em `services.workspace_<idDaMarca>`. O campo `version` deve corresponder à revisão exportada. Uma edição exige nova verificação. O plano por si só não provisiona recursos.

Use [Hub Secrets](HUB_SECRETS.md) para testar a leitura da candidata antes de ativar. A comparação com o ambiente indica igualdade de valor. Somente o modo duplo permite contingência automática com valor idêntico. Uma chave virtual serve ao gateway do Hub. O provedor recebe a credencial real resolvida no servidor.

## Ativação de eventos na futura VPS

1. Em homologação, valide [a infraestrutura PostgreSQL](VPS_DATA_MIGRATION.md) e faça backup restaurável. Rode `sh deploy/infrastructure/test-events20.sh` com Docker disponível. O ensaio usa banco descartável.
2. Em `deploy/infrastructure`, execute `sh prepare.sh`. Em banco novo o Compose aplica a inicialização. Em banco existente, pare os consumidores, aplique `queue.sql` como administrador e, se a política ainda não existir, aplique em transação o trecho de `roles.sh` de `GRANT DELETE ON hub_jobs` até o fim de `CREATE POLICY expire_events`. Não recrie os usuários. Atualize também os demais consumidores para que deixem a fila event.v1 reservada ao receptor.
3. Defina `HUB_EVENTS_ORG` com a organização autorizada e execute `docker compose -f compose.yaml -f events20.yaml up -d --build`. Publique somente os POST de /events/v1/push, /status e /retry por proxy HTTPS para 127.0.0.1:18093, sem registrar corpos nem autorização. Sincronize o relógio.
4. Ative TTL no grupo Firestore `eventDelivery20`, campo `expiresAt`. No servidor do Hub, defina a mesma organização, `HUB_EVENTS_ORIGIN` com a origem HTTPS sem caminho ou barra final e `HUB_EVENTS_SIGNING_KEY` com o conteúdo de `secrets/events`. Nunca use prefixo VITE. Essa chave de infraestrutura é exclusiva do receptor.
5. Consulte a fila, gere uma jornada de teste e confira sua entrega. Interrompa temporariamente o receptor, produza um evento de teste, restabeleça o serviço e reenvie as pendências. Verifique a contagem antes de liberar produção. Para desligar a ponte, remova a origem no servidor e reaplique a configuração. Preserve o banco e as pendências.

O espelho recebe jornadas aceitas, pagamentos confirmados pelo fluxo Asaas, eventos de execução e revisão, falhas de publicação e suspensão automática. Os demais tipos previstos no contrato exigem produtores próprios. Não há carga retroativa. O painel agrega por tipo os eventos processados. Pedidos, receitas e atribuição continuam nas fontes originais. A janela do PostgreSQL é de 90 dias desde a entrada, com limpeza horária. Os identificadores são pseudonimizados. O envio usa confirmação e, em falha, grava uma pendência por ID. Se ambos os serviços falharem simultaneamente, reconcilie com a origem. Cada reenvio manual tenta até dez pendências locais e recoloca as falhas remotas elegíveis na fila.

## Aceite externo pendente

Com a VPS, valide um piloto do DaVinci com três especialistas, autorização e resposta no canal de origem, gravação e consulta de memória, limites de custo, recuperação de backup e isolamento real. Use o [guia de segredos da VPS](VPS_SECRETS18.md) e a [avaliação do Agentes.chat](AGENTES_CHAT_20.md). As plataformas externas dependem de permissões próprias. Testes com provedores simulados não confirmam saldo, escopos ou validade de chaves reais.

O ponto de retorno do código é a tag `retorno-pre-hub-central-20.0`. Antes de reverter, pause os consumidores novos e preserve registros e backups. A tag não restaura dados.
