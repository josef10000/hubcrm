# Symples Play 25 · Agenda e Passaporte

Em Explorar ou no menu do perfil, escolha Minha agenda. Use Agendar na ficha de um filme para escolher data e horário sem sessões predefinidas. Selecione uma linha na agenda para abrir o ingresso. A agenda também mostra horários antigos do calendário. O álbum de sessões assistidas fica em Festivais e memórias.

O Passaporte carrega cinema/world.json sob demanda. Os limites foram simplificados a partir de Natural Earth, Admin 0 Countries, escala 1:110 milhões, domínio público. Fonte https://github.com/nvkelso/natural-earth-vector/blob/master/geojson/ne_110m_admin_0_countries.geojson. Territórios sem contorno continuam na lista.

Em Perfil, abra Cópias e restauração no dispositivo administrador. A cópia completa aceita até 1,75 MB e requer o mesmo perfil e o registro de emissão PlayExports no mesmo banco. Exporte sem editar o JSON. Restaurar substitui nome, avatar, foto, preferências, histórico, diário, agenda, pedidos, favoritos e progresso. O servidor mantém uma versão anterior no PlayUndo, em transação D1, para desfazer. PINs, controles de acesso, limite etário, pausa e privacidade atuais são mantidos. Proteja o arquivo como dado pessoal. Backups parciais antigos só permitem importar sessões e memórias ausentes. Isso não substitui um backup do D1. 
## Serviço opcional

O adaptador deploy/media/play9.mjs usa PLAY_PROCESSOR e PLAY_PROCESSOR_TOKEN no servidor para transcode, subtitles e recommendations. Antes de habilitar, valide HTTPS, autorização, revisão humana, idempotência por id, isolamento de perfis, fila, retorno de resultados e descarte de dados pessoais. A entrega dos resultados depende de implementação no serviço. O catálogo local e as sessões funcionam com o Worker e D1 sem essas credenciais.

## Validação de publicação

Em um perfil de teste, crie duas sessões do mesmo filme. Abra o álbum em outro aparelho autorizado. Reagende uma delas, exporte o calendário, verifique o UID estável e tente uma edição desatualizada. Cancele e restaure a sessão nova. Verifique leitura do QR, impressão e PNG em telas pequenas. Confira se uma sessão de outro perfil não revela as memórias do organizador.
