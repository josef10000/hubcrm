# Hub Central

Central privada para o proprietário acompanhar e operar a empresa: CRM, vendas de produtos digitais, projetos, suporte, marketing, financeiro real, chat e Hub Office. A atividade dos agentes no Office pode ser simulada enquanto as integrações ainda não estão conectadas; dados financeiros não são simulados.

O produto segue o modelo de operação individual com agentes de IA. Os módulos de funcionários, gestão de pessoas, perfis profissionais, ponto, férias, pesquisas internas, ouvidoria de equipe e contratos digitais foram removidos do código, das rotas e da navegação. Dados legados dessas áreas podem continuar armazenados no Firestore, mas não são apagados por esta limpeza.

## Áreas do produto

- **CRM e vendas:** leads, clientes, produtos, ofertas, checkout, propostas e projetos.
- **Hub Commerce:** gestão exclusiva de produtos físicos em categorias livres — roupas, eletrônicos, casa, beleza, acessórios e outras — com produtos próprios e afiliados físicos, kits, preços por canal, estoque, pedidos, devoluções e prévia da futura vitrine. Conexões externas permanecem preparadas até serem autorizadas. Consulte [Hub Commerce](docs/modules/commerce/README.md).
- **Marketing e criação:** HubAds, referências, páginas, quizzes, funis e materiais de campanha.
- **Crescimento e jornada:** painel por nicho e produto em `/growth`, funil interativo, atribuição de checkout e conexões de canais. O Hub Journey tem proteção diária de gravações no Firestore e pode armazenar novos eventos no Cloudflare D1. [Instalação e limites](docs/modules/growth/README.md)
- **Financeiro:** lançamentos e indicadores reais, conciliação, orçamento, ROI, investimentos e carteira pessoal.
- **Operação:** chat, suporte, calendário, conhecimento, música e Hub Office. A demonstração de agentes é local; o Office já lê um runtime real preparado para a futura VPS. Indicadores financeiros permanecem reais.
- **Administração:** configuração da empresa, canais, processos, permissões, planejamento fiscal e execução manual de rotinas operacionais. O painel antigo de consumo de APIs exibia estimativas estáticas e foi removido; infraestrutura e integrações com VPS ainda seguem o plano de migração, sem alegar monitoramento real no app.

O portal do cliente está descontinuado. Checkout e links públicos de pagamento continuam disponíveis como fluxos separados do CRM autenticado.

A carteira pessoal oferece seleção por banco, produtos de conta e modelos de cartão,
com prévia, bandeira e categoria, cores por modelo e movimento ao passar o mouse.
O [catálogo da carteira](docs/CATALOGO_CARTEIRA.md) registra as fontes oficiais e os
limites de reprodução visual. As referências são locais: abrir a carteira ou trocar
de modelo não consulta APIs financeiras. Contas e cartões anteriores permanecem editáveis.

## Padrões visuais

A identidade aprovada e as regras para novas telas estão em [DESIGN.md](DESIGN.md); contexto de produto em [PRODUCT.md](PRODUCT.md). Os tokens de interação compartilhados respeitam o tema escolhido. Studio mantém o acento turquesa; Office preserva cenários e sprites.

Impeccable 4.12.1 está disponível como ferramenta de desenvolvimento local, sem hooks ou injeção no aplicativo. Execute `npm run design:audit` para obter sugestões em JSON (o primeiro uso baixa o engine verificado). Os alertas precisam de revisão: materiais pixel art e a fonte aprovada não devem ser alterados apenas por uma heurística. Consulte a [origem e licença](.agents/skills/impeccable/UPSTREAM.md).

## Arquitetura

O frontend usa React, TypeScript e Vite. Firebase Auth e Firestore fornecem autenticação e persistência; APIs serverless em `api/` fazem as integrações com Asaas, e-mail, armazenamento e serviços externos. O estado remoto usa React Query e o estado local de interface usa Zustand.

Os domínios expõem entradas públicas como `@crm`, `@auth`, `@finance`, `@support` e `@nexus`. Consumidores externos devem importar por essas entradas, sem depender de caminhos internos de outros domínios. A regra é verificada pelo comando de lint.

Consulte o [Guia de Modularidade e Qualidade](docs/GUIA_DE_MODULARIDADE_E_QUALIDADE.md) para critérios de arquitetura e novas implementações. A [Avaliação Geral](docs/AVALIACAO_GERAL_DA_QUALIDADE.md) registra a revisão técnica e as verificações disponíveis.

Para novas integrações e para uma futura infraestrutura com VPS, Cloudflare e n8n, siga o [Plano Estratégico de Infraestrutura e Migração](docs/PLANO_MIGRACAO_VPS_CLOUDFLARE_N8N.md). A VPS complementará o Hub gradualmente; ela não é um destino automático para o banco, checkout ou toda a aplicação.

As propostas de produto para a rotina diária estão reunidas no [Plano de Evolução da Operação Diária](docs/ROADMAP_OPERACAO_DIARIA.md). Ele inclui a Caixa de ideias como captura rápida e diferencia essa proposta dos quadros estratégicos do Hub Canvas.

## Execução local

Requisitos: Node.js e npm.

```bash
npm ci
cp .env.example .env.local
npm run dev
```

Preencha `.env.local` com credenciais próprias. Variáveis `VITE_*` são incorporadas ao frontend e não devem conter segredos. Chaves privadas de APIs e credenciais Firebase Admin devem ficar somente no ambiente do servidor.

Comandos de qualidade:

```bash
npm run typecheck
npm run lint
npm run build
```

Testes automatizados disponíveis:

```bash
npm test
npm run test:rules
npm run test:browser
```

## Publicação

A branch `main` aciona o pipeline do GitHub Actions para validação, build e publicação. O pipeline publica regras e índices do Firestore após a aplicação.

## Documentação adicional

- [Roadmap Direct Response e WhatsApp](docs/ROADMAP_DIRECT_RESPONSE_WHATSAPP.md)
- [Plano de Infraestrutura e Migração para VPS, Cloudflare e n8n](docs/PLANO_MIGRACAO_VPS_CLOUDFLARE_N8N.md)
- [Central de Integrações e Agentes: contratos, segurança e ativação da VPS](docs/CENTRAL_INTEGRACOES_AGENTES.md)
- [Plano de Evolução da Operação Diária](docs/ROADMAP_OPERACAO_DIARIA.md)
- [Guia de Modularidade e Qualidade](docs/GUIA_DE_MODULARIDADE_E_QUALIDADE.md)
- [Avaliação Geral da Qualidade](docs/AVALIACAO_GERAL_DA_QUALIDADE.md)
- [Desempenho e Core Web Vitals](docs/DESEMPENHO_E_WEB_VITALS.md)
- [Hub Office: dados, simulação e contrato futuro dos agentes](docs/HUB_OFFICE.md)

### Lançamentos e aprovações

Em Produtos, abra **Checklists de lançamento e aprovações**, ou encontre a opção pela busca de comandos. A área `/operation-desk` guarda checklists por produto (próprio ou afiliado) e solicitações de revisão com decisões registradas. Requer gestão da operação. A conexão com agentes na VPS será responsável pela futura execução; aprovar hoje apenas registra a decisão. Veja [o contrato e o funcionamento](docs/LANCAMENTOS_E_APROVACOES.md).

A separação de responsabilidades das telas ativas (Chat, Workspace, Funis, Produção, Financeiro e Nexus), a revisão das telas extensas e a remoção das antigas áreas de funcionários estão registrados em [Refatoração das telas](docs/REFATORACAO_TELAS_2026_11_30.md) e no [guia de modularidade](docs/GUIA_DE_MODULARIDADE_E_QUALIDADE.md).

A remoção definitiva dos módulos antigos está descrita em [Remoção de áreas legadas](docs/REMOCAO_MODULOS_LEGADOS.md).

Investimentos: cadastro por busca de ativo e integração brapi v2 com `BRAPI_TOKEN`, cache e teto conservador de 250 consultas mensais UTC. Veja [Investimentos pessoais](docs/modules/Financas_Pessoais_Investimentos.md).

O autocomplete dos investimentos usa catálogo local com atribuição à Lummios; digitar não consome a API. Lançamentos pessoais, inclusive pagamentos e compras de faturas pagas, podem ir para a lixeira. A remoção do pagamento reabre a fatura e ajusta o saldo registrado no Hub, sem movimentar dinheiro no banco.
