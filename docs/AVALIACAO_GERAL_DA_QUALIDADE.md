# Avaliação geral da qualidade do Hub Central

**Revisão:** 28/11/2026
**Nota geral atual:** **6,9/10**
**Escopo:** revisão estática do repositório, execução de typecheck, testes Vitest, build de produção e regras com Firestore Emulator.

A nota é uma avaliação de engenharia com pesos explícitos, não uma medição automática nem uma garantia de ausência de falhas. Esta rodada reduziu exposições públicas e removeu regras genéricas, mas ainda não resolve a dívida de tipagem, modularidade e desempenho necessária para uma nota 9.

## Nota por área

| Área | Peso | Nota | Contribuição | Evidência e motivo |
|---|---:|---:|---:|---|
| Segurança e isolamento | 20% | 8,0 | 1,60 | O curinga de coleções da organização foi removido; financeiro e dados históricos de equipe têm regras explícitas. Checkout e proposta pública usam projeções com campos permitidos. Permanecem regras internas amplas que precisam de uma auditoria por fluxo. |
| Modularidade e arquitetura | 20% | 6,3 | 1,26 | Domínios e rotas lazy já existem, e o portal foi retirado. Permanecem views extensas, imports internos entre domínios, serviços com acesso direto ao Firestore e pontes de compatibilidade. |
| Tipagem e manutenção | 15% | 5,8 | 0,87 | Os handlers públicos de checkout e proposta têm typecheck estrito; as duas projeções de resposta também passam ESLint. A aplicação inteira ainda não está em `strict`, JavaScript continua permitido e `npm run lint` executa apenas `tsc --noEmit`. |
| Testabilidade e regressões | 15% | 7,6 | 1,14 | 127 testes passaram em 18 arquivos e 9 testes de regras passaram no Emulator. Há cobertura nova para projeções públicas, autorização financeira e bloqueio de dados de equipe; ainda falta uma suíte ampla de interface e ponta a ponta. |
| Desempenho | 10% | 5,5 | 0,55 | O build gera chunks de 1.004 kB (309 kB gzip) para a aplicação e 1.590 kB (474 kB gzip) para o Canvas, além do aviso de imports Firebase estáticos e dinâmicos misturados. |
| Operação e publicação | 10% | 7,5 | 0,75 | PRs validam aplicação e regras; a publicação Vercel agora roda somente depois da validação em push para `main` ou execução manual em `main`. Ainda falta smoke test mais abrangente e observabilidade operacional dos fluxos externos. |
| Adequação funcional e produto | 10% | 7,5 | 0,75 | A estrutura cobre CRM, financeiro, Office, chat, produtos, checkout e suporte. A nota não substitui aceite manual de cada fluxo no sistema publicado. |
| **Total ponderado** | **100%** |  | **6,92 → 6,9/10** | Soma das contribuições arredondada para uma casa decimal. |

## Problemas encontrados e corrigidos nesta rodada

1. **Checkout público lia documentos completos do Firestore.** A página agora chama `GET /api/public_checkout_metadata`, que retorna somente nome, identidade visual e campos de exibição das ofertas ativas marcadas para checkout. Credenciais, comissões, ICPs e textos internos não são enviados ao navegador.
2. **Oferta interna podia ser comprada por chamada direta à API.** O endpoint de cobrança agora exige oferta ativa com `displayContext` igual a `CHECKOUT` ou `BOTH`, além de validar o formato do identificador da organização.
3. **Documento completo da proposta era público.** A rota `/p/:proposalId` carrega `GET /api/public_proposal`, que retorna apenas os dados necessários para mostrar a proposta. Leitura anônima direta em Firestore foi bloqueada; rascunhos não são expostos.
4. **Consulta de patrimônio via QR era pública.** A rota agora exige autenticação e permissão de equipe; as etiquetas e QR codes existentes continuam funcionando após login. Leitura interna exige permissão de equipe ou conta proprietária.
5. **Curinga de autorização permitia acesso a qualquer coleção antiga da organização.** O fallback genérico e o helper de whitelist foram removidos. Coleções financeiras, comerciais e de equipe agora têm regras explícitas; dados históricos de RH foram limitados ao proprietário e `services` foi fechado.
6. **Permissões financeiras eram amplas demais.** Despesas, receitas, orçamentos, projeções e pedidos agora exigem `MANAGE_FINANCE` para acesso por integrantes, mantendo o acesso do proprietário.
7. **Regressões de autorização e privacidade pública.** Entraram testes para metadados de checkout, projeção pública de proposta, bloqueio de oferta interna, leitura privada das configurações, ativos, dados financeiros e coleções antigas.
8. **Deploy de produção a partir de pull request.** O workflow Vercel antes publicava com `--prod` também em PR. Agora PR executa typecheck, testes e build; a publicação fica condicionada a push em `main` ou execução manual em `main`, depois da validação.
9. **Tipagem e lint incrementais para APIs públicas.** `npm run typecheck:strict:public` verifica quatro handlers com `strict: true`, e `npm run lint:public-apis` aplica ESLint às projeções de checkout e proposta. Também foram adicionadas guardas explícitas para snapshots sem dados.

## Verificações desta revisão

- `npm run lint` — passou; este comando executa `tsc --noEmit`, não ESLint.
- `npm run lint:public-apis` — passou no ESLint para as duas projeções públicas.
- `npm run typecheck:strict:public` — passou com TypeScript estrito nos quatro handlers públicos de checkout/proposta.
- `npm test` — 127 testes passaram em 18 arquivos.
- `npm run test:rules` — 9 testes passaram com Firestore Emulator; cenários incluíram checkout, financeiro, dados históricos e proposta pública.
- `npm run build` — passou. O Vite continua reportando chunks acima de 1 MB e imports Firebase misturados entre importação estática e dinâmica.
- `git diff --check` — sem erros de whitespace.

## Pendências prioritárias

- Ativar TypeScript estrito de forma incremental, começando por pacotes novos e fronteiras de API/Firestore; configurar ESLint separadamente do typecheck.
- Reduzir os maiores componentes em extrações por responsabilidade e eliminar imports internos entre domínios, sem reescrever a aplicação inteira de uma vez.
- Investigar os módulos que formam o chunk principal e o Canvas, dividir cargas pesadas e definir um orçamento de bundle que falhe no CI.
- Revisar regras explícitas de organização e perfis para confirmar necessidade de cada leitura e escrita por papel; evitar que a conta proprietária masque permissões insuficientes nos testes.
- Automatizar jornadas ponta a ponta do checkout e pagamento, financeiro, propostas, Office e login; cobrir idempotência de webhook, estornos e recuperação de falhas parciais.
- Medir erros, latência, listeners ativos, custos externos e recuperação de backup no ambiente publicado.

## Próxima sequência recomendada

1. Separar lint, typecheck, testes unitários, testes de regras e build no CI; adicionar um job mínimo de smoke test.
2. Criar uma configuração TypeScript estrita por domínio novo e migrar uma fronteira de cada vez, corrigindo `any` e dados não validados.
3. Fazer análise de composição do bundle com um relatório de dependências; atacar primeiro Canvas e o entrypoint principal.
4. Escolher uma jornada crítica, extrair a regra da view para serviço tipado e automatizar seu caminho feliz e falhas de autorização.
5. Executar aceite manual com o proprietário para fluxos críticos e registrar o resultado por versão.

## Como interpretar a nota

O 6,9/10 representa uma base funcional com ganhos de segurança, regressão e proteção de publicação, ainda limitada por arquitetura, tipagem global e peso de carregamento. Não há evidência suficiente para chamar o código de 9/10. A próxima melhoria da nota depende de mudanças mensuráveis nessas áreas e da validação dos fluxos reais, não de ajustes cosméticos no relatório.
