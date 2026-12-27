# Hub Media 2.0 · Piloto sem VPS

O Hub administra o endereço e consulta o estado. O cinema roda em outro domínio com autenticação própria. O provedor continua sendo o [DriveFlin](https://github.com/samucamg/DriveFlin/tree/b074ee937b7afc736c0cef61a71ae88020fa9fff), MIT, © 2026 DriveFlin Contributors. O processo mantém a licença no clone. O cliente web vem do servidor de demonstração Jellyfin usado pelo projeto. Antes de usar dados sensíveis, hospede uma versão do cliente que você revisou e configure JELLYFIN_WEB_URL. Mantenha o teste restrito a uma conta sem dados pessoais e mídia própria ou autorizada.

## Configuração única pelo navegador

1. Em [Workers e Pages](https://dash.cloudflare.com/), habilite o subdomínio workers.dev. Reserve o nome livre hub-media-pilot. Copie o Account ID. Crie um [token novo](https://dash.cloudflare.com/profile/api-tokens), restrito à conta, com permissão de editar Workers Scripts e D1. O piloto utiliza o domínio workers.dev padrão, sem rota DNS. Não reutilize chaves expostas em chat.
2. Ative a [API Google Drive](https://console.cloud.google.com/apis/library/drive.googleapis.com). No [Google Auth Platform](https://console.cloud.google.com/auth/clients) configure o consentimento, adicione a conta dedicada como usuário de teste e crie cliente **Aplicativo da Web**. URI de redirecionamento autorizada exata, substituindo SEU-SUBDOMINIO, sem barra final:

   `https://hub-media-pilot.SEU-SUBDOMINIO.workers.dev/setup/google`

   O escopo drive.readonly permite ler o Drive inteiro da conta que autorizar. Compartilhe apenas a pasta de teste como leitor com essa conta. Em modo de teste o Google pode expirar o refresh token em sete dias.
3. Em [Environments](https://github.com/josef10000/hubcrm/settings/environments), crie **hub-media-pilot**, restrito à main, e adicione os segredos abaixo. Também é possível usar [Actions secrets](https://github.com/josef10000/hubcrm/settings/secrets/actions) do repositório, com alcance maior. Use um gerenciador de senhas. Nunca insira chaves na URL do painel.

| Segredo | Valor |
|---|---|
| CLOUDFLARE_ACCOUNT_ID | Identificador da conta |
| CLOUDFLARE_API_TOKEN | Token novo da etapa 1 |
| GDRIVE_CLIENT_ID | ID do cliente web |
| GDRIVE_CLIENT_SECRET | Segredo do cliente web |
| ADMIN_PASSWORD | Senha inicial única de pelo menos 20 caracteres aleatórios |
| MEDIA_KEY | Chave independente, pelo menos 32 caracteres aleatórios. Mantenha uma cópia segura |
| TMDB_API_KEY | Opcional para metadados |

4. Execute [Run workflow](https://github.com/josef10000/hubcrm/actions/workflows/driveflin.yml) em main. A instalação é manual para impedir publicação do servidor em cada mudança do Hub. Ela cria D1 separado, publica o Worker com segredos e registra o UUID do D1 no resumo. Guarde esse UUID na variável de ambiente GitHub PILOT_DATABASE_ID para novas execuções. Nunca informe o ID do banco principal. Não aplique o schema.sql original, que apaga tabelas. Não há cron nem cópia de segredos em KV.
5. Em [Mídia → Infraestrutura](https://hubcrm.hubsymples.com.br/media/infra), cole a origem https do Worker, verifique e salve. Clique em **Autorizar Google**. Entre como admin com a senha criada. Selecione a conta de teste. O callback salva o token de renovação cifrado no D1. A chave fica no Worker. O link ao Cofre é para administração manual. Não há sincronização automática com o Cofre. A senha de bootstrap só cria o usuário na primeira execução. Depois altere pelo painel do servidor.
6. Em /setup crie uma biblioteca com identificador pilot, nome Cinema e o ID da pasta depois de /folders/ na URL do Drive. Mantenha o MP4 na raiz da pasta. Retorne ao Hub e clique em **Verificar e salvar**, **Validar vídeo** e, depois de confirmar a leitura, **Sincronizar**. Abra a origem do Worker em outra guia para assistir. Teste avanço, retomada e reprodução no dispositivo real. A verificação de 512 bytes confirma acesso parcial, não certifica a decodificação ou o filme completo.

## Limites e encerramento

A reprodução é direta. Não há transcodificação nem suporte Hetzner neste piloto. Uploads e backups no Drive exigiriam permissões de escrita e ficam fora do escopo. Observe quotas, custos, condições do Google e [termos da Cloudflare](https://www.cloudflare.com/service-specific-terms-application-services/) antes de usar para streaming frequente. O acesso ao Worker é público na internet com login da aplicação. Não use para exposição pública do acervo.

Para desligar, revogue a conexão em [Conta Google](https://myaccount.google.com/connections), desative o Worker na Cloudflare, revogue o token de implantação e remova o endereço no Hub. A tag de retorno do Hub não apaga serviços externos nem o banco. Antes de excluir o D1 confirme o UUID exclusivo do piloto.

## Domínio do cinema

Para servir em filmes.hubsymples.com.br, defina a variável de Actions CINEMA_DOMAIN com esse nome exato. Confira antes que o host está livre e a zona está ativa na Cloudflare. Habilite Workers Routes Edit e Zone Read apenas na zona hubsymples.com.br para a implantação, além das permissões da conta. O Wrangler solicita o domínio personalizado com DNS e certificado gerenciados. O endereço workers.dev e URLs de prévia ficam desativados nessa configuração. Registre https://filmes.hubsymples.com.br/setup/google no cliente OAuth e use https://filmes.hubsymples.com.br no Hub. Sem a variável, permanece o modo piloto original.

## Symples Play

A página principal em https://filmes.hubsymples.com.br é o cliente próprio. O cliente legado não é necessário para assistir. O Worker recebe a interface durante prepare.mjs. Para o pacote único da API Cloudflare, execute standalone.mjs após prepare.mjs no clone descartável e preserve os segredos e o vínculo DB. Nunca reaplique o schema em produção.

- Abra /gestao no celular pessoal com a senha administrativa do cinema. Use o Drive para adicionar arquivos à pasta vinculada e sincronize. A leitura do catálogo também solicita uma atualização incremental no máximo uma vez por hora.
- Na TV abra a raiz. Leia o QR no celular, confira o código e aprove. A alternativa manual é /ativar. O código vence em cinco minutos e exige a prova gravada no navegador que o gerou.
- O cookie privado vale 90 dias. Compare o identificador de seis caracteres com o da tela de perfis antes de remover um aparelho. A remoção bloqueia novas requisições, sem apagar conteúdo já recebido.
- Perfis separam lista, pedidos e progresso. Qualquer espectador autorizado pode alternar entre eles. Pedidos ficam para revisão manual. Não há transcodificação nem download automático.
- Para reverter o lançamento original restaure a versão 9046bef4-38cb-47fe-bcf5-e3c4bd5fb362 do Worker e consulte a tag retorno-pre-cinema-perfis. As tabelas Cinema são adicionais.

### Metadados do Symples Play

Guarde TMDB_API_KEY como segredo do Worker. A rota /hub-media/health indica presença da configuração. Para validar uma consulta fixa em português, use /hub-media/health?check=tmdb. A resposta de diagnóstico fica em cache por cinco minutos. Nenhum título de demonstração é inserido.

A sincronização procura até dez filmes ou séries por rodada. O botão Sincronizar agora também revisita títulos marcados anteriormente como não encontrados. Use nomes como Título (2024).mp4. Recomendações comparam gêneros e pessoas do acervo disponível. As imagens são entregues pelo TMDB.

## Symples Play 4 e administração em Mídia

O proprietário do Hub acessa /media. A página não incorpora o player. Na primeira vez, autorize o navegador no link de administração do Symples Play, volte ao Hub e atualize. Use o mesmo perfil de navegador em https://hubcrm.hubsymples.com.br e https://filmes.hubsymples.com.br. Só o domínio de produção do Hub pode ler respostas com credenciais. O cookie permanece no domínio de filmes. O Worker confere o papel administrativo mesmo se o frontend for ignorado. Uma tela pareada por QR só pode assistir.

- Armazenamento indica a cota compartilhada da conta, o uso do Drive e da lixeira. O índice mede os arquivos de vídeo conhecidos, sem deduplicar referências entre bibliotecas. Envie arquivos pelo Drive, que permanece com permissão de leitura no Worker.
- Em Metadados, escolha o resultado correspondente do TMDB ou uma arte alternativa. A indicação de possível duplicata compara nome e tamanho. Não verifica integridade.
- Para o modo infantil, habilite apenas títulos autorizados, proteja os outros perfis com PIN e use uma sessão espectadora na TV. O PIN não substitui a senha administrativa. A troca de perfil interrompe a autorização anterior no dispositivo.
- Em Personalização, selecione nome, cor e a exibição opcional de cartazes nas laterais do auditório. Os cartazes dependem de sessão administrativa válida. A opção fica neste navegador.
- No site, Explorar reúne retrospectiva, histórico, agrupamentos e preferências. Trailers oficiais usam o player externo do YouTube, com início automático opcional. Miniaturas da linha do tempo são geradas para os trechos vistos, apenas em memória.
- Para assistir juntos, abra o mesmo título em dois aparelhos autorizados. Crie a sala em um e informe o código no outro. O anfitrião publica posição e pausa a cada quatro segundos. Salas expiram em seis horas. Esse recurso faz requisições periódicas ao Worker e D1. Não há controle remoto.
- A rota /media/vps mantém a ponte anterior. Em Pedidos, Preparar no DaVinci transfere o título para o formulário de processamento, sem iniciar downloads. O processamento por IA, a montagem Hetzner e a transcodificação dependem de infraestrutura externa. A reprodução direta depende do suporte do navegador aos codecs e às faixas.
- /hub-media/health?check=drive consulta presença de uso, limite e uso específico do Drive com cache de quinze minutos. Não devolve os valores privados. A tag de retorno é retorno-pre-symples-play-3. O Worker precisa ser revertido separadamente e as tabelas adicionais podem ser preservadas.

Teste de regressão com Playwright em clone temporário com um vídeo, D1 descartável e Worker local na porta 8802. Defina CINEMA_DISPOSABLE_DB=yes e LOCAL_CINEMA_TEST_PASSWORD com a senha fictícia, então execute node integrations/driveflin/test-local.mjs. O teste altera apenas a base local de teste.

## Symples Play 6.0

Retorno do código em retorno-symples-play-4. Para reverter o site também restaure a versão anterior do Worker, preservando DB, MEDIA_KEY e todos os segredos. Não recrie o banco. A interface usa client.js e cinema6.js juntos, empacotados por prepare.mjs.

### Uso e limites

- A logo retorna ao catálogo na sessão atual. O aparelho mantém a autorização de longo prazo e o servidor verifica o perfil ativo por até 24 horas. O perfil padrão deste navegador só entra sozinho sem PIN. Trocar perfil encerra a seleção anterior para as guias do aparelho.
- Em Gerenciar perfis, o administrador pode editar, transferir favoritos e recuperar um perfil em até 30 dias. Após o prazo, a próxima consulta do administrador limpa os dados da lixeira. O perfil Casa permanece protegido contra exclusão. Em telas compartilhadas use a autorização de espectador. A classificação etária depende dos dados brasileiros disponíveis. Para crianças mantenha a lista explícita de títulos liberados.
- O player utiliza reprodução direta, uma única barra personalizada e tela cheia do navegador. Miniaturas são capturadas apenas nas posições assistidas. Opções de áudio e tela cheia dependem do dispositivo. Estatísticas de consumo são aproximadas. O modo privado impede novos envios de progresso e estatísticas pelo player.
- Descobrir consulta o TMDB em português e armazena resultados públicos temporariamente na borda. Um pedido segue para o painel do proprietário. Nunca inicia download. Biografias, trailers e imagens dependem de disponibilidade. Metadados antigos podem ser atualizados manualmente em Mídia.
- Explorar inclui diário, roleta, constelação e Symples TV. Os canais calculam a posição pelo relógio e a duração local ou informada pelo TMDB. A programação muda com o catálogo. O calendário fica no site, sem notificações externas. Recomendações e filtros familiares são determinísticos.
- Em Mídia, Personalização controla cores, logo HTTPS, formato de capa, destaque, ordem das fileiras, trailers e ambiente. A prévia é resumida. As consultas administrativas com cota válida registram um ponto diário. O histórico não é preenchido retroativamente. Diagnóstico registra identificador de mídia, horário e código de erro, sem dados de acesso.
- VPS e IA continuam opcionais. A fila de pedidos, o encaminhamento para o formulário do DaVinci e a ponte /media/vps permanecem disponíveis. Transcodificação, variantes adaptativas, verificação integral dos arquivos, geração de miniaturas antecipadas e identificação de elenco por cena exigem serviços adicionais e não são simuladas.

## Symples Play 9

Em Sessões, filtre pela hora de término, sorteie inéditos e consulte as listas do perfil. O festival usa filmes com ano identificado antes de 1930. A grade da TV e o filtro de horário usam a duração medida durante a reprodução ou a estimativa do TMDB. O teste de compatibilidade solicita trechos do vídeo e tenta avançar até a metade. Isso consome tráfego. Legendas locais SRT ou VTT ficam abertas somente durante aquela reprodução.

A consulta do catálogo usa páginas de 100 registros e ainda monta o índice na memória do navegador. A busca renderiza 48 resultados por página. A idade máxima abaixo de 18 exige classificação conhecida. O modo infantil também exige liberação explícita por título. A opção privada ignora novas gravações de progresso e estatísticas. Listas, favoritos e anotações explícitas continuam salvos.

O Worker consulta o Drive às 00h17, 06h17, 12h17 e 18h17 UTC. O agendamento requer um subdomínio da conta Workers registrado e não requer uma rota pública workers.dev. A varredura automática não apaga entradas. A sincronização manual pode limpar registros ausentes de bibliotecas não vazias. Nunca remove arquivos do Drive. Confira no painel Mídia as oito tentativas mais recentes dos últimos sete dias. Em caso de erro, confira a conexão e repita. Os lotes do TMDB tratam até dez itens por ciclo. Antes de reverter o código pelo ponto retorno-symples-play-pre-7, remova o cron do Worker. Não recrie o D1 nem sobrescreva segredos.

### Processamento opcional

Configure o gateway de mídia existente e o seu pareamento HTTPS. Somente na VPS, no segredo servers, defina PLAY_PROCESSOR com a origem HTTPS do processador e PLAY_PROCESSOR_TOKEN com o token dedicado. Reinicie o gateway. A opção Mídia → Processamento → Symples Play usa POST /play/jobs na sessão autenticada. O gateway chama POST /v1/media/jobs com Bearer e Idempotency-Key. Corpo de exemplo:

```json
{"version":1,"operation":"subtitles","title":"Viagem à Lua","locale":"pt-BR","reviewRequired":true}
```

Aceita transcode, subtitles e recommendations. O serviço deve deduplicar pela chave, conferir autorização sobre o acervo, resolver o título no armazenamento autorizado, rejeitar ambiguidades, manter os resultados em revisão e retornar 202 com {"id":"job_1"}. O protocolo confirma apenas recebimento. O processador externo, modelos, retorno dos arquivos e revisão de resultados ainda dependem do serviço a instalar. O gateway não encaminha o histórico, credenciais do Drive ou dados do perfil.

O botão Assistir offline oferece uma cópia local para o administrador no perfil principal. A cópia sai do controle de acesso do site. Use somente mídia autorizada e aparelhos pessoais. Não há armazenamento automático dos vídeos no cache da aplicação.

## Symples Play 12

O destaque alterna até cinco opções a cada 12 segundos. O filme fixado na administração tem prioridade. Sem seleção manual, a página prioriza títulos inéditos com arte e separa a retomada. Reproduções abaixo de 5% da duração ou 30 segundos, o que ocorrer primeiro, não entram na fila. O botão de opções em cada cartão permite arquivar, reiniciar e marcar como assistido. A fila usa o progresso do perfil, exceto no modo privado. Uma conclusão manual não acrescenta minutos fictícios ao histórico.

Em Explorar, abra Sessões e festivais, Cinema Particular, TV ou Pedidos. No perfil, escolha Preferências para tema, modo TV, reprodução automática de trailers, movimento dos destaques, abertura e iluminação lateral. Essas escolhas ficam no navegador por perfil. O sino compara o acervo atual com os itens vistos no aparelho e mostra os pedidos e lembretes. Não há notificações push. O clima é opcional. Capítulos precisam estar expostos pelo navegador. A reprodução em tela cheia pode exigir uma ação do usuário.

A interface continua consumindo a biblioteca autorizada do Worker. O processador opcional da versão 9 continua isolado no gateway. A fila, os destaques, o modo ambiente e os temas funcionam sem ele e não enviam histórico a modelos. Para verificar as regras de seleção, execute node --test integrations/driveflin/test-premiere.mjs. Para retornar ao código anterior, use a tag retorno-symples-play-pre-10 e republique o Worker com os mesmos vínculos e segredos. A versão anterior do Worker é d790221f-ccdf-49ce-a97a-0f186e0acdbb. Não restaure nem apague o D1.

### Symples Play 17.0

O destaque usa a seleção editorial e até cinco títulos no total, com prioridade para arte disponível e ordem de entrada no acervo. O progresso do perfil é independente. Teste com `node --test integrations/driveflin/test-premiere.mjs` na raiz. Ao remover o último título em andamento, favoritar e desfavoritar, confirme no navegador que a referência a `.hero` não mudou e que nenhuma requisição a `/cinema/list` foi gerada pela ação.

Em Legendas e áudio, o Worker procura na mesma pasta do vídeo por nomes como `Filme.srt`, `Filme.pt-BR.srt` ou `Filme.en.vtt`. O nome base precisa coincidir. A consulta lê a primeira página de até 100 candidatos e aceita até 5 MB por legenda. Requer acesso de leitura do Drive ao vídeo e à legenda. A seleção é manual. O ajuste de tempo vale durante a reprodução.

Preferências compatíveis e capítulos usam PlayNotes por perfil, sem migração de esquema. O arquivo exportado contém preferências, sem credenciais nem histórico. O agendamento gera um arquivo de calendário local. O guia de TV usa durações do catálogo.

A integração opcional no Hub usa deploy/media/play9.mjs. Configure PLAY_PROCESSOR com uma origem HTTPS e PLAY_PROCESSOR_TOKEN apenas no servidor quando houver processador. O serviço deve receber POST /v1/media/jobs com Idempotency-Key e responder com um id. As operações previstas são transcode, subtitles e recommendations, sujeitas à revisão. O serviço de execução e a entrega dos resultados ao catálogo ainda dependem de integração e testes. O player funciona sem esse serviço.
