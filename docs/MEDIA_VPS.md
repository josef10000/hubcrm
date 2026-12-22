# Hub Media 2.0 · administração

O proprietário acessa /media no Hub Central. A VPS pode ser de qualquer provedor que ofereça Linux, Docker, volume persistente, saída HTTPS e acesso SMB 3 ao Storage Box da Hetzner. As aplicações de consumo serão sites independentes. Os endereços antigos /music e /cinema agora voltam à administração. O menu Acervo permite recuperar cópias do navegador da versão 16.0. Não há migração automática. A integração de reprodução com o Office e a TV dependerá dos futuros sites.

## Preparar o plano no Hub

Em Infraestrutura, preencha os valores conhecidos. O plano é local por conta e organização. Armazenamento exporta um modelo sem senhas após informar os dois nomes de host. O custo exibido é a soma dos valores em reais informados, sem consulta à fatura. Escolher o provedor no formulário não provisiona recursos.

## Montar o Storage Box

Use uma subconta dedicada com SMB ativado e diretório isolado. Verifique a liberação da porta 445 e a compatibilidade com criptografia antes de escolher a VPS. Em Linux com cifs-utils, crie /srv/hub-media, um arquivo /etc/hub-storage de acesso root 0600 com username e password em linhas separadas e um diretório privado /var/lib/hub-media para o estado local. Use o nome do servidor fornecido pela Hetzner. Exemplo de linha do fstab, ajustando IDs e credenciais no host.

```text
//u123456.your-storagebox.de/backup /srv/hub-media cifs credentials=/etc/hub-storage,vers=3.0,seal,_netdev,uid=1000,gid=1000,file_mode=0640,dir_mode=0750 0 0
```

Confirme o servidor remoto com findmnt e teste criação, renomeação e leitura com o usuário de serviço. Verifique a cota informada pelo volume. Configure a unidade de serviço para aguardar a montagem e reinicie os contêineres após qualquer remontagem. Só crie o marcador na montagem confirmada.

```sh
set -eu
cd deploy/media
export HUB_ORIGIN=https://hubcrm.hubsymples.com.br
export MEDIA_PATH=/srv/hub-media MEDIA_STATE=/var/lib/hub-media
export MEDIA_UID=$(id -u) MEDIA_GID=$(id -g)
findmnt -M "$MEDIA_PATH" -t cifs
mkdir -p "$MEDIA_PATH"/video "$MEDIA_PATH"/audio "$MEDIA_PATH"/books "$MEDIA_PATH"/podcasts
printf 'hub-media\n' > "$MEDIA_PATH/.hub-storage"
umask 077
cp -n servers.example servers.env
docker compose --profile '*' config --quiet
docker compose --profile '*' up -d jellyfin navidrome books
```

Execute como usuário de serviço que possa gravar MEDIA_STATE e ler servers.env. Persista as variáveis exportadas em .env privado e ajuste os IDs das aplicações para acesso de leitura à montagem. A fila SQLite fica no disco local da VPS. O gateway confere o marcador no início e durante o processamento. Não use o volume de mídia como diretório de estado.

## Conectar os serviços

1. Configure os painéis por túnel SSH. Jellyfin em 127.0.0.1:18096 lê /media, Navidrome em 14533 lê /music e Audiobookshelf em 18081 lê /audiobooks e /podcasts. Ative apenas os perfis de Compose desejados (cinema, music, books). Valide e fixe as versões das imagens antes de operar o acervo definitivo.
2. Preencha servers.env com ID e token de leitura Jellyfin, usuário e senha do Navidrome, biblioteca e token do Audiobookshelf. O token administrativo separado JELLY_ADMIN_TOKEN habilita a gestão de usuários e o pedido de atualização no Jellyfin. Deixe integrações ausentes vazias. Ative a identificação de metadados, capas e legendas nos respectivos servidores. Confira [o monitor e os limites](MONITOR.md).
3. Execute `docker compose up -d --build --force-recreate gateway`. Use um subdomínio HTTPS dedicado irmão do Hub para encaminhar a 127.0.0.1:18080. Preserve Origin, Cookie e os cabeçalhos X-Hub-Session e X-Hub-Pair. Desabilite cache, gravação de query strings, logs de corpo e cabeçalhos. Configure limites de taxa no pareamento, tamanho do corpo e tempo de leitura de arquivos. Desabilite buffering do corpo no proxy. Não exponha portas Docker à internet.
4. Configure VITE_MEDIA_ORIGIN na publicação do Hub, por exemplo https://media.hubsymples.com.br sem barra final. Somente a origem pública vai para o build. Não use o domínio de preview com a ponte de produção. Obtenha o código com `docker compose exec gateway node /app/server.mjs pair`. Cole em Infraestrutura. Vale por cinco minutos e um uso. A ponte aceita um pareamento por vez, por até seis horas, com cookie seguro e chave temporária da guia. Sair do painel encerra a conexão. Mudar de aba interna mantém a sessão.
5. Configure [fontes, pedidos do DaVinci e transferências](INGEST.md). Valide com um curta de teste. Confira a fila, o catálogo do Jellyfin e a reprodução no serviço externo. Teste repetição, indisponibilidade de um serviço e recuperação. A transferência sai diretamente do navegador para a VPS. Depois de recebida, o processamento prossegue mesmo com a guia fechada. Um pedido de download confirmado é executado inteiramente na VPS.

## Certificado e recuperação

Configure MEDIA_HOST em servers.env e copie somente a parte pública do certificado da ponte para MEDIA_STATE/public.pem após cada renovação. O painel verifica datas e domínio da cópia local. Valide também a cadeia publicada externamente.

Para a cópia opcional, instale restic e sqlite3 no host. Configure RESTIC_REPOSITORY e RESTIC_PASSWORD_FILE para um repositório cifrado independente já inicializado. Execute deploy/media/backup.sh com MEDIA_STATE e MEDIA_PATH exportados. Agende em horário de pouco uso. O script inclui mídia publicada, base da fila e arquivos auxiliares, executa restic check e grava backup-verified. A data indica verificação do repositório. Faça também cópias separadas de configurações, volumes dos provedores e segredos. Teste a restauração em pasta e máquina isoladas. O diretório de temporários não é incluído.

Para desligar, remova a rota do proxy e VITE_MEDIA_ORIGIN, publique novamente e use `docker compose --profile '*' down` preservando os volumes. Refaça as credenciais ao mudar de operador. Testes locais com `node --test deploy/media/*.test.mjs`. A validação com a VPS, proxy, provedores, certificados e volume reais permanece pendente.
