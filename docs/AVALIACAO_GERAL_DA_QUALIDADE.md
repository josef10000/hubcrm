# Avaliação geral da qualidade do Hub Central

**Revisão:** 04/12/2026

**Commit avaliado:** `e84884a` (`main`)

**Nota técnica do código:** **8,77/10**

**Nota geral do sistema:** **8,82/10**

Esta avaliação substitui a nota 9,21 publicada em 29/11. A nota anterior superestimava tipagem e evidência de regressão para o estado atual: o projeto compila em modo estrito, mas ainda tem uso expressivo de `any`; as últimas mudanças ainda não têm execução de CI confirmada. A nota é uma estimativa ponderada, não uma garantia de ausência de defeitos.

## Notas por área

| Área | Peso | Nota | Contribuição | Evidência e limite |
|---|---:|---:|---:|---|
| Segurança e isolamento | 20% | 9,2 | 1,84 | A revisão anterior documenta regras por operação, validações de tenant, proteção de rotas públicas e cobertura no Firestore Emulator. Nenhuma alteração recente de segurança; a suíte não foi reexecutada nesta revisão. |
| Modularidade e arquitetura | 20% | 8,7 | 1,74 | A checagem atual não encontrou imports profundos entre domínios e o lint a executa. Ainda há telas/componentes extensos: por exemplo, `FunnelArchitectEditorView` (983 linhas), `ChatWindow` (939), `OfferModal` (903) e `ClientModal` (803). |
| Tipagem e manutenção | 15% | 8,6 | 1,29 | `strict: true` global e typecheck passam. Uma busca estática encontrou 495 linhas com padrões de `any` explícito em `src`, `api` e `shared`; inclui declarações e usos que precisam de triagem, portanto não equivale a 495 defeitos. ESLint não aplica `no-explicit-any` globalmente. |
| Testes e regressões | 15% | 8,7 | 1,305 | Há 38 arquivos de teste no repositório e CI anterior documentado. Não executei testes nesta revisão; não encontrei workflow associado aos commits mais recentes `b74952e` e `e84884a`. |
| Desempenho | 10% | 8,8 | 0,88 | Build atual passou e mede a entrada inicial em cerca de 490 KB gzip; módulos pesados são divididos em chunks. A checagem do orçamento de funções passou em 10/11, com uma posição de margem. LCP/INP independentes não foram medidos. |
| Operação e publicação | 10% | 8,4 | 0,84 | Typecheck, lint, build e orçamento passaram localmente. O commit está em `main`, mas não há confirmação de CI, deploy Vercel ou inspeção autenticada de produção para esses commits. |
| Adequação funcional | 10% | 9,2 | 0,92 | Produto e módulos recentes estão alinhados à operação individual com produtos digitais, financeiro real, ideias e agentes; o proprietário já confirmou uso e aceite de fluxos anteriores. A atualização visual da marca não altera regras de negócio. |
| **Total geral** | **100%** |  | **8,815 → 8,82/10** | Soma ponderada. A nota técnica do código, renormalizada sem adequação funcional, é **8,77/10**. |

## Verificações desta revisão

- `npm run typecheck` — passou.
- `npm run lint` — passou, incluindo a checagem de fronteiras entre domínios.
- `npm run build` — passou; entrada inicial medida em aproximadamente 490 KB gzip.
- `npm run check:function-budget` — passou: 10/11 no orçamento configurado, com teto Hobby de 12.
- `git diff --check` — passou.
- Busca manual por padrões de `any`, revisão dos maiores arquivos e conferência do estado da branch/commits.
- Testes unitários, regras Firestore e navegador não foram executados nesta revisão. Há 38 arquivos de teste; os resultados anteriores permanecem históricos e não atestam os commits recentes.

## Prioridades para elevar a nota

1. Executar e registrar CI completo em `main` (unitários, regras Firestore e jornadas de navegador); confirmar o deploy associado aos commits atuais.
2. Reduzir gradualmente `any` nos contratos de API, Firestore e estado compartilhado, começando pelos fluxos financeiros e de integrações.
3. Continuar extraindo responsabilidades das telas extensas quando essas áreas forem alteradas, começando por Chat, funil, ofertas e clientes.
4. Obter métricas reais de LCP/INP e erros de produção; o peso do bundle, isoladamente, não mede a experiência percebida.

## Leitura da nota

O sistema está em bom estado para uso e evolução, com TypeScript estrito, fronteiras de domínio verificáveis e build funcional. A nota fica abaixo de 9 porque ainda há contratos pouco tipados, telas grandes e falta de evidência automatizada recente após as últimas mudanças. A nota 9,21 da revisão de 29/11 foi substituída por esta avaliação mais conservadora e atualizada.
