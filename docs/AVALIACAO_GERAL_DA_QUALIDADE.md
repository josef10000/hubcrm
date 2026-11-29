# Avaliação geral da qualidade do Hub Central

**Revisão:** 29/11/2026
**Nota técnica ponderada:** **9,21/10**
**Base avaliada:** implementação modular e retirada dos fluxos legados de RH/folha; typecheck, lint e build locais passaram. CI do commit `d09dcce` passou em `main`, incluindo testes unitários, Firestore Emulator, checagens no Chromium, deploy Vercel e publicação das regras.
**Escopo:** revisão de regras, APIs, arquitetura e rotas; TypeScript estrito global; ESLint; testes unitários, de regras e de navegador; build de produção.

A nota é uma avaliação de engenharia com critérios e pesos explícitos. Ela não garante ausência de defeitos nem substitui monitoramento de produção. O proprietário confirmou que testou e aprovou os fluxos no ambiente publicado e o desempenho geral; este agente não repetiu a inspeção manual, pois o domínio exige SSO. O pipeline de validação, deploy Vercel e publicação das regras passou após a consolidação das funções de 15 para 11.

## Nota por área

| Área | Peso | Nota | Contribuição | Base da avaliação |
|---|---:|---:|---:|---|
| Segurança e isolamento | 20% | 9,2 | 1,84 | Remoção de leituras públicas amplas, regras por operação, validações de tenant e acesso, tokens separados para pagamentos públicos, idempotência e cobertura negativa no Emulator. Ainda depende de monitoramento contínuo e revisão dos novos fluxos de integração. |
| Modularidade e arquitetura | 20% | 9,0 | 1,80 | Entradas públicas para CRM, auth, suporte, pessoas e Nexus; checagem de fronteira integrada ao lint; imports cruzados profundos eliminados; editor de Quiz dividido em view/canvas/catálogo/simuladores. Outras views longas ficam em migração incremental. |
| Tipagem e manutenção | 15% | 9,5 | 1,425 | `strict: true` global, JavaScript fora do typecheck e `npm run typecheck` cobrindo aplicação e testes; ESLint efetivo com regras React Hooks e verificações de código inseguro. |
| Testabilidade e regressões | 15% | 9,5 | 1,425 | 170 testes unitários, 15 testes de Firestore Rules, 4 jornadas públicas em Chromium e 1 fluxo autenticado de Canvas com Auth/Firestore Emulators. Há cobertura adicional de Office, finanças pessoais, propostas, checkout e webhook. |
| Desempenho | 10% | 9,2 | 0,92 | Entrada medida em 492.629 bytes gzip; Canvas começa em 3.414 bytes gzip e só carrega quando aberto. O proprietário confirmou teste de desempenho aprovado; o CI também bloqueia chunks acima do orçamento. Esta revisão não coletou métricas LCP/INP independentes. |
| Operação e publicação | 10% | 9,0 | 0,90 | CI valida typecheck, lint, testes, navegador, Emulator, build e orçamento de funções; Vercel publicou em `main` e as regras foram publicadas depois. O domínio tem SSO, então a checagem das telas em produção precisa de sessão autorizada. |
| Adequação funcional | 10% | 9,0 | 0,90 | Remove folha, adiantamento salarial, contratação CLT/PJ e telas de RH do produto; preserva CRM, vendas digitais, financeiro real, projetos, chat e Office alinhados ao uso individual com agentes. O proprietário confirmou a aceitação de produção e desempenho. |
| **Total** | **100%** |  | **9,21/10** | Soma ponderada exata: 9,21. |

## Mudanças desta revisão

- Removemos do produto o painel de folha, adiantamento salarial Pix, comparativo de contratação CLT/PJ, templates de contrato de funcionários, gestão de equipe/RH e acesso ao modo de equipe. A rota legada de adiantamento retorna `410 Gone`; regras do Firestore não permitem mais acesso cliente às coleções de folha/adiantamento/férias. Registros históricos são preservados sem exclusão. O README agora descreve apenas o escopo atual.

- Criamos entradas públicas para `@auth`, `@crm`, `@support`, `@people` e `@nexus`; migramos consumidores externos e removemos os imports internos profundos entre domínios encontrados na auditoria. Um verificador arquitetural agora roda junto do lint.
- Decompusemos `PageQuizEditorView`: 1.473 para 661 linhas na view principal, com `PageQuizCanvas`, `PageQuizSectionCatalog`, `PageQuizSimulatorModal` e `SalesPagePreviewModal` como componentes próprios.
- Atualizamos o README para documentar o modelo de operação atual, os pontos de entrada e o fluxo entre domínios.

- Após o CI rejeitar o deploy por exceder o limite Hobby da Vercel, consolidamos endpoints públicos em handlers com ações, preservamos as URLs via rewrites e baixamos a contagem de funções descobertas de 15 para 11. Um gate de CI mantém o orçamento em 11, com margem de uma função para o teto de 12.

- Ativamos TypeScript estrito em todo o projeto e ajustamos as fronteiras de API, Firestore e UI necessárias para resolver os diagnósticos.
- Corrigimos regras de acesso a dados organizacionais, financeiros, perfis, comentários, propostas e Canvas, com cenários positivos e negativos no Firestore Emulator.
- Validamos e limitamos campos de projeções públicas de checkout/proposta; melhoramos a idempotência e retomada de pagamentos, a validação de webhooks e a proteção das operações compartilhadas do Asaas.
- Tornamos as consultas do CRM dependentes do escopo de usuário/organização e reduzimos listeners duplicados. Ajustamos permissões e persistência de operações.
- Refatoramos o editor visual de funis e o Office em módulos menores, preservando o fluxo de edição e dados reais do financeiro.
- Corrigimos chamadas condicionais de React Hooks em `BookCard`, que podiam alterar a ordem dos hooks entre renderizações.
- Removemos as interfaces antigas de gamificação e portal sem apagar os dados históricos diretamente.
- Dividimos a carga inicial e o Canvas em chunks sob um orçamento medido pelo build.
- Corrigimos o servidor local para encaminhar as APIs e servir rotas da aplicação de forma compatível com os rewrites do deploy.
- Adicionamos fluxos automatizados de navegador para checkout/proposta e um fluxo autenticado de Canvas; incluímos os testes de regra e emuladores no CI.

## Verificações executadas

- Nesta revisão após a retirada das funções legadas, `npm run typecheck`, `npm run lint`, `npm run build` e `git diff --check` passaram. Nenhuma suíte foi executada manualmente nesta etapa; o CI `46255604863` passou após o push, incluindo testes unitários, regras do Firestore Emulator, checagens públicas no Chromium, deploy e publicação das regras.

- `npm run typecheck` — passou com `strict: true` global.
- `npm run lint` — passou com ESLint e `react-hooks/rules-of-hooks` ativo.
- Nesta rodada, `npm run typecheck`, `npm run lint` (checagem de fronteiras e ESLint) e `npm run build` passaram. A entrada mede 492.629 bytes gzip; o Canvas acrescenta 3.414 bytes gzip ao abrir.
- Na revisão anterior (`5461e68`), `npm test` passou com 170 testes/23 arquivos; Firestore Rules passou com 15; Chromium público passou com 4 jornadas; workspace autenticado passou com 1. Essas suítes não foram reexecutadas localmente nesta rodada de modularidade.
- `npm run check:function-budget` passou na revisão anterior: 11 funções no orçamento interno, mantendo margem de 1 para o teto Hobby de 12. O build atual continua com maior chunk em 714,3 kB e sem o aviso anterior de chunk excessivo.
- `git diff --check` — passou.
- `PLAYWRIGHT_CHROMIUM_EXECUTABLE=/usr/bin/chromium FIREBASE_AUTH_EMULATOR_HOST=127.0.0.1:19329 FIRESTORE_EMULATOR_HOST=127.0.0.1:18329 npm run test:browser:workspace` — 1 jornada autenticada passou; as dependências CDN de tradução/fontes do tldraw foram atendidas por fixture local.

## Estado dos itens acompanhados

- Aceite de produção: confirmado pelo proprietário, que informou ter testado os fluxos; a verificação visual deste agente continua bloqueada pelo SSO da Vercel.
- Modularidade: entradas públicas e checagem de fronteira implementadas; o editor de Quiz/Página foi dividido. Outras telas grandes permanecem como migrações incrementais, sem bloquear os fluxos atuais.
- Desempenho: confirmado pelo proprietário como testado; métricas independentes LCP/INP não foram coletadas nesta rodada.

## Como interpretar a nota

O valor ponderado de 9,21 mede a qualidade técnica e as evidências automatizadas do código nesta revisão. O pipeline de publicação passou na revisão anterior e o proprietário confirmou seu aceite dos fluxos. As views que continuam longas e as métricas LCP/INP independentes seguem como melhorias graduais; não há afirmação de que o sistema está perfeito. A próxima alteração precisa preservar os gates de TypeScript, ESLint, testes, Emulator, navegador, build, orçamento de bundle e teto de funções serverless.
