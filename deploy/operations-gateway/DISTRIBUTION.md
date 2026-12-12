# Coleta de métricas na VPS

Execute `node distribution-worker.mjs` com as variáveis já usadas pelo gateway, incluindo HUB_URL, HUB_ORG_ID e HUB_GATEWAY_TOKEN, e ative HUB_ENABLE_DISTRIBUTION_METRICS=true. O worker inicia desativado. Guarde os segredos no ambiente do processo. O agendamento adaptativo e a posse temporária de cada publicação ficam no servidor do Hub.

O adaptador incluído para YouTube usa YOUTUBE_DATA_API_KEY, uma chave privada do projeto com YouTube Data API v3 habilitada. Cadastre a conta YouTube e a publicação com o ID real do vídeo. Este adaptador consulta visualizações, curtidas e comentários públicos. Retenção, tempo assistido, inscritos atribuídos e métricas privadas exigem um adaptador OAuth com autorização do canal e YouTube Analytics API. Valores indisponíveis permanecem nulos.

Outras plataformas usam HUB_METRICS_ADAPTER_MODULE, caminho absoluto de um módulo JavaScript controlado pelo administrador da VPS. O módulo deve exportar `adapters`, um objeto indexado pela plataforma cadastrada. Cada adaptador expõe `async metrics(job, {signal})` e retorna views, likes, comments, shares, clicks, followers e watchSeconds. Contagens desconhecidas devem ser null. O módulo é código confiável do servidor e tem acesso às suas variáveis de ambiente. Use somente endpoints oficiais e permissões concedidas às contas correspondentes. A primeira autorização OAuth permanece uma configuração necessária.

O worker solicita somente publicações das plataformas com adaptador instalado. O servidor rejeita resultados com posse vencida ou conta/ID divergente. Falhas registradas recebem agendamento posterior. Respostas com Retry-After suspendem novas solicitações pelo intervalo informado, limitado a um dia. A falha no envio de um resultado não é tratada como sucesso e a publicação poderá voltar à fila após vencer a posse.

Para parar, envie SIGTERM ou SIGINT. O worker cancela a consulta em andamento. Ele coleta métricas e não publica conteúdo nem envia mensagens.
