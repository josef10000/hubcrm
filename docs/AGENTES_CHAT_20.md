# Agentes Chat no Hub Central

**Recomendação** — manter o gateway do Hub e a rota planejada para Hermes. Avaliar o Agentes Chat como serviço opcional para conversas em canais. Ele tem usuários, agentes, permissões e histórico próprios. Usá-lo como outra fonte de decisões duplicaria parte da Esteira DaVinci. A API de mensagens permite um piloto mais restrito.

Análise estática da [revisão 860040f](https://github.com/agentes-chat/agentes-chat/tree/860040fd73f27fc0bf9afa8217215fe7822e8588). Nenhum serviço foi instalado, nenhuma chave foi enviada e nenhuma integração foi ativada.

## O que a revisão permite concluir

| Área | Evidência e consequência |
| --- | --- |
| Licença | O [README](https://github.com/agentes-chat/agentes-chat/blob/860040fd73f27fc0bf9afa8217215fe7822e8588/README.md) e a [licença AGPL-3.0](https://github.com/agentes-chat/agentes-chat/blob/860040fd73f27fc0bf9afa8217215fe7822e8588/LICENSE) permitem auto-hospedagem. Antes de modificar o servidor, revisar em especial a seção 13 sobre oferta do código correspondente aos usuários pela rede. Manter o adaptador separado via HTTP e revisar as obrigações aplicáveis antes da distribuição. |
| Infraestrutura | O [guia](https://github.com/agentes-chat/agentes-chat/blob/860040fd73f27fc0bf9afa8217215fe7822e8588/SELF_HOSTING.md) sugere inicialmente 2 vCPUs, 4 GB de RAM e 20 GB de disco para uma equipe pequena, sem medição. O [Compose](https://github.com/agentes-chat/agentes-chat/blob/860040fd73f27fc0bf9afa8217215fe7822e8588/docker-compose.yml) inclui banco PostgreSQL com pgvector. Dimensionar à parte as máquinas dos agentes, navegadores, backups, o Hub e a mídia. |
| Acesso sem navegador | A [API de integração](https://github.com/agentes-chat/agentes-chat/blob/860040fd73f27fc0bf9afa8217215fe7822e8588/apps/server/src/routes/integration-api.ts) usa token de aplicativo. Permite listar canais, ler mensagens e publicar onde há `can_post`. A [identidade do aplicativo](https://github.com/agentes-chat/agentes-chat/blob/860040fd73f27fc0bf9afa8217215fe7822e8588/docs/adr/0251-integration-apps.md) limita o acesso a canais autorizados e impede aprovar ações em nome de uma pessoa. |
| Administração | As [rotas de agentes](https://github.com/agentes-chat/agentes-chat/blob/860040fd73f27fc0bf9afa8217215fe7822e8588/apps/server/src/routes/app/agents.ts) exigem sessão. A [API de operador](https://github.com/agentes-chat/agentes-chat/blob/860040fd73f27fc0bf9afa8217215fe7822e8588/docs/adr/0056-operator-api-and-external-provisioning.md) tem poderes amplos, inclusive uma variante de leitura. Não foi confirmado um contrato de criação, edição e remoção de agentes com escopo mínimo por aplicativo. Manter o cadastro externo manual no piloto. |
| Eventos | O [webhook assinado](https://github.com/agentes-chat/agentes-chat/blob/860040fd73f27fc0bf9afa8217215fe7822e8588/docs/adr/0251-integration-apps.md) entrega `message.created`. O [WebSocket](https://github.com/agentes-chat/agentes-chat/blob/860040fd73f27fc0bf9afa8217215fe7822e8588/apps/server/src/realtime/ws.ts) exige sessão. O [fluxo do operador](https://github.com/agentes-chat/agentes-chat/blob/860040fd73f27fc0bf9afa8217215fe7822e8588/apps/server/src/operator/events.ts) usa cursor e inclui eventos de execução como `run.finished` conforme a especificação do operador. Uma resposta no canal, por si só, deixa a missão pendente de validação. |

## Piloto proposto para a VPS

1. Usar um ambiente isolado com DaVinci e três agentes de teste. Mapear IDs externos aos cadastros existentes. Manter tarefas reais no fluxo atual, sem envio simultâneo a dois motores.
2. Criar um aplicativo para um único canal de teste. Guardar o token e o segredo de assinatura em entradas separadas do Hub Secrets, acessíveis apenas ao adaptador no servidor. Evitar cookies, token de operador, chaves dos modelos e cópias da memória privada do Akita.
3. Conferir autonomia, aprovação humana, orçamento e permissão antes do envio. Consultar `GET /api/v1/channels` e publicar um pedido sintético com identificador de correlação em `POST /api/v1/messages`.
4. Validar assinatura, horário, aplicativo e canal de cada webhook. Deduplicar por ID, ignorar as próprias mensagens e reconciliar lacunas por `GET /api/v1/messages`. Em caso de timeout, verificar a entrega antes de reenviar. Tratar a resposta como conteúdo externo sem autoridade para executar comandos.
5. Testar revogação, canal sem permissão, assinatura inválida, entrega repetida, indisponibilidade, custo e latência. Impedir execução em caso de dúvida. Para reverter, desativar a rota e revogar as credenciais do piloto.

**Pendências** — medir consumo real, validar entrega e correlação ponta a ponta e confirmar se há integração de execução com privilégios mínimos e custo auditável. A chave de um provedor de modelos e o token do aplicativo têm finalidades diferentes. A compatibilidade com as chaves existentes do Hub exige teste separado por provedor.
