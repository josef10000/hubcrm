# Lançamentos e aprovações

Abra a partir de Produtos ou pela busca de comandos: “Lançamentos e aprovações”. A rota é `/operation-desk`, restrita a MANAGE_SETTINGS, com registros isolados por organização.

## Lançamentos

Cada checklist se vincula a um produto existente, com modelos para próprio ou afiliado. Etapas: produto, ICP, oferta, página/funil, checkout ou afiliação, criativos e distribuição. O progresso é salvo no Firestore em `launch_plans`. Os atalhos abrem os módulos existentes. Criar um checklist não ativa produtos nem publica conteúdo.

## Aprovações

As solicitações em `operation_approvals` contêm título, conteúdo a revisar, destino interno opcional e identificação do agente solicitante quando produzidas pelo servidor. Decisões são feitas em transação, registrando UID, instante e observação. Regras impedem decidir duas vezes, alterar conteúdo no momento da decisão ou apagar o registro pelo cliente.

O futuro runtime deve criar pedidos pendentes com suas credenciais de servidor, incluir o `agentId` e observar decisões. Uma aprovação não executa automaticamente uma ação hoje. Antes de executar na VPS, validar destino, revisão do conteúdo, autorização, idempotência e vigência da decisão. Não guardar tokens de provedores nos documentos lidos pelo cliente.

## Estabilização

O Studio agora valida a projeção de dados com Zod e descarta métricas financeiras na fronteira de entrada. O domínio `ideas` participa do gate de imports. A prévia de templates e o editor de prompts foram extraídos da tela principal de produção, junto com seus tipos compartilhados. A suíte autenticada de navegador verifica a largura e altura do grafo, acesso ao Office, abertura normal do chat do agente e salva screenshots para inspeção. São contratos geométricos, não comparação pixel a pixel com baselines.

## Evidências locais

Na implementação, 172 testes unitários e 17 testes de regras passaram. A jornada autenticada em Chromium passou com criação e persistência de checklist, decisão de aprovação, contratos de layout do Studio em 1440×900 e 1280×720, Office e chat direto. As capturas e traces são guardados como artefatos no CI por 14 dias. A refatoração das demais telas grandes continua incremental.
