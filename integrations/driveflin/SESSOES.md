# Symples Play 32 · Agenda e Passaporte

Em Explorar ou no menu do perfil, escolha Minha agenda. Use Agendar na ficha de um filme para escolher data e horário sem sessões predefinidas. Selecione uma linha na agenda para abrir o ingresso. A agenda também mostra horários antigos do calendário. O álbum de sessões assistidas fica em Festivais e memórias.

O Passaporte carrega cinema/world.json sob demanda. Os limites foram simplificados a partir de Natural Earth, Admin 0 Countries, escala 1:110 milhões, domínio público. Fonte https://github.com/nvkelso/natural-earth-vector/blob/master/geojson/ne_110m_admin_0_countries.geojson. Territórios sem contorno continuam na lista.

Em Perfil, abra Cópias e restauração no dispositivo administrador. A cópia completa aceita até 8 MB. No mesmo banco, a assinatura local é conferida pelo registro de emissão PlayExports. Para migração entre instalações confiáveis do mesmo proprietário, configure PLAY_TRANSFER_KEY nos dois Workers como segredo aleatório compartilhado de pelo menos 32 bytes antes de exportar. O perfil destino deve ter o mesmo ID e o acervo deve manter os identificadores. A assinatura HMAC verifica integridade e origem. O JSON contém dados pessoais em claro. Exporte sem editar o JSON. Restaurar substitui nome, avatar, foto, preferências, histórico, diário, agenda, pedidos, favoritos e progresso. O servidor mantém uma versão anterior no PlayUndoRows, em transação D1, para desfazer. PINs, controles de acesso, limite etário, pausa e privacidade atuais são mantidos. Proteja o arquivo como dado pessoal. Backups parciais antigos só permitem importar sessões e memórias ausentes. Isso não substitui um backup do D1. 
## Serviço opcional

O adaptador deploy/media/play9.mjs usa PLAY_PROCESSOR e PLAY_PROCESSOR_TOKEN no servidor para transcode, subtitles e recommendations. Antes de habilitar, valide HTTPS, autorização, revisão humana, idempotência por id, isolamento de perfis, fila, retorno de resultados e descarte de dados pessoais. A entrega dos resultados depende de implementação no serviço. O catálogo local e as sessões funcionam com o Worker e D1 sem essas credenciais.

## Validação de publicação

Em um perfil de teste, crie duas sessões do mesmo filme. Abra o álbum em outro aparelho autorizado. Reagende uma delas, exporte o calendário, verifique o UID estável e tente uma edição desatualizada. Cancele e restaure a sessão nova. Verifique leitura do QR, impressão e PNG em telas pequenas. Confira se uma sessão de outro perfil não revela as memórias do organizador.

## Validação da versão 32

Execute node --test integrations/driveflin/test-sessions.mjs integrations/driveflin/test-premiere.mjs com Node 22. O roteiro test-ui32.mjs requer Playwright e um Chromium instalado. Use PLAY_URL apontando para a implantação que deseja validar. O teste intercepta os dados de perfil e catálogo antes da navegação e usa dados fictícios.

Em Explorar, Escolher pelo clima apresenta duração restante estimada, duelos e escolha sem spoilers. Em Meu visual, identidade, preferências de tela, imagens de cenas, ajustes de afinidade e legendas por título ficam no dispositivo. Cenas e capítulos usam até 50 imagens locais de marcações feitas após a atualização.

A agenda oferece quatro ou oito sessões semanais independentes. O código de convite do festival permite votar com o perfil ativo. Uma segunda escolha substitui a anterior. Votos antigos por nome não entram na nova contagem.

A sincronização automática usa o sinal do Drive Changes e volta à leitura completa em caso de mudança, falha ou após 24 horas. A leitura manual continua disponível para conciliação. Não há exclusão automática de arquivos do Drive. Histórico extenso é lido em páginas de 500 ao abrir a retrospectiva ou linha do tempo.
