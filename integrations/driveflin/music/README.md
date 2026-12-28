# Symples Music

O site em https://music.hubsymples.com.br tem origem independente. O Worker e o D1 são os do Symples Play. A autenticação é compartilhada por meio dos perfis e do pareamento. O cookie de cada origem fica restrito ao próprio host. Aprovar um QR autoriza um novo aparelho. O painel do responsável fica em Mídia → Symples Music no Hub Central.

Use a pasta Symples Music criada na raiz do Drive, com arquivos próprios ou autorizados. A indexação recursiva utiliza pastas Artistas/Artista/Álbum e nomes como 01 Artista - Título.mp3. Não segue atalhos. As extensões reconhecidas são MP3, FLAC, AAC, M4A, OGG, WAV e Opus. O navegador determina quais codecs podem tocar. A sincronização automática usa um cursor independente e roda com o agendamento do Worker e ao abrir uma biblioteca desatualizada. A atualização manual solicita varredura completa. A remoção de uma faixa do índice não apaga o arquivo no Drive. Para trocar de Drive, ajuste musicRoot no código de sincronização e o link da pasta na tela inicial.

A opção Ler tags usa jsmediatags 3.9.7 (licença BSD incluída). Ela transfere a faixa para o navegador para extrair dados. O limite é 70 MB por faixa. O responsável pode buscar no MusicBrainz e confirmar a edição. A consulta envia o termo ao MusicBrainz. A capa remota usa Cover Art Archive. Letras LRC precisam ser fornecidas pelo responsável. A instalação como aplicativo depende do navegador. Para usar offline, guarde cada faixa com a frase de acesso no aparelho e escolha Ouvir offline na abertura. Downloads locais são criptografados, não sincronizam, podem ser removidos pelo navegador e continuam disponíveis a quem possuir a frase até serem apagados.

Cinema e Hub City abrem o Music por links de contexto. O modo cidade oferece canais conforme o passeio. A rádio calcula o ponto da faixa com o relógio quando as durações estão disponíveis. O Flow usa dados locais do perfil. Não há dependência de IA. Integrações futuras com Navidrome ou IA devem adaptar as operações library, stream, listen e state da API autenticada. Não exponha credenciais ao navegador.

## Verificação

Execute prepare.mjs do diretório pai na revisão indicada do DriveFlin e standalone.mjs para empacotar o Worker. A checagem TypeScript do Worker abrange os fragmentos de sincronização e API. Testes no Chromium usam D1 descartável em 127.0.0.1 na porta 8802 com uma faixa chamada Noite de verão. Defina CINEMA_DISPOSABLE_DB=yes, LOCAL_CINEMA_TEST_PASSWORD e SAMPLE_MP3 para um arquivo local de teste. Execute node music/test-music.mjs. A página do cinema local usa localhost na mesma porta.

Na reprodução pelo responsável, o app tenta extrair tags de MP3, FLAC e M4A com uma leitura inicial limitada a 256 KiB. Desativa essa tentativa em modo privado ou com economia de dados. O preenchimento preserva campos editados. Para formatos com tags no fim do arquivo, use Ler tags. A recomendação combina hábitos, horário, dia da semana e chuva quando o serviço de clima de Carapicuíba responde.

Para testar a sincronização, execute node test-sync.mjs a partir deste diretório com DRIVEFLIN_BUILD apontando para o clone preparado. A simulação usa SQLite em memória e não grava no Drive.
