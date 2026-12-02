# Plano estratégico de infraestrutura: Hub, VPS, Cloudflare e n8n

Este documento orienta novas funcionalidades e uma futura migração para VPS. Ele descreve uma direção gradual: **a VPS complementa o Hub; não é destino automático para todos os componentes**. Nenhum serviço é migrado por este plano sozinho. Cada mudança futura deve confirmar custos, requisitos, acessos e estratégia de retorno antes de entrar em produção.

## Objetivo da operação

O Hub Central continua sendo a interface de gestão e a fonte de verdade dos dados operacionais. A VPS será o ambiente persistente para processos que precisem ficar ativos, orquestração de agentes e automações. Cloudflare fornece serviços de borda e distribuição. O n8n pode orquestrar fluxos entre esses componentes e serviços externos. Modelos de IA podem continuar sendo consumidos por APIs externas; hospedar um agente na VPS não significa hospedar o modelo nela.

O desenho deve atender à operação individual de produtos digitais próprios e afiliados, conteúdo orgânico, canais de aquisição, vendas e acompanhamento financeiro real. Não pressupõe operação de RH, atendimento comercial de uma equipe ou portal de clientes.

## Arquitetura de referência

```mermaid
flowchart LR
  Browser[Proprietário / navegador]
  Edge[Cloudflare\nDNS, proteção, CDN e R2]
  App[Hub Central\nFrontend e APIs atuais]
  Data[(Firebase Auth e Firestore\nfonte de verdade atual)]
  VPS[VPS\nworkers, agentes, OpenCode e n8n]
  AI[Provedores de modelos via API]
  Platforms[Serviços externos\nredes, checkout, métricas]

  Browser --> Edge --> App
  App <--> Data
  App <-->|API autenticada / eventos validados| VPS
  VPS <--> AI
  VPS <--> Platforms
  VPS -->|resultados validados| App
  Edge -->|mídia estática| Browser
```

O diagrama é uma direção de projeto, não um retrato de integrações já concluídas. O contrato do Hub Office documenta especificamente que a VPS futura deverá autenticar-se no servidor e escrever snapshots/eventos com credenciais de servidor, sem expor chaves no navegador ([Hub Office](./HUB_OFFICE.md)).

## Responsabilidade de cada parte

| Componente | Uso recomendado | Decisão inicial |
|---|---|---|
| **Hub Central** | Interface, regras do produto, permissões e leitura dos dados operacionais. | Continua como centro da operação. Não duplicar regras de negócio no n8n ou no agente. |
| **Firebase Auth / Firestore** | Login e dados persistentes já usados pelo Hub. | Permanecem como fonte de verdade durante a primeira migração. Avaliar troca só com motivo mensurável e plano de dados específico. |
| **Vercel / backend atual** | Frontend e APIs serverless existentes. | Mantém o app e as rotas curtas enquanto forem úteis. Não é requisito manter integrações futuras em uma função única nem deixar na Vercel processos longos. |
| **VPS** | Processos contínuos, workers, filas, runtime de agentes, ferramentas de execução, webhooks persistentes, mídia/transcrição e OpenCode; n8n pode rodar aqui se houver backup e isolamento. | Pode hospedar serviços HTTP separados e assumir APIs do Hub gradualmente. Cada rota migrada precisa de autenticação equivalente, contrato compatível, teste e plano de retorno. |
| **Cloudflare** | DNS, proxy/WAF, CDN e R2 para mídia; Workers para tarefas curtas de borda quando forem adequados. | Complementa hospedagem e VPS. Não é banco de dados operacional nem substituto automático para backend, autenticação ou worker de longa duração. |
| **n8n** | Orquestração de workflows: gatilhos, chamadas a APIs, notificações, transformações simples e encaminhamento de eventos. | Fluxos versionados/exportáveis, credenciais protegidas e operações críticas idempotentes. Não deve ser a única implementação de regra financeira ou regra central do domínio. |
| **Provedores de IA** | Inferência dos modelos escolhidos por API. | Chaves e limites ficam no servidor; custo, quota e provedor ficam configuráveis. Só hospedar modelo localmente se houver requisito e hardware que justifiquem. |

### Papel do n8n

Neste plano, “E8N” é entendido como **n8n**. O n8n serve para conectar serviços e coordenar etapas; ele não substitui o Hub nem o runtime de código dos agentes. A VPS pode hospedar o n8n junto dos workers, mas é preciso isolá-lo, usar HTTPS, autenticação forte, backups de banco e chaves de criptografia, e restringir quem pode editar/executar workflows. Workflows de pagamento, finanças ou acesso a dados devem chamar APIs autenticadas do Hub, com validação e deduplicação no backend.

## Regras para decidir onde uma nova função deve morar

Antes de implementar uma funcionalidade, registrar uma decisão curta respondendo:

1. **Quem é a fonte de verdade?** Dados do produto ficam no Hub/Firestore até existir decisão justificada de migração. A VPS pode hospedar processamento e APIs, sem manter cópias editáveis concorrentes.
2. **Precisa ficar executando continuamente?** Se sim (agente, listener, worker, fila, sessão persistente), avaliar VPS. Se a ação termina em uma requisição curta, avaliar API serverless atual ou Worker Cloudflare conforme contexto.
3. **É orquestração ou regra do produto?** Sequenciar APIs pode ser n8n; validação, autorização, cálculo financeiro e transições críticas pertencem ao backend do Hub, em código testável.
4. **É trabalho de borda ou trabalho pesado/long-running?** Cache, roteamento e resposta curta podem usar Cloudflare. Processamento longo, browser automation ou processo que precisa de estado persistente deve ser avaliado para VPS.
5. **Quais são as permissões e os segredos?** Segredos nunca em `VITE_*`, código do navegador, documento de workflow exportado ou repositório. Usar armazenamento de segredos do servidor, escopo mínimo e rotação.
6. **Como evita duplicação e perda?** Toda integração com retries/webhooks deve prever idempotência, logs, fila de falhas/reprocessamento e limites de taxa.
7. **Como opera e volta atrás?** Definir monitoramento, responsável, backup, rollback e critério de sucesso antes de ativar.

Registrar a resposta junto à documentação do domínio ou em uma decisão arquitetural. Usar adaptadores para provedores externos, para trocar API ou infraestrutura sem acoplar o domínio ao fornecedor.

## Caminho de migração quando a VPS existir

### Fase 0 — Inventário e linha de base

- Listar serviços, endpoints, webhooks, integrações, dados, variáveis, domínios e dependências atuais.
- Marcar cada item como **manter**, **executar na VPS**, **usar Cloudflare**, **avaliar depois** ou **descontinuar**.
- Registrar volumes, limites, custos atuais, latência e falhas conhecidas.
- Mapear quais coleções e operações são críticas (checkout, pagamentos e finanças) e quais são demonstrativas (atividade simulada do Office).

### Fase 1 — Preparar a VPS e transferir primeiro o trabalho contínuo

- Escolher sistema operacional suportado e manter patches de segurança.
- Provisionar acesso SSH por chave, firewall com portas mínimas, usuário sem privilégio administrativo e acesso administrativo controlado.
- Usar Docker/Compose ou outro runtime versionado; fixar versões de imagens e configurar reinício, limites de recursos e health checks.
- Preparar TLS, subdomínios, logs, alertas, backups externos e teste de restauração.
- Separar ambientes de teste e produção e cadastrar segredos no cofre/ambiente do servidor.
- Priorizar workers, filas, agentes, ferramentas, webhooks e transcrição, que precisam de processo persistente e não devem depender da duração de uma execução serverless.
- Manter temporariamente no Hub as rotas de autenticação/configuração e gravações de domínio; decompor essas APIs quando volume, custo ou limites justificarem, sem uma restrição artificial de “um endpoint”.

### Fase 2 — Piloto reversível

- Implantar um serviço não crítico e isolado (por exemplo, um worker de leitura ou um conector de métricas sem escrita financeira).
- Observar disponibilidade, consumo de CPU/RAM, logs, latência e custo durante um período definido.
- Validar autenticação serviço-a-serviço, rotação de credenciais, rate limits e desligamento/rollback.
- Não transferir banco, checkout ou pagamentos neste piloto.

### Fase 3 — Agentes, OpenCode e n8n

- Adicionar o runtime de agentes e ferramentas apenas depois de definir identidade dos serviços, escopo de permissões, aprovação para ações externas e limites de custo.
- Começar com leitura e geração de rascunhos. Ampliar para escrita somente através de APIs autorizadas e auditáveis do Hub.
- Usar o n8n para eventos e fluxos bem delimitados; manter configurações exportáveis e revisão de mudanças antes de ativar em produção.
- Integrar Telegram, voz, APIs de canais e modelos em etapas separadas, com limites, timeouts, retries e logs sem dados sensíveis.

### Fase 4 — Migração seletiva de APIs/rotinas

- Migrar uma rotina por vez, com contrato de API estável e consumidor compatível.
- Fazer deploy em paralelo ou modo sombra quando possível; comparar resultados sem duplicar efeitos externos.
- Validar autorização, dados de entrada, idempotência, métricas, alertas e comportamento sob falha.
- Mover rotinas longas e persistentes para VPS; depois avaliar rotas curtas da Vercel uma a uma quando houver ganho de custo, limite ou confiabilidade.

### Fase 5 — Revisão de arquitetura e custos

- Após uso real, comparar o custo e a confiabilidade entre Vercel, VPS, Cloudflare e serviços gerenciados.
- Avaliar mover componentes centrais somente quando existir motivo concreto (limite técnico, custo, requisito de execução ou controle) e plano de migração/retorno testável.
- Não migrar Firebase Auth/Firestore por conveniência ou para “ter tudo na VPS”. Uma mudança de banco exige migração própria, consistência, regras de acesso, exportação, validação de dados e janela de retorno.

## Segurança, confiabilidade e dados

- O navegador nunca recebe chaves de IA, tokens de agentes, credenciais Admin do Firebase ou segredos de integração.
- Cada serviço terá identidade própria, privilégios mínimos, autenticação mútua/assinatura de chamadas quando aplicável, e rotação documentada.
- Separar logs operacionais de dados pessoais e financeiros; evitar registrar tokens, prompts sensíveis, dados completos de compradores ou payloads de pagamento.
- Webhooks devem verificar assinatura/autenticidade, impor limites de tamanho, validar schema e ser idempotentes.
- Manter backups versionados fora da VPS; testar restauração antes de depender deles. Backup sem teste de restauração não conta como plano de recuperação.
- Definir alertas para indisponibilidade, disco cheio, falhas repetidas, atraso de fila, quota de API e expiração de certificados.
- Para atividades dos agentes, manter trilha de auditoria com agente, ação, horário, resultado e referência da tarefa; exigir confirmação humana para ações financeiras, destrutivas ou publicação externa até que haja política explícita.

## Checklist obrigatório para cada nova implementação

- [ ] Domínio e fonte de verdade identificados.
- [ ] Destino escolhido: Hub/backend atual, VPS, Cloudflare, n8n ou serviço externo — com justificativa.
- [ ] Contrato entre componentes definido e validado no servidor.
- [ ] Permissões, segredos, privacidade e limites de custo definidos.
- [ ] Retry, timeout, idempotência e tratamento de falhas avaliados.
- [ ] Logs, métricas, alertas e backup/recuperação definidos quando necessários.
- [ ] Plano de deploy, validação e rollback documentado.
- [ ] Dependências e documentação atualizadas; nenhuma migração de dados implícita.

## O que não fazer

- Não mover todo o Hub para a VPS como um único projeto de migração.
- Não duplicar a mesma regra crítica entre frontend, workflow n8n, Worker e backend.
- Não usar n8n como banco de negócio, fonte de verdade ou lugar único para lógica financeira.
- Não expor porta administrativa de n8n, Docker, banco ou painel de agente à internet sem proteção forte.
- Não mudar DNS, checkout, banco ou autenticação sem teste de retorno e validação de continuidade.
- Não tratar uma métrica simulada ou estimada como evento real de agente, venda ou plataforma.

## Critério de conclusão de uma migração

Uma etapa só está concluída quando a nova execução está observável, os dados e efeitos foram reconciliados, permissões e recuperação foram verificadas, o caminho antigo pode ser desligado com segurança e o procedimento de rollback está documentado. A conclusão de uma etapa não implica migrar as seguintes.
