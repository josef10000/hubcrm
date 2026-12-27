# Symples Play 25

Em Explorar, abra Ingressos e festivais. A ficha do filme também oferece Agendar. Um perfil pode criar vários ingressos para o mesmo título. Agendamentos antigos continuam em calendar. O cancelamento dos antigos remove a nota. Apenas os ingressos novos cancelados podem ser restaurados pelo álbum. O QR contém referências à sessão e ao título. Ele não concede acesso.

Os horários novos usam ISO UTC e são exibidos no fuso do aparelho. O álbum histórico agrupa conclusões por dia e título, sem inferir um horário real. A exportação JSON inclui dados pessoais. A importação aceita sessões e memórias ausentes no mesmo perfil, sem sobrescrever registros. Votos são informados por nome no perfil do organizador.

O campo studio25 de PlayNotes usa gravação condicional por versão. Mantenha as notas ao retornar ao código anterior. O teste de unidade usa Node 22 e o comando node --test integrations/driveflin/test-sessions.mjs.

## Serviço opcional

O adaptador deploy/media/play9.mjs usa PLAY_PROCESSOR e PLAY_PROCESSOR_TOKEN no servidor para transcode, subtitles e recommendations. Antes de habilitar, valide HTTPS, autorização, revisão humana, idempotência por id, isolamento de perfis, fila, retorno de resultados e descarte de dados pessoais. A entrega dos resultados depende de implementação no serviço. O catálogo local e as sessões funcionam com o Worker e D1 sem essas credenciais.

## Validação de publicação

Em um perfil de teste, crie duas sessões do mesmo filme. Abra o álbum em outro aparelho autorizado. Reagende uma delas, exporte o calendário, verifique o UID estável e tente uma edição desatualizada. Cancele e restaure a sessão nova. Verifique leitura do QR, impressão e PNG em telas pequenas. Confira se uma sessão de outro perfil não revela as memórias do organizador.
