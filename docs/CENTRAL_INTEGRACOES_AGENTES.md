# Central de Integrações e Agentes

Este documento descreve o que foi preparado no Hub e como ativar a execução quando a VPS estiver disponível. **A tela e os contratos estão no Hub; os serviços externos só aparecem conectados depois de um teste ou heartbeat real.**

## Responsabilidades

- **Hub Central e Firebase:** interface, login, dados de produtos/ICPs/funis/ideias, histórico de chat, configurações dos agentes e resultados. O Firestore continua sendo a fonte de verdade.
- **VPS:** gateway persistente, Hermes como runtime/harness, worker de tarefas, ferramentas MCP, webhook do Evolution, transcrição opcional e workspace isolado para código.
- **OpenCode Go:** provedor especializado em tarefas de programação. O gateway não o seleciona para mensagens gerais, conteúdo ou voz sem uma escolha de provedor auxiliar.
- **Evolution API:** transporte do WhatsApp. O gateway aceita apenas a instância e números permitidos no Hub; grupos e mensagens enviadas pelo próprio bot são ignorados.
- **Cloudflare (se adotado):** DNS, proxy/WAF e distribuição. Não é requisito para rodar a aplicação, e não substitui Firestore nem o worker persistente.

O painel e a API atual continuam funcionando sem VPS, mas mostram estados como **Aguardando servidor**. Ao implantar a VPS, processos persistentes e webhooks passam para ela. Não existe compromisso arquitetural de manter a integração em uma única função da Vercel: a VPS pode expor rotas próprias por serviço. A Vercel permanece para o app e as APIs que ainda dependam do backend atual/Firebase; cada API pode ser migrada quando a VPS oferecer o mesmo contrato autenticado e a migração tiver teste e retorno seguro.

## Fluxo de uma solicitação

```mermaid
sequenceDiagram
  actor Pessoa
  participant Hub as Hub / Firebase
  participant VPS as VPS / Gateway
  participant Hermes as Hermes
  participant Go as OpenCode Go ou provedor auxiliar
  Pessoa->>Hub: Mensagem no chat do agente ou tarefa
  Hub->>Hub: Autoriza o agente e grava a execução idempotente
  VPS->>Hub: Busca configuração e tarefas pendentes
  VPS->>Hermes: Executa com ferramentas permitidas e tempo limitado
  Hermes->>Go: Solicita o modelo compatível com o tipo de tarefa
  Hermes->>Hub: Grava rascunhos e resultados pelos contratos tipados
  VPS->>Hub: Envia o resultado com o lease atual
  Hub->>Hub: Aplica revisão, orçamento e vínculo com chat/Office
  Hub-->>Pessoa: Resultado e links para os módulos reais
```

No chat, a mensagem é salva primeiro. O backend confirma que a conversa pertence ao agente e que o texto coincide com a mensagem gravada; um `requestKey` derivado do ID da mensagem evita duplicação. Áudio usa transcrição existente ou mídia validada na VPS. Sem transcrição configurada, o sistema registra falha explícita; não executa o texto genérico “mensagem de voz”. `/código` seleciona programação. Conteúdo e pedidos gerais exigem um agente/provider auxiliar.

## Ações de domínio disponíveis

O worker não recebe acesso arbitrário ao Firestore. Cada ferramenta tem esquema, lista de permissão por agente, lease ativo e recibo idempotente:

- criar rascunhos de produto, ICP, funil/página e ideia nos módulos reais do Hub;
- adicionar notas à execução, ler a execução atual/descendentes e delegar a outro agente habilitado;
- usar workspace de código local na VPS. Não há execução de shell enviada pelo navegador nem publicação automática de código.

Rascunhos são inativos e abrem pelo link do módulo. Produto e ICP podem ser ligados a funis, permitindo que as relações apareçam no Ideas Studio. Para tarefas delegadas, a VPS processa cada execução de forma assíncrona. Quando todas as tarefas descendentes chegam a um estado revisado, o Hub enfileira uma consolidação para o agente que iniciou o trabalho. Não é necessário manter uma requisição aberta aguardando subagentes.

## Segurança, custos e revisão

- Chaves de provedores ficam cifradas em `operationsSecrets`, nunca no navegador, nos documentos públicos de configuração ou em arquivos baixados. O gateway recebe somente as credenciais habilitadas via canal HTTPS autenticado.
- `HUB_OPERATIONS_ENCRYPTION_KEY` deve ser uma chave aleatória Base64 de 32 bytes. Sem ela, cadastrar segredos falha fechado e o painel sinaliza que falta configuração.
- `HUB_OPERATIONS_ALLOWED_HOSTS` autoriza hosts HTTPS exatos para testes de conexão. O backend valida DNS público, bloqueia IP privado, redirecionamento e resposta grande.
- Tokens de pareamento têm validade, hash no Firestore, rotação e revogação. Cada execução usa lease temporário e token só em hash no banco. Uma execução cancelada/expirada não aceita resultados antigos.
- A política usa **centavos de USD**, separados do financeiro pessoal em BRL. Há reserva antes da execução, limite mensal/diário/por tarefa, concorrência e pausa. Se o provedor não reportar custo, a reserva é contabilizada conservadoramente como estimativa, não como cobrança medida.
- O orçamento do Hub não controla a franquia semanal/5 horas do OpenCode Go nem limites do provedor. Mantenha uso extra pago desabilitado no provedor e configure o teto lá também.
- Revisão de resultado vem ativada por padrão. Conteúdo/código pode exigir conferência humana. Não há publicação de página, deploy, mensagem de WhatsApp ou compra automática nesta etapa.
- O webhook do Evolution verifica segredo, instância e número autorizado; deduplica pelo ID da mensagem. Resposta automática do WhatsApp fica desligada por padrão e só é elegível quando você ativa a opção.

## Preparação e ativação

### O que já está preparado no Hub

- rota privada `/operations`, permissões de proprietário, conexões, credenciais protegidas, agentes, políticas, execuções e histórico;
- painel de custos, pausa global, revisão, conexão Evolution e geração/rotação do token do gateway;
- ligação com chat direto de cada agente, contexto do Office e estados derivados do runtime;
- contratos compartilhados tipados, rotas no endpoint atual, regras Firestore negando acesso direto do navegador e ferramentas de domínio;
- imagem Docker do gateway com Hermes fixado por versão, usuário sem root, volume de dados, Caddyfile e exemplo de ambiente.

### Quando a VPS estiver disponível

1. Criar uma chave de serviço dedicada no Firebase com acesso mínimo necessário e configurar TLS/domínio na borda (Caddy/Cloudflare).
2. Instalar Docker Compose e subir `deploy/operations-gateway`. Persistir `/data`, proteger o arquivo `.env` e limitar portas à rede interna/proxy.
3. Gerar o token na Central e configurar `HUB_URL`, `HUB_ORG_ID`, `HUB_GATEWAY_TOKEN` e `HUB_WORKER_ID` no host. Não guardar `.env` no Git.
4. Configurar `HUB_OPERATIONS_ENCRYPTION_KEY` e a lista estrita de hosts. Cadastrar chaves do OpenCode Go, Evolution e transcrição pela Central; não copiar segredos para chats nem para arquivos de frontend.
5. Conferir heartbeat real, saúde do Hermes, chave de criptografia, serviços e números permitidos. Fazer primeiro uma execução de baixo custo, observar reserva, resultado e custo; testar cancelamento/revogação antes de habilitar uso diário.
6. Conectar webhook do Evolution apenas depois de validar endpoint público HTTPS e testar mensagens em um número autorizado. Manter resposta automática desligada até verificar ponta a ponta.

### Evoluir APIs para a VPS

A rota multiplexada atual é uma decisão de implantação dentro do limite de funções serverless, não um limite do produto. Na fase de migração, separar conforme responsabilidade (gestão autenticada, runtime/leases, webhooks, mídia/STT ou integrações de publicação) e dar a cada serviço uma rota/versionamento e limites próprios. O cliente web deve continuar autenticado pelo Firebase; a VPS valida ID token, proprietário/organização, CORS restrito, rate limit e auditoria. Segredos nunca passam pelo browser. Migrar uma rota por vez, manter o contrato compartilhado e testar comparação, repetição idempotente e retorno à Vercel antes de remover a implementação anterior. Não se deve expor o Firebase Admin SDK, Docker socket, Hermes ou ferramentas MCP diretamente à Internet.

O código atual mantém o cadastro e fonte de verdade no Hub e usa a VPS como worker de longo prazo. Mover também as APIs de gestão para a VPS é uma etapa futura e independente, não precisa ser bloqueada pelo limite de uma função da Vercel.

## Serviços ainda não conectados

GitHub, Vercel e n8n aparecem como pontos de integração previstos, mas não têm adaptadores executáveis nesta versão. Não devem ser marcados como conectados só por salvar URL, nem usados para publicar ou enviar mensagens. A instalação futura de OpenCode Go e Hermes depende de conta, credenciais e VPS do proprietário.

## Contrato e testes

O formato compartilhado está em `src/shared/operations/contracts.ts`; API, painel e gateway devem evoluir coordenadamente e manter compatibilidade. Para qualquer nova integração, acrescente: autenticação específica, validação de payload, idempotência, limites/timeout, auditoria sem segredos, estados observados reais, custo/limite se houver, teste sem chamada externa paga e caminho de desligamento.

Consulte [Telegram e voz](TELEGRAM.md) para configurar o receptor privado opcional.
