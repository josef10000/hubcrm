# Avaliação geral da qualidade do Hub Central

**Revisão:** 28/11/2026
**Nota geral atual:** **6,6/10**
**Escopo:** revisão estática do repositório, execução do typecheck e build de produção, inspeção manual das regras e validação de autorização com Firestore Emulator.

A nota é uma avaliação de engenharia com pesos explícitos, não uma medição automática nem uma garantia de ausência de falhas. O Hub tem um conjunto amplo de áreas funcionais, mas ainda há dívida técnica e superfícies de segurança que precisam de uma revisão maior antes de considerá-lo perto de 9/10.

## Nota por área

| Área | Peso | Nota | Contribuição | Evidência e motivo |
|---|---:|---:|---:|---|
| Segurança e isolamento | 20% | 7,0 | 1,40 | Regras críticas de perfil, cliente, suporte, proposta e chamadas foram endurecidas e verificadas no Emulator. A revisão encontrou e fechou um acesso indevido via curinga; contas antigas de cliente também foram bloqueadas nas APIs autenticadas. Ainda há fallback legado e áreas públicas que precisam de auditoria dedicada. |
| Modularidade e arquitetura | 20% | 6,3 | 1,26 | Há domínios separados e carregamento por rotas; a retirada do portal removeu telas, hooks e APIs antigas. Ainda existem imports cruzados, pontes de compatibilidade e arquivos muito grandes. O arquivo de maior tamanho revisado tem mais de 3.500 linhas. |
| Tipagem e manutenção | 15% | 5,5 | 0,83 | O typecheck passa, porém o TypeScript global não está em `strict`, JavaScript continua permitido e `npm run lint` executa apenas `tsc --noEmit`; não há ESLint configurado como lint. |
| Testabilidade e regressões | 15% | 7,2 | 1,08 | Existem testes Vitest para partes do domínio, bloqueio de contas antigas e autorização com o Emulator, cobrindo 35 operações permitidas e negadas em 7 grupos. Ainda não há cobertura global, meta de cobertura ou suíte automatizada ampla dos fluxos de ponta a ponta. |
| Desempenho | 10% | 5,5 | 0,55 | O build gera chunks de 1.005 kB (309 kB gzip) para a aplicação e 1.590 kB (474 kB gzip) para o Canvas; também aponta imports Firebase misturados entre estáticos e dinâmicos. |
| Operação e publicação | 10% | 7,0 | 0,70 | Regras passam por validação antes do deploy em `main`; antes, o workflow publicava também em PR. Ainda falta uma cobertura de smoke/observabilidade mais abrangente para toda a aplicação e integrações externas. |
| Adequação funcional e produto | 10% | 7,5 | 0,75 | Há áreas dedicadas a CRM, financeiro, Office, chat, produtos, checkout e suporte. Esta nota reflete a estrutura visível do produto, não substitui uma rodada de testes manuais de aceitação em cada tela. |
| **Total ponderado** | **100%** |  | **6,57 → 6,6/10** | Soma das contribuições arredondada para uma casa decimal. |

## Problemas encontrados e corrigidos nesta rodada

1. **Acesso cruzado a registros de clientes:** a regra curinga de subcoleções podia autorizar um membro da organização a ler documentos de clientes, mesmo com uma regra específica mais restrita. O fallback foi limitado a uma lista fechada de coleções legadas e `client_admin` foi excluído. O princípio de que regras Firestore correspondentes são combinadas por OR está documentado no guia de modularidade.
2. **Deploy de regras na abertura de PR:** o GitHub Actions fazia deploy real no mesmo workflow para `pull_request` e push em `main`. PR agora executa testes no Emulator; só push em `main`, depois da validação, pode executar deploy.
3. **Falta de cenários de regressão para regras:** foram adicionados testes permanentes com usuários de papéis e organizações diferentes, validando perfis, clientes, suporte, propostas públicas, chamadas WebRTC e coleções antigas de gamificação.
4. **Portal de clientes ainda ativo no repositório:** rotas, telas, hooks e ações de API foram removidos. Rotas antigas redirecionam ou retornam `410 Gone`; perfis antigos de clientes são bloqueados também nas APIs autenticadas. O checkout público de produtos permanece independente.
5. **Onboarding legado sem aderência ao modo solo:** a tela antiga de onboarding de clientes e equipe foi removida do roteador, da navegação e da busca de comandos.

## Verificações feitas

- `npm run lint` — passou; este comando é `tsc --noEmit`, não ESLint.
- `npm test` — 122 testes passaram em 16 arquivos.
- `npm run build` — passou. O Vite reporta chunks acima de 1 MB e imports Firebase misturados entre importação estática e dinâmica.
- Firestore Emulator — 22 verificações manuais e 35 operações da suíte automatizada passaram em 7 grupos. O binário oficial foi obtido e conferido por hashes depois de o downloader padrão do CLI falhar com HTTP 403.
- A suíte de regras foi organizada em `tests/firestore.rules.test.ts`, com execução isolada pelo comando `npm run test:rules` e pelo workflow do GitHub.

## Riscos ainda abertos

- Revisar uma a uma as regras públicas para configurações, ofertas e assets e documentar os campos que cada página realmente precisa.
- Migrar as coleções legadas da lista de compatibilidade para regras explícitas por domínio; cada permissão deve seguir o menor acesso necessário.
- Ativar TypeScript estrito de forma incremental e adicionar ESLint com regras compatíveis com a base existente.
- Reduzir componentes de milhares de linhas em extrações pequenas por responsabilidade e substituir imports internos entre domínios por APIs públicas.
- Reduzir os chunks do app e do Canvas, medir os fluxos mais usados e definir um orçamento de bundle que falhe no CI quando excedido.
- Expandir testes de API, integração e ponta a ponta; cobrir idempotência de webhooks, pagamentos, permissões e fluxos reais antes de deploy.
- Medir erros, latência, listeners ativos, falhas de integração e recuperação de backup em ambiente de uso, sem tratar build verde como evidência de saúde operacional.

## Próxima sequência para chegar a 9/10

1. Fechar a auditoria das regras públicas e substituir o fallback curinga de legado por regras declaradas por coleção.
2. Criar base de lint e strict por projeto/pacote; corrigir os tipos antes de exigir `strict` na aplicação inteira.
3. Escolher um módulo de alto uso e reduzir a dependência entre view, estado e Firestore com casos de uso e contrato testável.
4. Dividir Canvas e chunks principais com orçamento de bundle e comparação antes/depois.
5. Automatizar as jornadas críticas no CI, incluindo checkout/webhooks, financeiro e permissões; manter dados de teste isolados.
6. Rodar aceitação manual com o proprietário nos fluxos completos e registrar bugs reais, não apenas revisão de código.

## Como interpretar a nota

O 6,6/10 resume um produto funcional com melhorias recentes de segurança e processo, mas com riscos de autorização ainda em aberto, tipagem permissiva, arquivos extensos e bundles pesados. Não há evidência suficiente para chamar o código de “9/10” neste momento. A nota deve subir somente quando as pendências acima forem verificadas com resultados mensuráveis e sem regressões.
