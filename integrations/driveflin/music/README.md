# Symples Music

O site em https://music.hubsymples.com.br tem origem independente. O Worker e o D1 são os do Symples Play. A autenticação é compartilhada por meio dos perfis e do pareamento. O cookie de cada origem fica restrito ao próprio host. Aprovar um QR autoriza um novo aparelho. O painel do responsável fica em Mídia → Symples Music no Hub Central.

Use a pasta Symples Music criada na raiz do Drive, com arquivos próprios ou autorizados. A indexação recursiva utiliza pastas Artistas/Artista/Álbum e nomes como 01 Artista - Título.mp3. Não segue atalhos. As extensões reconhecidas são MP3, FLAC, AAC, M4A, OGG, WAV e Opus. O navegador determina quais codecs podem tocar. A sincronização automática usa um cursor independente e roda com o agendamento do Worker e ao abrir uma biblioteca desatualizada. A atualização manual solicita varredura completa. A remoção de uma faixa do índice não apaga o arquivo no Drive. Para trocar de Drive, ajuste musicRoot no código de sincronização e o link da pasta na tela inicial.

A opção Ler tags usa jsmediatags 3.9.7 (licença BSD incluída). Ela transfere a faixa para o navegador para extrair dados. O limite é 70 MB por faixa. O responsável pode buscar no MusicBrainz e confirmar a edição. A consulta envia o termo ao MusicBrainz. A capa remota usa Cover Art Archive. Letras LRC precisam ser fornecidas pelo responsável. A instalação como aplicativo depende do navegador. Para usar offline, guarde cada faixa com a frase de acesso no aparelho e escolha Ouvir offline na abertura. Downloads locais são criptografados, não sincronizam, podem ser removidos pelo navegador e continuam disponíveis a quem possuir a frase até serem apagados.

Cinema e Hub City abrem o Music por links de contexto. O modo cidade oferece canais conforme o passeio. A rádio calcula o ponto da faixa com o relógio quando as durações estão disponíveis. O Flow usa dados locais do perfil. Não há dependência de IA. Integrações futuras com Navidrome ou IA devem adaptar as operações library, stream, listen e state da API autenticada. Não exponha credenciais ao navegador.

## Verificação

Execute prepare.mjs do diretório pai na revisão indicada do DriveFlin e standalone.mjs para empacotar o Worker. A checagem TypeScript do Worker abrange os fragmentos de sincronização e API. Testes no Chromium usam D1 descartável em 127.0.0.1 na porta 8802 com uma faixa chamada Noite de verão. Defina CINEMA_DISPOSABLE_DB=yes, LOCAL_CINEMA_TEST_PASSWORD e SAMPLE_MP3 para um arquivo local de teste. Execute node music/test-music.mjs. A página do cinema local usa localhost na mesma porta.

Na reprodução pelo responsável, o app tenta extrair tags de MP3, FLAC e M4A com uma leitura inicial limitada a 256 KiB. Desativa essa tentativa em modo privado ou com economia de dados. O preenchimento preserva campos editados. Para formatos com tags no fim do arquivo, use Ler tags. A recomendação combina hábitos, horário, dia da semana e chuva quando o serviço de clima de Carapicuíba responde.

Para testar a sincronização, execute node test-sync.mjs a partir deste diretório com DRIVEFLIN_BUILD apontando para o clone preparado. A simulação usa SQLite em memória e não grava no Drive.

## Music 30

Salas e memórias reúne os ambientes visuais, a retrospectiva por dia, mês ou ano (até 3.000 registros), seleções por regras e a fila da casa. A fila é única por instalação. A leitura respeita o filtro familiar e a reprodução usa uma cópia da seleção no momento da abertura. Atualizar busca sugestões novas. Apenas o responsável pode esvaziar a fila.

O menu de cada música permite analisar até 16 MB no navegador. O BPM é uma estimativa por autocorrelação dos ataques dos primeiros 90 segundos. O equalizador tem dez bandas e balanço. O envio da posição para retomada ocorre durante a reprodução a cada minuto e ao ocultar a página, exceto no modo privado ou offline.

A página de entrada pode iniciar em segundo plano uma varredura de catálogo vazio após 15 minutos e uma amostra diária de leitura parcial de até cinco arquivos indexados. Só o painel do responsável recebe as contagens agregadas. O teste exige resposta HTTP 206 e 256 bytes. Não valida codecs nem reprodução completa. Para atualizar manualmente use Mídia → Symples Music → Sincronizar músicas.

A coleção Entre Sol e Neon contém cinco instrumentais gerados com Sound para uso pessoal. A arte é CSS. Estes arquivos não foram classificados como domínio público.

### Saída móvel e tela bloqueada

Celulares e tablets iniciam com saída nativa. Um único elemento de áudio mantém as faixas e os comandos Media Session. Para usar filtros e transições, escolha Ativar Estúdio em Som e reprodução. Essa escolha vale por navegador. A exibição de comandos e a execução em segundo plano dependem do sistema operacional, do navegador e das permissões do dispositivo. test-background.mjs verifica Media Session, troca automática, salas e vínculo de filmes em Chromium com MP3 local e HTTP 206. Não simula o bloqueio físico do sistema.

Na praça da Hub City, abra Livraria e loja de discos. No Play, o responsável pode usar Vincular música, escolher a faixa no Music e confirmar no formulário. Discos → Trilhas do Play lista os vínculos. A leitura de tags em repouso consulta o início de até 12 arquivos por abertura de perfil do responsável. A edição manual continua disponível para tags ausentes ou no fim do arquivo.

## Music 50

Use Início, Buscar, Biblioteca e Criar. Em Biblioteca estão Discos, Artistas, Playlists, Salas e memórias, Rádio, Baixados e Qualidade. No perfil ficam a retrospectiva, a aparência e a transferência de fila.

- O responsável pode consultar o MusicBrainz em Qualidade ou ao editar uma faixa. Enviamos título e artista após a ação. Revise a edição e salve. O Cover Art Archive depende de a edição ter arte disponível. O botão na página de artista consulta dados públicos sob demanda. Não exige token.
- A arte incorporada ou escolhida pelo responsável é convertida em JPEG de até 640 px, guardada no D1 por faixa e servida com autorização. As imagens cover, folder ou front (JPEG, PNG e WebP até 4 MB) vêm do Drive após uma varredura. O cache offline inclui a arte privada se disponível ao guardar. Downloads anteriores precisam ser refeitos para incluir a arte. Edições manuais têm prioridade.
- A fila enviada aguarda até 10 minutos e leva até 500 IDs e posição. Abra Dispositivos nos dois aparelhos com o mesmo perfil. Uma transferência pausa a origem e precisa ser aceita no destino. Mix em dupla depende de compartilhar explicitamente uma seleção de favoritas. A retirada encerra o compartilhamento futuro.
- A retrospectiva agrega o histórico disponível no D1 por ano de Brasília. Remoções, perfis privados e execuções offline reduzem a cobertura. Playlists por regra usam os filtros de busca e o histórico recente.
- Teste em banco descartável com test-50.mjs e um MP3 que tenha capa JPEG incorporada. O teste de imagem usa uma faixa local do banco de teste e valida a leitura após recarregar. Os testes de interface usam os caminhos de test-music.mjs. A publicação usa os mesmos scripts de empacotamento. O JS servido concatena app.js e experience.js.

## Identificação musical

Em Biblioteca → Identificar músicas, revise as sugestões ou use Reconhecer música no menu da faixa. O navegador calcula uma assinatura Chromaprint dos primeiros 120 segundos em um Worker e compara com referências da biblioteca. A consulta externa envia a assinatura e a duração ao AcoustID. A pesquisa do MusicBrainz usa dados como título e artista. A capa depende de uma edição com imagem disponível no Cover Art Archive. Os arquivos originais permanecem intactos.

No Worker hub-media-pilot, configure ACOUSTID_CLIENT como segredo com a chave do aplicativo registrado em https://acoustid.org/new-application. A chave pessoal de https://acoustid.org deve ficar separada em ACOUSTID_USER. Nunca coloque essas credenciais no cliente. Em caso de erro 4 confira a chave do aplicativo, publique a alteração e tente novamente pelo menu da faixa.

A aplicação automática exige uma correspondência inequívoca com pontuação de pelo menos 90. De 75 a 89, revise a sugestão. Edições manuais têm prioridade. A análise em segundo plano depende da aba aberta, do perfil proprietário ativo, do modo privado desligado e da economia de dados desativada. Para limitar o tráfego, a análise automática tem orçamento de 45 MB e a manual de 250 MB. Arquivos acima de 32 MB ficam fora da análise de áudio.

Execute test-recognition.mjs com as amostras locais indicadas no script. Execute test-matching-api.mjs apenas com banco descartável, pois o teste edita uma faixa.

### Atualização com a aba aberta

Com o responsável conectado, a aba em primeiro plano, reprodução pausada e economia de dados e modo privado desligados, o Music consulta o estado a cada 90 segundos. A consulta ao Drive é incremental quando possível, com intervalo mínimo de cinco minutos entre verificações automáticas bem-sucedidas. Novas faixas da primeira página entram na lista sem reiniciar o player. A identificação usa as edições associadas à gravação e procura uma imagem que carregue. A edição escolhida pode ser uma coletânea. A capa é salva pelo aplicativo e não altera o arquivo do Drive.

O teste test-cover-session.mjs exige o ambiente local descartável na porta 8802 e uma faixa de teste chamada Teste sem edição manual. Verifica a persistência após recarregar a página usando o login do responsável.

## Symples Music 54.0 — importação com o aplicativo fechado

Acesse **Biblioteca → Importações** no perfil do responsável. O painel se atualiza a cada 30 segundos enquanto estiver visível. Exibe até 5.000 faixas recentes. Faixas incertas ficam em **Identificar músicas** para revisão. O controle de privacidade da sessão afeta a análise local. A tarefa agendada trabalha na pasta de música compartilhada do responsável mesmo sem sessões abertas.

### Como funciona

- O Worker verifica o Drive a cada 15 minutos. O agendamento anterior de seis horas mantém a sincronização do cinema. A fila usa o estado de cada faixa no D1 e dispensa um serviço de filas separado.
- O navegador da Cloudflare lê o áudio e as etiquetas. Um endereço de arquivo exige um cabeçalho de acesso temporário, válido para uma única faixa por até 30 segundos. As credenciais do Drive ficam no Worker. Apenas a assinatura e a duração vão para o AcoustID. O MusicBrainz pode receber artista e título.
- Cada lote tenta até seis faixas de no máximo 32 MB. O suporte aos codecs depende do Chromium da Cloudflare. Arquivos maiores precisam de revisão. A análise em segundo plano é adicional à análise local do navegador.
- Resultados com 90% ou mais e sem conflito podem ser aplicados. Gravações com edições diferentes podem receber a capa de uma coletânea. A biblioteca prioriza a capa incorporada ou da pasta. Falhas técnicas repetidas seguem para revisão após três tentativas. Edições manuais são preservadas.
- Assinaturas iguais dos primeiros 120 segundos sugerem possíveis duplicatas. Versões diferentes podem compartilhar a mesma introdução. A opção de reprodução preferida prioriza FLAC ou WAV e depois a taxa de bits estimada. Os originais ficam no Drive.

### Orçamento e operação

O Worker reserva até sete sessões por dia UTC com encerramento solicitado em 40 segundos e tempo de inatividade de 30 segundos. O teto teórico é 42 faixas ao dia, menor com atrasos e repetições. A fila permanece no D1 após a virada do dia. O orçamento é interno ao Music. Consumo de outros serviços na conta, requisições do Worker e operações no D1 têm cotas próprias. Consulte [preços do Browser Rendering](https://developers.cloudflare.com/browser-rendering/pricing/) e [limites do D1](https://developers.cloudflare.com/d1/platform/limits/).

Use o binding BROWSER54 e os agendamentos definidos por prepare.mjs. O Worker requer a integração Google Drive já configurada, MEDIA_KEY e ACOUSTID_CLIENT. A página /batch54 contém apenas o analisador. O agendador usa o protocolo DevTools do navegador da Cloudflare. Para interromper o processamento, retire somente o cron de 15 minutos. Para voltar à versão anterior, remova também esse cron antes de implantar a tag retorno-antes-music-54. Os metadados persistidos permanecem no catálogo.

Execute node test-batch54.mjs com Node 24 e node test-imports54.mjs com Chromium e Playwright. O primeiro usa SQLite em memória, respostas externas simuladas e orçamento acelerado. O segundo testa o painel com dados de exemplo. Nenhum dos testes altera a biblioteca.

## Symples Music 60.0

- No mini player, deslize para cima para abrir a sessão. Deslize para baixo a partir do disco para fechar. Na lista, deslize para a direita para enfileirar e para a esquerda para alternar a favorita. Os botões continuam disponíveis.
- Selecione Symples Vinyl para ver o disco. A rotação acompanha o estado de reprodução e o braço segue a posição da música. O modo de movimento reduzido desliga a rotação. Em telas maiores a capa também aparece ao lado.
- Ajustes da sessão reúne ambiente, letra e Estúdio. A saída nativa continua padrão em celulares. Transição, curva de equalização e compensação por ReplayGain usam Estúdio. Letras sincronizadas requerem marcações de tempo. O temporizador reduz o volume nos últimos 20 segundos em dispositivos que aceitam controle programático.
- Seu momento exibe novidades, faixas para redescobrir e a Máquina do tempo. A retrospectiva considera o mês de Brasília e o histórico registrado. Informações de artista dependem das correspondências e imagens disponíveis nas fontes consultadas.
- O aplicativo revalida o catálogo do perfil antes de reutilizar páginas criptografadas. O pré-carregamento de áudio em memória guarda até três faixas de até 8 MB cada, limitado a favoritas ou faixas ouvidas repetidamente. É desativado em sessões privadas e quando o navegador sinaliza economia de dados. Para reprodução sem internet, guarde a faixa para ouvir offline.
- Acesse Biblioteca → Importações para consultar o orçamento interno das sessões. Esse indicador não mede a cota de outros serviços da conta.
- Testes locais em Chromium: test-vinyl60.mjs (SAMPLE_MP3 opcional), test-pwa60.mjs e test-install60.mjs (servidor em 127.0.0.1 na porta 8802).
