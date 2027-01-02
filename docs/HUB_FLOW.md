# Hub Flow antes da VPS

Em /operations?tab=missions, o proprietário pode criar um projeto, registrar decisões, reservar uma entrega e apresentar testes. A revisão pode mudar o texto. Confira o resultado antes de aprovar. Aprovar permite baixar HTML estático sem scripts. A conclusão manual lança o custo real e libera a reserva. Para corrigir, peça ajustes antes de concluir. A exportação para Codex inclui memória e links. Revise antes de compartilhar e nunca inclua segredos.

O registro de projetos, revisões, reservas e cópias usa o Firestore por meio do endpoint autenticado de operações, com revisão otimista. O mês é UTC. Reservas manuais e gastos de agentes são controles separados. Não some despesas duplicadas. Há um limite de 780 kB por painel e 70 mil caracteres por cópia. Missões, equipe e custos fixos mantêm cópia local por conta e sincronizam com a organização ao abrir a seção, salvar ou reconectar. A sincronização usa comparação de conteúdo e guarda a última assinatura sincronizada. Se os dois lados mudarem, confira antes de escolher qual manter. Não há atualização contínua. O modo de privacidade suspende a sincronização. O histórico permite recuperar o texto de uma revisão como rascunho em entregas abertas. A exportação de projeto contém os dados da versão corrente.

Em /operations?tab=models, registre o saldo conferido no provedor. A consulta ao catálogo utiliza apenas GET /api/v1/models?type=hosted. Configure ADAPTION_API_KEY no servidor e ADAPTION_ORG_ID com o identificador da organização do Hub autorizada. Sem chave o catálogo permanece indisponível. O laboratório resume execuções existentes e permite uma inferência curta após confirmação. O saldo manual não é atualizado automaticamente.

## Configurar a Adaption

1. Abra [API keys](https://adaptionlabs.ai/app/settings?tab=api_keys), escolha a organização com os créditos e crie uma chave dedicada. O valor é exibido uma vez. Nunca o envie por chat.
2. Em Modelos e custos → Adaption e desempenho dos modelos → Como conectar a Adaption, copie o identificador do Hub. Esse valor identifica o cliente autorizado no Hub e não a organização da Adaption.
3. Na Vercel, projeto hubcrm, Settings → Environment Variables, cadastre ADAPTION_ORG_ID com o identificador copiado e ADAPTION_API_KEY como Sensitive. Selecione apenas Production. Não use prefixo VITE_. Em Deployments escolha o último deploy de produção e use Redeploy.
4. Consulte o catálogo. Esse GET não gera texto. Confira no painel da Adaption a unidade e o saldo antes de registrar valores em dólares. Para testar, escolha um modelo e confirme o consumo. O teste usa POST /api/v1/chat/completions com mensagem fixa e limite de 32 tokens de saída, incluindo raciocínio. Até cinco tentativas por organização por dia UTC, sem fallback. A pausa impede novos testes. Um erro ou tempo esgotado não garante ausência de cobrança. Confira o painel do provedor.
5. A seleção automática do teste usa acertos divididos por tentativas mais um e desempata pela latência média dos acertos nos 50 registros recentes. A resposta OK verifica somente funcionamento. Não avalia capacidade de programação. Para desativar, revogue a chave na origem e remova as variáveis antes de publicar novamente.

O controle de pausa existente impede novos pedidos na esteira, aprovação e conclusão. Ainda permite cancelar. Não interrompe serviços externos independentes.

A instalação de LiteLLM, n8n, Hermes e OpenCode, execução isolada, publicação automática, roteamento e recuperação de produção dependem de integração e validação futuras. Antes de ativar, validar escopo dos tokens, limites de gastos, idempotência, testes em ambiente isolado e restauração. A tag de retorno restaura código e não reverte dados.
