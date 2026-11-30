# Office e conversas diretas com agentes

O Office permite acompanhar o andar de um agente, selecionar eventos associados ao seu ID, consultar seu histórico, ocultar detalhes decorativos e abrir ações pelo botão direito no personagem. A personalidade fica na configuração compartilhada do agente.

O botão Conversar no Office abre o Hub Chat normal, selecionando diretamente a conversa do agente, sem faixas adicionais de contexto ou interface separada.

O chat usa conversas privadas persistentes por organização, usuário e agente. O documento em `organizations/{orgId}/chats/{chatId}` tem `agentId`, `agentRole` e `routingMode: agent`. Os membros continuam sendo UIDs humanos autorizados; IDs de agentes não são UIDs Firebase. A criação usa transação para preservar conversas existentes.

Na VPS, o consumidor deve ler mensagens dessas conversas, validar organização e autorização, selecionar diretamente o agente por `agentId` e registrar suas respostas no mesmo histórico. Use o ID da mensagem como chave de idempotência. Não reencaminhar toda mensagem ao DaVinci. Guardar chaves dos provedores somente no servidor. O navegador ainda não executa modelos nem entrega mensagens a uma VPS.

Movimentação, cafés e conversas ambientes são apresentação local e não alteram tarefa, status ou eventos reais. O histórico de trabalho real vem exclusivamente do runtime. O modo de acompanhar troca de andar com o agente; não aplica zoom automático no personagem.
