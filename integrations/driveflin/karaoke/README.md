# Symples Karaokê 250

Entre em https://symples-karaoke.hubsymples.workers.dev/ ou pelo Symples Music. Crie uma sala e abra Sala. Na TV, acesse /palco, informe o código da sala e o PIN descartável e toque em Ativar som. Use um computador ligado por HDMI se o navegador da TV não suportar o player. Convide pessoas pelo QR ou WhatsApp. Não compartilhe o PIN. A sala é acessível a quem tiver o código enquanto novas entradas estiverem liberadas.

## Repertório da casa

Em + Música, pesquise por palavras do título ou canal, sem acentos e em qualquer ordem. Ordene por frequência, data de uso ou nome. Escolha uma música, confirme o pedido e toque em Estou pronto na Fila. Cole um link se não houver resultados. Vídeos autorizados tocam pelo player oficial do YouTube. Não há cópia ou download de áudio ou vídeo.

Cada pedido aprovado, inclusive automaticamente, alimenta o repertório da casa. Os diferentes formatos de link são convertidos para um ID único. O endereço é reconstituído com esse ID. A busca e a reutilização de um vídeo já cadastrado não consultam o YouTube. Se o título não for informado, o aplicativo tenta obtê-lo por metadados. A duração pode ser aprendida durante a reprodução. O anfitrião pode editar o nome e excluir um registro. Excluir não apaga apresentações de uma festa em curso. Uma nova inclusão aprovada poderá recriar o registro.

O identificador privado é gerado no navegador do criador e aponta para um Durable Object SQLite separado da sala. Ele não é enviado nas visualizações dos convidados. Quem entra numa festa pode consultar o repertório inteiro. Ele não contém os nomes dos participantes. Antes de trocar ou limpar o navegador, guarde o código em Sala → Mesa de controle → Código privado do repertório. Em outro dispositivo, use Criar sala → Usar repertório de outro aparelho. Proteja o código como uma senha. Sem o código não há recuperação automática. Salas anteriores à implantação não são importadas.

O botão de busca externa requer a YouTube Data API v3 ativada e YOUTUBE_API_KEY nos segredos do Worker symples-karaoke. Restrinja a chave à API. A busca externa é manual, consome cota e não garante que o vídeo estará disponível na TV. O manifesto declara um destino de compartilhamento para instalações compatíveis.

## Festa

A sala expira em 12 horas. Até 50 pessoas, 80 pedidos e 100 apresentações recentes. As memórias locais são salvas manualmente em Camarim, até 30 resumos por navegador. Os favoritos também são locais. Guarde o resumo antes de encerrar a sala. Nomeie um coanfitrião antes da festa para manter a administração se perder o celular. Presença é estimada por sinais periódicos e pode variar com o celular bloqueado.

A reprodução requer TV ativa, confirmação do cantor, aprovação quando configurada e consentimento do parceiro. Use a Mesa de controle para definir intervalo, duração máxima, tema e emergência. A previsão de espera usa 210 segundos quando a duração é desconhecida e pode mudar se a ordem mudar.

A nota depende da maior reação por espectador por janela de 15 segundos de reprodução. A média vale até 50, participação até 25 e cobertura dos intervalos até 15. É necessário ter ao menos duas amostras e dois votantes quando houver plateia suficiente. A votação final acrescenta até 10 pontos nos oito segundos após o fim. Sem amostras suficientes, a apresentação fica sem nota. Batalha coloca dois cantores diferentes em votação por dez segundos. O modo coletivo desativa a nota individual.

## Operação

Use Wrangler com a configuração local. A primeira migração cria a classe Room SQLite. A classe atende objetos de sala, catálogo e limites de pedidos, com nomes separados. Conhecer o código da sala permite entrar como convidado enquanto as entradas estão liberadas. Trave a sala para evitar novas entradas. A aplicação usa WebSocket e consulta periódica de contingência. Há consumo de cotas inclusive durante a contingência.

Execute wrangler dev --local --port 8825. Com Playwright e Chromium instalados, defina STAGE_URL=http://127.0.0.1:8825 e execute node rules.mjs, node catalog-test.mjs, node test.mjs e node audience.mjs e node battle.mjs. O teste de audiência só aponta para o ambiente local. Os testes usam links fictícios, sem chave externa, e simulam a API do player no navegador. Para validar em TV física, use um vídeo próprio incorporável e teste som, carregamento, pausa, retorno à sala e HDMI.

## Cota e cache do YouTube

Em Sala → Mesa de controle aparecem as chamadas do Karaokê desde a implantação, agregadas por dia do Pacífico. Os totais são estimativas de tentativas de search.list e videos.list, incluindo erros. Não incluem outras aplicações nem chamadas anteriores. O limite local é 100 buscas e 10.000 consultas de detalhes por dia. O saldo real depende do projeto Google. Nenhuma pesquisa individual é exibida no painel.

A pesquisa digitada consulta o repertório privado. Ao solicitar busca externa, o servidor verifica novamente o repertório e permite buscar outras versões explicitamente. O objeto meter251 compartilha somente metadados públicos e contadores. As respostas positivas expiram em 24 horas, as vazias em 15 minutos. Falhas não são armazenadas. Os dados expirados são ignorados na leitura e removidos por alarme. O cache de detalhes evita outra consulta ao escolher um resultado. Execute node quota-test.mjs no Node 24 para validar o contador com respostas simuladas.

## Integração com o Symples Music 300

No site ou PWA do Music, entre com seu perfil adulto e abra Karaokê. Os atalhos usam #karaoke=home, #karaoke=room, #karaoke=songs, #karaoke=lists, #karaoke=practice, #karaoke=events, #karaoke=stats e #karaoke=tv para manter a navegação compatível com o domínio de contingência. A TV e o convite pelo QR continuam no Worker isolado. As versões com links anteriores continuam disponíveis.

Em uma instalação nova, use Vincular repertório anterior com o código privado da Mesa de controle antiga. Para trocar o repertório depois, use o mesmo comando na tela de criação. Guarde o código atual antes da troca. Vincular troca o catálogo de referência para novas salas, sem mesclar ou apagar catálogos. A origem anterior tem armazenamento próprio, portanto o Music não consegue importar silenciosamente o código, os favoritos locais nem as memórias antigas.

O Music grava repertório de referência, favoritos, playlists, preferências de palco, eventos e apresentações em MusicState no registro karaoke300 do perfil autorizado. O catálogo continua no objeto de repertório. A fila continua no objeto da sala. Uma sala não agendada pode ser retomada no mesmo navegador pelo perfil que a abriu. As sessões agendadas são recuperadas pela Agenda. Os convites incluem apenas o código da sala. A sessão ativa continua em segundo plano enquanto a aba estiver em execução. O navegador pode suspender uma aba inativa.

O nome de exibição é sugerido ao entrar. A foto pessoal fica no Music. O avatar de palco é escolhido na sala. O responsável pode atribuir um pedido a outro nome da família em + Música. Esse pedido usa a vaga e pontuação do responsável e não acessa o perfil do familiar. O ensaio exige um vídeo que permita incorporação. No histórico, 150 apresentações recentes por perfil, até 30 agendamentos e 100 favoritas. O modo privado não grava o histórico de apresentações.

Para testar, suba o Worker local de Karaokê em 127.0.0.1:8830 e execute node test300.mjs na pasta music. O teste serve a interface na porta 8891 e simula o perfil. auth300.mjs requer o ambiente descartável de Music na porta 8802 e as variáveis do teste test-50.mjs. Não execute contra dados pessoais. O teste smoke300.mjs cria e encerra uma sala temporária no Worker publicado usando o site da Vercel com perfil fictício. Nenhum desses testes valida áudio em equipamento físico.
