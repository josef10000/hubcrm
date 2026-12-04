# Avaliação geral da qualidade do Hub Central

**Revisão:** 04/12/2026
**Commit avaliado:** `3c622d0` (`main`)
**Nota técnica do código:** **9,24/10**
**Nota geral do sistema:** **9,26/10**
**Meta solicitada:** **9,8/10** — ainda não atingida.

A nota é uma estimativa ponderada, não uma garantia de ausência de defeitos. Ela foi recalculada com os testes executados nesta revisão, o build de produção e o workflow do commit avaliado. No workflow do commit `3c622d0`, typecheck, lint, testes, build, navegador público, regras e jornada autenticada passaram; os dois checks da Vercel reportaram sucesso; a publicação do Firestore ainda estava em andamento.

## Notas por área

| Área | Peso | Nota | Contribuição | Evidência e limite |
|---|---:|---:|---:|---|
| Segurança e isolamento | 20% | 9,5 | 1,90 | Testes de regras Firestore passaram no Emulator no workflow `47315412258`, incluindo isolamento por identidade, dados privados e acesso por organização. O commit atual altera tipos e normalização de datas, sem mudar regras ou autorização. |
| Modularidade e arquitetura | 20% | 8,8 | 1,76 | A checagem de fronteiras não encontrou imports profundos entre domínios. As maiores telas ainda incluem componentes acima de 900 linhas, e áreas antigas mantêm tipos compartilhados extensos. |
| Tipagem e manutenção | 15% | 9,2 | 1,38 | Typecheck estrito passou. Contratos compartilhados deixaram de usar `any` para metadados, datas e respostas genéricas; datas agora são normalizadas por um utilitário testado. ESLint impede novo `any` explícito em Ideias, Finanças pessoais e despacho/conversas de agentes. O restante do código ainda contém usos que precisam de redução gradual. |
| Testes e regressões | 15% | 9,6 | 1,44 | 240 testes unitários, 6 testes do gateway e 4 testes de navegador passaram localmente. No workflow do commit `3c622d0`, também passaram regras Firestore, jornada autenticada do workspace e rotas públicas. No workflow avaliado, regras Firestore, jornada autenticada e rotas públicas passaram. |
| Desempenho | 10% | 8,8 | 0,88 | O build divide módulos por rota e a checagem de funções ficou em 10/11 posições do orçamento. A inicialização ainda mede aproximadamente 490 KB gzip. Não há medição independente de LCP/INP em produção. |
| Operação e publicação | 10% | 9,6 | 0,96 | Typecheck, lint, build, testes, orçamento de funções e testes de navegador passaram localmente. A validação e os dois checks de publicação da Vercel passaram. A etapa de publicação das regras do Firestore ainda estava em andamento nesta revisão. |
| Adequação funcional | 10% | 9,4 | 0,94 | Os módulos principais atendem à operação individual com produtos digitais, financeiro pessoal e agentes. A nota considera os fluxos aceitos pelo proprietário e não substitui validação diária de todos os módulos. |
| **Total geral** | **100%** |  | **9,26/10** | Soma ponderada. A nota técnica, sem adequação funcional, é **9,24/10**. |

## Verificações desta revisão

- `npm run typecheck` — passou após tipar datas compartilhadas e ajustar consumidores.
- `npm run lint` — passou, incluindo fronteiras de domínio e a nova regra contra `any` explícito nos módulos selecionados.
- `npm test` — 36 arquivos e 240 testes passaram.
- `npm run test:gateway` — 6 testes passaram.
- `PLAYWRIGHT_CHROMIUM_EXECUTABLE=/usr/bin/chromium npm run test:browser` — 4 testes passaram.
- `npm run typecheck:strict:public` e `npm run lint:public-apis` — passaram.
- `npm run build` — passou; início em aproximadamente 490 KB gzip.
- `npm run check:function-budget` — passou: 10/11 posições no orçamento configurado, com uma posição de margem.
- Workflow `47313453869` do commit `9a8ee4e` — validação, regras Firestore, testes autenticados do workspace e deploy passaram.
- Workflow `47315412258` do commit `3c622d0` — validação, regras Firestore e testes autenticados passaram; checks Vercel passaram; publicação Firestore ainda estava em andamento na revisão.
- A suíte de regras não pôde ser iniciada manualmente neste ambiente porque o download do JAR do Firebase Emulator falhou. O workflow remoto validou as regras no commit avaliado.

## O que falta para chegar a 9,8

1. Extrair responsabilidades das telas e componentes que passam de 900 linhas, começando por funis, chat e laboratório de ofertas, com testes de regressão por fluxo.
2. Reduzir os usos de `any` nos contratos legados de API, Firestore e CRM e estender gradualmente o lint estrito para mais domínios.
3. Reduzir e medir o carregamento inicial. O build ainda aponta aproximadamente 490 KB gzip antes de módulos sob demanda; faltam dados reais de LCP e INP.
4. Confirmar o workflow e a publicação do commit atual e manter os checks como bloqueio contínuo de regressões.
5. Fazer uma rodada de regressão visual autenticada nos módulos usados diariamente depois das extrações maiores.

A nota **9,8 ainda não é defensável**: a arquitetura contém telas grandes e a experiência inicial não tem métricas reais de produção. Os ganhos desta revisão são verificáveis, mas não justificam esconder essas limitações nem arredondar a pontuação para a meta.
