# Avaliação geral da qualidade do Hub Central

**Revisão:** 29/11/2026
**Nota técnica ponderada:** **9,02/10**
**Base avaliada:** commit `df11305` na `main`, mais as alterações desta revisão ainda não publicadas.
**Escopo:** revisão de regras, APIs, arquitetura e rotas; TypeScript estrito global; ESLint; testes unitários, de regras e de navegador; build de produção.

A nota é uma avaliação de engenharia com critérios e pesos explícitos. Ela não garante ausência de defeitos nem substitui monitoramento e aceite no produto publicado. A suíte local cobre as jornadas críticas criadas nesta revisão. A publicação da versão atual continua pendente porque o último deploy Vercel registrado falhou; o log detalhado desse deploy está protegido pela conta Vercel e não foi disponibilizado pelo GitHub Actions.

## Nota por área

| Área | Peso | Nota | Contribuição | Base da avaliação |
|---|---:|---:|---:|---|
| Segurança e isolamento | 20% | 9,2 | 1,84 | Remoção de leituras públicas amplas, regras por operação, validações de tenant e acesso, tokens separados para pagamentos públicos, idempotência e cobertura negativa no Emulator. Ainda depende de monitoramento contínuo e revisão dos novos fluxos de integração. |
| Modularidade e arquitetura | 20% | 8,8 | 1,76 | Type de `CRMContext`, queries por organização, Office e editor de funil divididos por responsabilidade, APIs explícitas e remoção das áreas de portal e gamificação. Existem telas e imports legados a migrar. |
| Tipagem e manutenção | 15% | 9,5 | 1,425 | `strict: true` global, JavaScript fora do typecheck e `npm run typecheck` cobrindo aplicação e testes; ESLint efetivo com regras React Hooks e verificações de código inseguro. |
| Testabilidade e regressões | 15% | 9,5 | 1,425 | 168 testes unitários, 15 testes de Firestore Rules, 4 jornadas públicas em Chromium e 1 fluxo autenticado de Canvas com Auth/Firestore Emulators. Há cobertura adicional de Office, finanças pessoais, propostas, checkout e webhook. |
| Desempenho | 10% | 9,2 | 0,92 | Entrada medida em 492.409 bytes gzip; Canvas começa em 3.420 bytes gzip e só carrega quando aberto. Budget de bundle falha no CI para chunks fora dos limites. Ainda falta medir LCP/INP no dispositivo real. |
| Operação e publicação | 10% | 8,0 | 0,80 | CI separa typecheck, lint, testes, navegador, Emulator e build; deploy é condicionado a validação em `main`, com regras publicadas depois do app. O último deploy Vercel falhou e a versão desta revisão ainda precisa passar pelo pipeline de produção. |
| Adequação funcional | 10% | 8,5 | 0,85 | Mantém os fluxos de CRM, vendas, financeiro real, produtos, propostas, checkout, chat e Office, remove áreas antigas de funcionários/portal e preserva integrações futuras. Falta aceite manual do proprietário no ambiente publicado. |
| **Total** | **100%** |  | **9,02/10** | Soma ponderada exata: 9,02. |

## Mudanças desta revisão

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

- `npm run typecheck` — passou com `strict: true` global.
- `npm run lint` — passou com ESLint e `react-hooks/rules-of-hooks` ativo.
- `npm test` — 168 testes passaram em 22 arquivos.
- `FIRESTORE_EMULATOR_HOST=127.0.0.1:8080 npm run test:rules` — 15 testes passaram.
- `PLAYWRIGHT_CHROMIUM_EXECUTABLE=/usr/bin/chromium npm run test:browser` — 4 jornadas públicas passaram.
- Build Vite — passou; entrada medida em 492.409 bytes gzip; carga inicial do Canvas em 3.420 bytes gzip; maior chunk gerado em 714,3 kB sem o aviso anterior de chunk excessivo.
- `git diff --check` — passou.
- `PLAYWRIGHT_CHROMIUM_EXECUTABLE=/usr/bin/chromium FIREBASE_AUTH_EMULATOR_HOST=127.0.0.1:19329 FIRESTORE_EMULATOR_HOST=127.0.0.1:18329 npm run test:browser:workspace` — 1 jornada autenticada passou; as dependências CDN de tradução/fontes do tldraw foram atendidas por fixture local.

## Pendências operacionais conhecidas

1. Diagnosticar o motivo da falha do último deploy Vercel e publicar a versão revisada. O status do GitHub registra o deployment `dpl_4mLiYJA3viZWijchxbqEovARB2TY`; os logs de runtime exigem acesso autenticado à Vercel.
2. Fazer aceite manual dos fluxos de financeiro, Office, checkout, produto e login no ambiente publicado e observar erros/latência após o deploy.
3. Continuar migrando telas extensas e imports internos entre domínios ao tocar essas áreas, sem reescrever módulos que não precisam mudar.

## Como interpretar a nota

O valor ponderado de 9,03 mede a qualidade técnica e as evidências automatizadas do código nesta revisão. A falha de publicação é registrada como pendência operacional, não escondida pela nota técnica. Não há afirmação de que o sistema está perfeito ou de que todos os fluxos reais foram aceitos manualmente. A próxima alteração precisa preservar os gates de TypeScript, ESLint, testes, Emulator, navegador, build e orçamento de bundle.
