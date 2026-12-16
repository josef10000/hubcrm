# Telegram e voz do DaVinci

O gateway da VPS consulta a Bot API por HTTPS usando um bot dedicado. A coleta permanece desligada por padrão. O receptor não precisa de porta pública nem aceita callbacks de autorização. Cada tarefa recebida exige autorização antes de executar e revisão antes da entrega, inclusive para agentes com autonomia avançada.

## Ativação após o pareamento

1. Configure a proteção de credenciais do Hub e inclua `api.telegram.org` na lista `HUB_OPERATIONS_ALLOWED_HOSTS`. Use um bot dedicado, sem webhook ativo e sem outro processo consumindo atualizações.
2. Em **Integrações e agentes → Conexões → Telegram**, selecione um agente habilitado para tarefas gerais com provedor auxiliar. Informe os IDs numéricos verificados das pessoas permitidas, um por linha. O gateway só aceita conversas privadas entre o bot e essas pessoas. Grupos, mensagens encaminhadas, edições e comandos de aprovação são ignorados.
3. Ative e salve a conexão. Cadastre o token do BotFather na área de credenciais e teste. O teste consulta `getMe` e confirma a identidade do bot. Repita após editar a configuração ou substituir a chave. Não registre URLs da Bot API em logs, pois incluem o segredo.
4. Na VPS, habilite `HUB_TELEGRAM_ENABLED=true` no ambiente do gateway e reinicie o serviço. O modo de voz requer também `HUB_TELEGRAM_VOICE=true` e as variáveis `HUB_STT_BASE_URL`, `HUB_STT_API_KEY` e `HUB_STT_MODEL`. Isso autoriza o processamento de mensagens de voz de até cinco minutos e 15 MiB pelo transcritor escolhido. O provedor pode cobrar pela transcrição antes da revisão.
5. Envie `/davinci Preparar um rascunho de proposta` ou, se habilitado, uma mensagem de voz privada. Em **Execuções**, confira o texto, autorize e revise o resultado. Pedidos anteriores a dez minutos são ignorados. Use uma instalação de gateway por bot com volume persistente para o cursor.
6. Com recibos habilitados, a pessoa recebe um identificador e pode consultar o texto aprovado usando `/resultado 19`, substituindo 19 pelo número recebido. A resposta é limitada a 3.800 caracteres. O serviço verifica novamente remetente, bot e agente da conexão. Sem recibos, consulte a tarefa no Hub. Nenhum arquivo é enviado. Se uma entrega for incerta, repita a consulta ao resultado.

Desative a conexão para interromper novas entradas. A pausa global suspende o receptor. Ações em andamento devem ser verificadas em Execuções.

## Chat

Em **Opções do agente**, dê um título curto à missão e abra o planejamento. Somente o título digitado é enviado à navegação e pode constar no histórico do navegador. Não inclua dados sensíveis. A leitura da resposta mais recente usa vozes locais em português expostas pelo navegador. A escolha fica no dispositivo por organização, usuário e agente. O modo privacidade interrompe a leitura. Não há escuta permanente nem síntese externa automática.

## Validação

Execute `node --test deploy/operations-gateway/test/telegram.test.mjs` e `npm test -- api/_operations/telegram.test.ts src/shared/operations/pilot.test.ts`. Os testes locais usam substitutos da Bot API e do serviço de transcrição. Confirme recebimento, cobrança e entrega com o bot da organização após ativação real.

Por segurança, a transcrição não é repetida automaticamente após erro de áudio ou recusa da fila. Verifique Execuções antes de reenviar. Ações externas, autenticação de aprovações pelo Telegram, entrega de documentos, memória unificada entre canais e voz contínua permanecem fora deste adaptador. O bot não é enviado ao navegador após o cadastro da credencial. A chamada de saída usa o token no caminho HTTPS exigido pela Bot API. Mantenha essa URL fora de logs e telemetria.
