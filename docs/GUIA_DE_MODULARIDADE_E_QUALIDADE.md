# Guia de modularidade e qualidade do Hub Central

Este documento define como novas funcionalidades devem entrar no Hub Central e como as áreas existentes devem ser evoluídas sem aumentar o acoplamento. Ele complementa `ARCHITECTURE.md`: a arquitetura descrita ali é a direção desejada; o repositório ainda está em migração e contém pontes e módulos legados. Para escolher onde uma função deve executar (Hub/backend atual, VPS, Cloudflare ou n8n) e planejar futuras migrações, siga também o [Plano Estratégico de Infraestrutura e Migração](./PLANO_MIGRACAO_VPS_CLOUDFLARE_N8N.md).

## 1. Princípios obrigatórios

1. **Cada domínio é dono de suas regras e dados.** CRM, financeiro, chat, Office e demais áreas não devem alterar diretamente o estado interno de outro domínio.
2. **A interface apresenta e coleta dados; serviços executam casos de uso.** Regras de negócio não ficam escondidas em componentes de milhares de linhas.
3. **Contratos explícitos nas fronteiras.** Entradas externas e persistidas são validadas; valores desconhecidos não viram `any`.
4. **Servidor é autoridade para operações privilegiadas.** Identidade, organização, permissões, pagamentos, comissões e estados de assinatura são confirmados no backend.
5. **Acesso sempre começa fechado.** Regras do Firestore e rotas da API concedem somente as operações e campos necessários.
6. **Uma fonte de verdade por dado.** A interface pode manter cache e projeções, mas não deve duplicar o registro financeiro ou a autoridade de permissões.
7. **Mudanças pequenas, reversíveis e observáveis.** Migre um fluxo de cada vez, mantenha compatibilidade deliberada e registre mudanças de contrato.

## 2. Limites entre módulos

Estrutura recomendada para uma área nova ou uma refatoração vertical:

```text
src/domains/<dominio>/
  components/       # peças de interface reutilizadas dentro do domínio
  views/            # páginas e composição da interface
  hooks/            # estado de tela e coordenação de casos de uso
  services/         # casos de uso e coordenação do domínio
  repositories/     # acesso a Firestore/API, quando houver complexidade suficiente
  entities/         # tipos e invariantes próprios do domínio
  schemas/          # validação de entradas e contratos do domínio
  index.ts          # API pública mínima do domínio
```

Use somente a API pública de outro domínio, por exemplo `@finance` ou `@crm`. Não importe arquivos internos como `@crm/components/...` de outro domínio. Se uma capacidade precisa ser compartilhada, exponha uma função ou contrato estável ou mova somente o conceito realmente genérico para `src/shared`.

`src/core` contém capacidades transversais (autenticação, permissões, navegação, eventos e administração). `src/shared` contém componentes e utilitários sem regra de negócio específica. Não use `shared` como depósito de lógica que ainda não tem dono.

### Dependências permitidas

- `app` pode compor domínios e encaminhar rotas.
- Um domínio pode depender de `core` e `shared`.
- Um domínio não deve depender dos detalhes internos de outro domínio.
- O acesso a APIs externas fica em adaptadores de serviço no backend ou em serviços do domínio; componentes não chamam provedores diretamente.
- Dependências circulares entre domínios são proibidas. Extraia o contrato comum ou inverta a dependência com um evento/callback tipado.

## 3. Fluxo padrão de dados

### Frontend

```text
View/Component → Hook de tela → Caso de uso do domínio → Serviço/API/Firestore
```

- Uma view não concentra consulta, validação, política de acesso, transformação financeira e interação visual.
- Use React Query para consultas remotas com cache e invalidação explícita; use Zustand para estado compartilhado de interface que precisa persistir entre telas.
- Se o dado é de servidor, não mantenha duas cópias independentes no Zustand e no React Query.
- Use `authFetch` para endpoints autenticados e uma função de cliente HTTP público para endpoints públicos. Não espalhe `fetch` cru nos componentes.
- Retorne estados claros: carregando, sucesso vazio, erro recuperável e acesso negado.

### Backend

```text
Handler fino → validação Zod → autenticação/autorização → caso de uso → adaptador externo/repositório
```

- O handler valida método e formato, chama um caso de uso e converte erros conhecidos em respostas HTTP.
- O caso de uso não depende de React nem de detalhes de apresentação.
- O Admin SDK só é usado depois de validar identidade, organização e autorização no backend.
- Credenciais nunca vão para o bundle do browser, logs ou repositório.
- Operações financeiras e de pagamento devem ser idempotentes e registradas com origem, ID externo e estado confirmado pelo provedor.

## 4. Dados, tenant e segurança

- Toda leitura ou mutação de dados empresariais valida `orgId` no servidor ou nas regras. Não confie em `orgId`, `role`, `permissions`, `clientId`, valor, estado ou IDs enviados pelo browser.
- Campos de identidade, organização, cargo, permissões, saldo, pagamento, aprovação, comissão e auditoria são controlados por backend ou por uma regra administrativa explícita.
- Para páginas públicas de checkout, valide tokens fortes e devolva somente os campos necessários. Nunca libere o documento inteiro de cliente.
- Tokens públicos devem ser aleatórios, revogáveis, comparados no servidor, limitados ao escopo do recurso e nunca tratados como autorização para alterar campos arbitrários.
- Nas regras do Firestore, cada operação declara `get`, `list`, `create`, `update` e `delete` separadamente quando a política for diferente. Cada `update` limita campos alteráveis e valida o estado anterior e posterior.
- Lembrete: várias cláusulas `allow` correspondentes são combinadas com **OR**. Uma regra permissiva não é reduzida por outra regra mais restrita.
- Webhooks são entradas não confiáveis: valide autenticação/assinatura quando disponível, confirme estado via API do provedor quando necessário, deduplique eventos e aplique transições de estado válidas.
- Não grave dados sensíveis em logs; não devolva stack traces ou mensagens internas ao cliente.

## 5. Tipagem e contratos

- TypeScript deve operar em modo estrito. Evite introduzir `any`, `as any`, `@ts-ignore` ou conversões sem validação.
- Dados vindos do Firestore, URL, formulário, webhook e API são `unknown` até serem validados com Zod ou um parser equivalente.
- Compartilhe contratos em `shared` somente quando frontend e backend realmente precisarem do mesmo formato. Tipos específicos continuam no domínio dono.
- Não use tipos do Firestore como modelo de domínio sem conversão. Converta timestamps, campos opcionais e registros antigos na fronteira.
- Mudanças em contratos persistidos devem ser compatíveis com registros antigos ou incluir migração e fallback documentados.

## 6. Desempenho e experiência

- Faça consultas direcionadas e paginadas; evite carregar coleções inteiras para filtrar no browser.
- Use `onSnapshot` somente para telas que precisam de atualização em tempo real e sempre cancele listeners no cleanup.
- Evite iniciar várias consultas de domínios diferentes por meio de um hook global usado por toda tela.
- Mantenha seletores Zustand pequenos, memoize transformações caras e divida páginas extensas em componentes com responsabilidade clara.
- Imagens passam por armazenamento autorizado, validação de tipo e tamanho, nomes não previsíveis quando necessário e compressão adequada.
- Toda interação deve funcionar por teclado, respeitar `prefers-reduced-motion` e ter rótulos acessíveis.

## 7. Como tratar simulação e dados reais

- Dados financeiros e de vendas são reais quando a fonte conectada é real; não os substitua por valores de demonstração.
- Simulações devem estar explicitamente identificadas e isoladas do modelo real, com origem e estado visíveis.
- A futura integração de agentes deve consumir um contrato de eventos/tarefas. O Office não será a fonte de verdade do trabalho do agente; ele apenas apresenta o estado publicado pelo serviço de execução.
- Integrações futuras (VPS, modelos, mensageria) entram por adaptadores, sem acoplar o domínio a um fornecedor específico.
- A Central de Integrações e Agentes segue contrato versionado em `src/shared/operations/contracts.ts`; serviços persistentes ficam atrás do gateway VPS e não recebem acesso direto ao Firestore do navegador. Consulte [segurança, ferramentas e ativação](./CENTRAL_INTEGRACOES_AGENTES.md) antes de alterar esse fluxo.

## 8. Padrão de testes e verificações

Toda implementação nova deve acrescentar verificações proporcionais ao risco:

- Regra de negócio pura: testes unitários do caso de uso.
- Firestore/API: testes de contrato, autorização, campos permitidos, falhas e duplicidade.
- Fluxos financeiros: cenários de idempotência, estorno, webhook repetido e conciliação.
- Regra do Firestore: Firebase Emulator com usuários de organizações e papéis distintos; testar leitura e escrita permitidas e negadas.
- Interface: testar estados de carregamento, erro, vazio e ação principal quando houver lógica relevante.

Não considere uma verificação manual no browser substituta de um teste de segurança. Não publique regras permissivas temporárias em produção.

## 9. Checklist antes de concluir uma implementação

- [ ] A funcionalidade está no domínio que é dono da regra e dos dados?
- [ ] A nova dependência usa a API pública do módulo, sem import interno cruzado?
- [ ] A view ficou focada em apresentação e coordenação?
- [ ] Entradas externas e dados persistidos são validados e tipados?
- [ ] A autorização é verificada no servidor/regras, não apenas escondida na interface?
- [ ] As regras limitam operações e campos para dados internos e páginas públicas?
- [ ] Há tratamento de duplicidade, falha parcial e retry onde existe integração?
- [ ] Dados financeiros reais não se misturam com dados simulados?
- [ ] Há teste/checagem compatível com o risco e instrução de migração quando necessário?
- [ ] O README do módulo e `.agents/MEMORIES.md` foram atualizados se houve mudança arquitetural?

## 10. Migração do código existente

O código existente não precisa ser reescrito de uma vez. Ao tocar uma área:

1. identifique o caso de uso e os dados que pertencem a ele;
2. extraia a regra para um serviço pequeno com contrato tipado;
3. faça a view consumir o serviço sem alterar o comportamento visual;
4. mova a persistência para uma fronteira de repositório/API quando isso reduzir acoplamento ou fechar uma falha de segurança;
5. substitua imports cruzados por uma API pública do domínio;
6. remova a ponte antiga quando nenhum consumidor depender dela;
7. documente o que ainda é legado e o próximo passo de migração.

Não crie abstrações genéricas sem dois casos de uso reais. O objetivo é reduzir dependências e tornar a regra verificável, não multiplicar arquivos por padrão.

## 11. Estado atual e ordem de evolução

O estado e a nota desta revisão estão em [`AVALIACAO_GERAL_DA_QUALIDADE.md`](./AVALIACAO_GERAL_DA_QUALIDADE.md). O projeto usa `strict: true` global; `npm run typecheck` cobre o projeto, e `npm run lint` executa a checagem de fronteiras entre domínios além do ESLint e das regras React Hooks. CRM, autenticação, suporte, pessoas e Nexus expõem entradas públicas. O editor de Quiz/Página de Vendas foi dividido entre view, canvas, catálogo de seções e pré-visualizações.

A revisão desta rodada fechou os três itens operacionais anotados anteriormente, com a origem da evidência registrada:

1. **Aceite no ambiente publicado — confirmado pelo proprietário.** O proprietário informou que já testou e aprovou os fluxos. Este agente não repetiu o aceite visual porque o domínio de produção está protegido pelo SSO da Vercel.
2. **Modularidade — endereçada nas fronteiras de maior acoplamento.** Os imports cruzados profundos atuais foram substituídos por entradas públicas; `npm run lint` agora executa um verificador arquitetural para evitar regressões. `PageQuizEditorView` passou de 1.473 para 661 linhas, com canvas, catálogo, simulador e visualização em componentes separados. Outras telas legadas extensas seguem como refatoração incremental quando forem trabalhadas, sem serem bloqueio para a operação atual.
3. **Desempenho — instrumentado e com orçamento.** A entrada está em 450.518 bytes gzip, com limite de 465.000 bytes no build. O Sentry é carregado após a renderização inicial e o Vercel Speed Insights coleta Web Vitals; métricas reais ainda dependem de tráfego depois do deploy. Consulte [`DESEMPENHO_E_WEB_VITALS.md`](./DESEMPENHO_E_WEB_VITALS.md).

As próximas mudanças devem manter essas fronteiras, preservar os gates do CI e extrair partes de telas grandes quando uma alteração funcional já exigir tocar nelas. Não reescreva telas estáveis só para reduzir linhas.

### Snapshot de segurança e modularidade — 30/11/2026

Os itens abaixo registram a revisão das regras e refatorações feita nessa data; não são uma afirmação de que cada suíte foi repetida nos commits atuais. Para a avaliação vigente, datas e verificações recentes, consulte [`AVALIACAO_GERAL_DA_QUALIDADE.md`](./AVALIACAO_GERAL_DA_QUALIDADE.md).

- As regras de permissão agora comparam a organização do perfil à organização solicitada, e o perfil de cliente não lê perfis internos da organização.
- O cadastro próprio não pode promover o perfil, trocar sua organização ou editar permissões e campos sensíveis do perfil; convites deixam de ser graváveis pelo cliente diretamente.
- A leitura pública ampla de clientes e chamados foi removida. Briefing e assinatura de contrato passam por endpoints com Zod e token do próprio cadastro; chamado público recebe checagem do token e da titularidade do chamado.
- O cliente autenticado só pode atualizar o conjunto `plans` do próprio cadastro no fluxo atual do checkout; novos campos do cliente devem entrar por API validada e não por uma ampliação genérica das regras.
- Chamadas WebRTC continuam restritas aos participantes e validam transições de estado e campos mutáveis. A Arena, partidas, torneios, Trivia e loja de recompensas foram removidos do produto; seus documentos antigos ficam preservados, sem acesso pelas regras atuais.
- A validação que antes estava bloqueada por HTTP 403 foi concluída com o binário oficial do Firebase Emulator, conferido por tamanho e hashes. Vinte e duas verificações manuais e vinte e três operações na suíte automatizada foram executadas, cobrindo cliente, equipe, organização, suporte, proposta pública, WebRTC e coleções antigas de gamificação.
- A revisão manual encontrou e fechou um vazamento real: o curinga de subcoleções deixava qualquer membro da organização alcançar documentos de clientes. O curinga foi removido; coleções usadas têm regras explícitas e coleções antigas de equipe foram limitadas ao proprietário ou fechadas. Novas coleções precisam de regras próprias.
- O workflow de regras foi separado: PRs executam a suíte no Emulator, enquanto somente um push em `main`, após validação bem-sucedida, pode publicar regras. O workflow Vercel executa typecheck, lint, testes, build e o orçamento de funções em PR, sem publicar produção; deploy ocorre somente em `main` após validação. O limite interno é 11 funções para manter uma margem abaixo do teto Hobby de 12.
- Preferências e ofertas deixaram de ter leitura pública direta. `GET /api/public_checkout_metadata` projeta somente campos visuais e comerciais necessários, e a criação de cobrança rejeita ofertas internas mesmo em chamadas diretas.
- Propostas públicas agora passam por uma projeção com campos permitidos; documentos completos não podem mais ser lidos anonimamente. O endpoint não expõe organização, lead interno, criador ou metadados de aceite.
- A rota de consulta de patrimônio via QR agora exige autenticação e permissão de equipe. As etiquetas existentes continuam válidas, mas não mostram número de série ou pessoa responsável a visitantes anônimos.
- A revisão desta rodada fechou essas exposições, mas ainda exige auditar os acessos internos amplos e as rotas de pagamento, convites e integrações.
- O build de produção aponta chunks acima de 1 MB no app principal (1,004 kB; 309 kB gzip) e no editor Canvas (1,590 kB; 474 kB gzip). Também sinaliza imports estáticos/dinâmicos mistos para Firebase. São prioridades de medição e divisão de carregamento, sem invalidar o lazy loading já existente das rotas.
- Naquele snapshot, os comandos `typecheck:strict:public`, `lint:public-apis`, `lint`, `build`, 127 testes unitários e 9 testes no Emulator passaram. A configuração atual usa `strict: true`; o `npm run lint` atual executa a checagem de fronteiras entre domínios e ESLint, não substitui `npm run typecheck`.

Essa lista é o ponto de partida para priorizar trabalho; não substitui métricas de incidentes, tempo de carregamento, erros de produção e regressões observadas por versão.

## Separação das telas de uso diário — 30/11/2026

A tela compõe componentes e mantém seleção/navegação. Persistência com estados de carregamento e histórico pertence a hooks do próprio domínio. Formulários recebem dados, refs de edição e callbacks tipados; não duplicam a persistência da tela.

| Fluxo | Responsabilidade extraída |
|---|---|
| Funis | `useFunnelDocument`: carregamento, autosave, versões, restauração e saída. `FunnelSelectionToolbar` e `FunnelExitDialog`: interface de seleção e confirmação. |
| Produção | `useProductionCatalog`: assinaturas do catálogo. `ProductionTemplateEditor`: formulário, cores, HTML e variáveis, mantendo os callbacks de gravação na composição. |
| Workspace | `WorkspaceBookDetails`: detalhes, progresso e ações do livro; seleção continua no Workspace. |
| Chat | `ChatQuickTasksPanel`: painel de tarefas rápidas; conversa ativa e estado continuam no ChatWindow. |

Na regressão autenticada do workspace, preservar: criação/persistência de template, gravação de funil com versão manual, recarga de documento e abertura do painel de tarefas. Evitar novas funcionalidades durante essa refatoração. Telas legadas de perfil e pessoas ainda exigem uma migração própria; esta etapa prioriza os fluxos ativos da operação individual.

## Consolidação das responsabilidades — 30/11/2026

- Chat: `useMessageVoice` cuida do microfone, transcrição e waveform; `useMessageAttachments` cuida de uploads e arraste de arquivos. Os contratos do compositor ficam em `messageInputTypes`. `MessageQuickTemplateMenu` contém o menu de respostas. `message-content` contém o áudio, classificação de anexos, renderização de mensagens tipadas e anexos.
- Workspace: `WorkspaceReader` contém a leitura de PDF/físico/Kindle e o Companion; `WorkspaceBookForm` contém a catalogação e escolha de capas/categorias. Seleção e navegação permanecem na composição.
- Funis: `useFunnelGestures` mantém pan, zoom, seleção, conexões e arraste/redimensionamento. Persistência permanece separada em `useFunnelDocument`.
- Produção: `generateProductionPrompt` é uma transformação pura, testável sem React/Firebase. `productionRepository` é o ponto de gravação de templates e prompts. `ProductionPromptGenerator` contém o painel de geração.
- Legado: os hooks de expediente de Perfil e Pessoas ficam explicitamente identificados como legados; os formatadores históricos compartilhados ficam em `shared/legacy`. A refatoração não altera os bloqueios dessas rotas no modo solo.

## Revisão das telas extensas e funções herdadas — 04/12/2026

- Ofertas: `OfferModal` passou de 903 para cerca de 422 linhas. Navegação/formulário e seções de configuração ficam em `OfferFormTabs` e `OfferTabSections`.
- Catálogo de produção: cartões e prompts foram isolados em `ProductionTemplateGrid` e `ProductionPromptGrid`; a view passou de 975 para cerca de 806 linhas. Ainda requer redução adicional em uma próxima rodada.
- Chat: identidade/presença/busca ficam em `ChatIdentityHeader` e a linha do tempo, divisores de data/leitura e composição de `MessageBubble` ficam em `ChatMessageTimeline`; `ChatWindow` passou de 939 para cerca de 767 linhas.
- Checkout público: resumo de oferta, benefícios, depoimento, bumps e selos ficam em `CheckoutOfferSummary`; `PublicCheckoutPage` passou de 882 para cerca de 731 linhas.
- Nexus: removidas as Trilhas de Aprendizagem de onboarding e os Clubes de Leitura Coletivos baseados em departamentos/participantes. Também foram removidas suas assinaturas, gravações e sincronizações com o progresso da Biblioteca. Biblioteca pessoal, recomendações, comunidade, progresso e metas permanecem.
- Administração: o antigo painel de consumo mostrava valores de uso padrão codificados como se fossem métricas reais, sem uma fonte operacional para coletá-los. Esse painel foi retirado. As rotinas reais de reconciliação e sincronização foram preservadas na aba Rotinas; os atalhos passaram a dizer Administração.

As telas restantes acima de 600 linhas continuam como backlog técnico; cada extração deve preservar o fluxo e passar por typecheck, lint e regressão adequada. Contagem de linhas serve como sinal para revisão, não como meta isolada.

## Conclusão da divisão das telas extensas — 04/12/2026

Na rodada posterior, a revisão da árvore `src/**/*.tsx` não encontrou mais telas acima de 600 linhas. As partes que ultrapassavam o limite foram movidas para componentes e hooks do mesmo domínio, preservando os fluxos existentes:

| Tela | Divisão feita |
|---|---|
| Editor de funis | Separados seleção e ações em lote (`useFunnelSelectionController`), tela cheia (`useFunnelFullscreen`), camada de molduras, controles do canvas, histórico de versões e estado de carregamento. A página passou de 983 para 579 linhas; gestos e persistência continuam em hooks próprios. |
| Cadastro de clientes | O formulário detalhado agora vive em `ClientDetailsTab`; o modal principal compõe essa ficha e as abas já existentes. |
| Chat | A conversa separa o cabeçalho de ações, estado de tela, estado vazio e compositor de mensagem. |
| Carteira pessoal | Regras automáticas, atividade, primitivas visuais e painéis da ferramenta financeira ficam em arquivos próprios. |
| Globo de vendas | O resumo diário das vendas confirmadas foi isolado do componente Three.js. |
| Biblioteca e Nexus | O fundo animado da biblioteca e os dados/ações de estatísticas foram separados da tela. |
| Dock e rádio | O estado/efeitos da dock e o menu de perfil foram separados da composição visual; o estado das rádios também ficou em hook próprio. |
| Checkout e CRM | Checkout, Quiz/Página de Vendas, editor VSL e lista de funis mantêm estado e responsabilidades de interface em hooks/componentes próprios. |

Verificações desta rodada: `npm run typecheck`, `npm run lint`, `npm test` (240 testes) e `npm run build` passaram. O orçamento permanece em 10/11 funções da Vercel. O limite de 600 linhas é um alerta de revisão, não uma regra universal: futuras telas menores ainda devem ser divididas quando acumularem responsabilidades independentes.

### Verificação de publicação anterior

O commit `dba2ec4dcfba6ef6c8c749a757745cd391726726` teve CI, deploy de produção e publicação das regras concluídos com sucesso no run [46452100313](https://github.com/josef10000/hubcrm/actions/runs/46452100313). A verificação é por commit, não uma garantia para alterações posteriores.
