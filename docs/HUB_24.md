# Hub Central 23.0 a 24.0

A tag `retorno-pre-hub-central-23.0` aponta para `81bfb41`. O retorno do código não reverte documentos, eventos de assinaturas ou cobranças. Preserve os dados gravados após o lançamento.

## Como navegar

| Objetivo | Caminho | Origem e limites |
| --- | --- | --- |
| Personalizar | Configurações → Perfil, Aparência, Experiência, Segurança ou Sistema | O perfil exige salvar. Os ajustes visuais permitem comparação e retorno à referência. |
| Medir resultados | Central de negócios → Resultados ou Explorar → Finanças → Resultados da empresa | Exige VIEW_REPORTS. Valores recebidos exigem acesso ao financeiro. Projeções e histórico incompleto aparecem separados. |
| Revisar um produto | Catálogo de Produtos → produto | Marketing, venda, entrega e histórico reutilizam os vínculos do cadastro. Confirme a cobertura dos pedidos no período antes de fechar o mês. |
| Comparar peças | HubAds → Galeria ou Lista | Etiquetas formam coleções. Só uma origem inequívoca atribui um lead. Uma versão começa sem herdar o desempenho anterior. |
| Planejar entregas | Agenda e Hub Projects | Publicações, tarefas pessoais e agentes são fontes opcionais. Projetos reúne sites, etapas, templates e histórico. |
| Manter documentação | Hub Knowledge → Documentos, Prompts, Revisões ou Memória dos agentes | A biblioteca pessoal continua no Hub Space. Revisões começam nas novas edições e guardam até cinco versões conforme tamanho. |
| Configurar a operação | Projetos → Processos, Produtos → Checkout, Central → Canais e rotinas, Financeiro → Planejamento, Configurações → Etiquetas | Os atalhos levam ao editor compartilhado em `/admin` com MANAGE_SETTINGS. |
| Acompanhar avisos | Notificações → Alertas do Hub, Comunicação financeira, Hub Shield ou Aprovações | Os atalhos respeitam a conta. A caixa de alertas usa a amostra do Hub de até 50 registros. |
| Conferir sites | Hub Shield → Disponibilidade | O agendador registra transições e até 20 mudanças por site. Um resultado acima de 30 minutos aparece como antigo. |
| Ajustar os painéis | Financeiro empresarial e Finanças Pessoais | Marcas e visibilidade do painel empresarial ficam por conta, organização e navegador. O modo privacidade também vale nas projeções. |
| Planejar o acervo | Hub Media → Infraestrutura | Os custos são estimativas. A capacidade usa GB e TB decimais. A VPS pode ser de qualquer provedor. O Storage Box é da Hetzner. |
| Observar o trabalho | Hub Office → Agentes → agente | No celular, arraste a câmera ou use Visão geral. O enquadramento preserva os caminhos dos personagens. O lazer é local. |

## Dados e operação

- Indicações foi retirado. Nenhum módulo sucessor foi criado. Não há rotina de migração ou exclusão de saldos. A cobrança passa a considerar o desconto mensal gravado em `currentDiscount`, respeitando o limite anterior de 50%. Confira contratos antigos sem esse campo antes de recalcular uma assinatura. A publicação do código não envia alterações em lote ao Asaas. A origem de tráfego e as comissões de afiliados continuam independentes.
- O CRM grava eventos de assinatura nas próximas criações e alterações. Sem uma base de abertura confiável, não há reconstrução de cancelamentos antigos.
- O monitor usa a assinatura autenticada de clientes da organização. O antigo endpoint de listagem e gravação global foi retirado. O agendador usa a mesma validação de destinos públicos das prévias de link. O vencimento do domínio exige uma fonte externa que informe `monitoring.domainExpiresAt` em milissegundos. O certificado HTTPS é lido na sondagem.
- Aplique as regras versionadas de Firestore pelo fluxo de infraestrutura. O bloqueio de novas escritas em `referrals` depende dessa publicação. O painel não faz novas gravações ali.

## Ativação posterior

1. Em Integrações e agentes, use Hub Secrets e o pareamento descrito em [VPS](VPS_PREPARACAO.md). Valide a identidade da organização e o sinal de saúde. Configure Hermes, OpenCode e AI Memory do Akita somente quando os serviços estiverem disponíveis.
2. Antes de oferecer documentos ao DaVinci, implemente no serviço a autorização de leitura por organização e agente. Aceite somente artigos explicitamente autorizados e sem restrições de público. Os filtros de equipe atuais organizam a interface e não isolam documentos no banco. Não use a Wiki para senhas ou chaves.
3. Conecte o feed conforme [Hub Office](HUB_OFFICE.md). Valide tarefa, revisão e entrega com um agente de teste. Uma interrupção do sinal não comprova conclusão. Confirme que o agente volta à rotina após a baixa real.
4. Siga [Hub Media](MEDIA_VPS.md) para configurar a ponte HTTPS e o pareamento. Confirme volume, sessões e serviços com dados reais. Os sites de consumo permanecem separados. A previsão local não provisiona servidores.
5. Habilite os provedores externos individualmente. Valide as permissões de cada canal, a associação por produto e o histórico antes de automatizar publicações. As etapas locais de desenvolvimento não comprovam um deploy remoto.

### Sondagem de disponibilidade na VPS

O cron padrão da Vercel não agenda o monitor de sites. Configure um agendador autenticado para chamar `/api/cron_handler?action=scheduler&scope=sites` a cada 15 minutos, sem chamadas simultâneas. Envie o valor de `CRON_SECRET` apenas no cabeçalho Bearer do servidor. Não o adicione à URL ou ao navegador. A opção `scope=sites` evita disparar o processamento de mensagens e lembretes. Se já houver agendamento completo de `scheduler`, mantenha apenas um dos dois. Confira a leitura no painel e o campo de erros da resposta. Enquanto não houver agendamento, o monitor exibe a última leitura disponível ou aguarda verificação.
