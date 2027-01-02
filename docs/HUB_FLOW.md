# Hub Flow antes da VPS

Em /operations?tab=missions, o proprietário pode criar um projeto, registrar decisões, reservar uma entrega e apresentar testes. A revisão pode mudar o texto. Confira o resultado antes de aprovar. Aprovar permite baixar HTML estático sem scripts. A conclusão manual lança o custo real e libera a reserva. Para corrigir, peça ajustes antes de concluir. A exportação para Codex inclui memória e links. Revise antes de compartilhar e nunca inclua segredos.

O registro de projetos, revisões, reservas e cópias usa o Firestore por meio do endpoint autenticado de operações, com revisão otimista. O mês é UTC. Reservas manuais e gastos de agentes são controles separados. Não some despesas duplicadas. Há um limite de 780 kB por painel e 70 mil caracteres por cópia. Missões, equipe e custos locais continuam no navegador até envio explícito. Restaurar exige destino vazio.

Em /operations?tab=models, registre o saldo conferido no provedor. A consulta ao catálogo utiliza apenas GET /api/v1/models?type=hosted. Configure ADAPTION_API_KEY no servidor e ADAPTION_ORG_ID com o identificador da organização do Hub autorizada. Sem chave o catálogo permanece indisponível. O laboratório resume execuções existentes. Não faz inferência nem autoriza despesas.

O controle de pausa existente impede novos pedidos na esteira, aprovação e conclusão. Ainda permite cancelar. Não interrompe serviços externos independentes.

A instalação de LiteLLM, n8n, Hermes e OpenCode, execução isolada, publicação automática, roteamento e recuperação de produção dependem de integração e validação futuras. Antes de ativar, validar escopo dos tokens, limites de gastos, idempotência, testes em ambiente isolado e restauração. A tag de retorno restaura código e não reverte dados.
