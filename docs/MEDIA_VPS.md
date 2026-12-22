# Hub Media na VPS

O catálogo local funciona sem servidor. A ponte opcional é para uso pessoal pelo proprietário, com uma sessão ativa por instalação. Ela não transfere o IndexedDB nem cria contas nos provedores.

## Instalar em ambiente isolado

Em uma máquina com Docker Compose v2, crie o acervo e um arquivo privado de configuração. Use IDs do usuário que vai ler o segredo montado. Não inclua credenciais no Vite.

```sh
cd deploy/media
export HUB_ORIGIN=https://hubcrm.hubsymples.com.br
export MEDIA_PATH=/srv/hub-media
export MEDIA_UID=$(id -u) MEDIA_GID=$(id -g)
mkdir -p "$MEDIA_PATH"/{video,audio,books,podcasts}
umask 077
cp -n servers.example servers.env
docker compose --profile '*' config --quiet
docker compose --profile '*' up -d jellyfin navidrome books
```

Use uma conta sem privilégios de root. Guarde as variáveis de inicialização em um arquivo .env privado na VPS. O Compose fornece imagens de referência. Fixe os digests validados antes de colocar em produção. Use apenas os perfis necessários (cinema, music, books). Os painéis de administração escutam em loopback. Acesse por túnel SSH, nas portas 18096, 14533 e 18081, respectivamente.

1. Cadastre as bibliotecas nos provedores. No Jellyfin selecione /media, no Navidrome /music e no Audiobookshelf /audiobooks ou /podcasts. As pastas do acervo são somente leitura. Importação e download para elas ficam a cargo do administrador.
2. Crie usuários de leitura com o menor acesso possível. Em servers.env informe ID de usuário e token do Jellyfin, usuário e senha do Navidrome e ID da biblioteca e token do Audiobookshelf. Deixe provedores ausentes em branco. Use aspas para valores com espaços ou #. Reinicie a ponte ao trocar segredos.
3. Execute `docker compose up -d --force-recreate gateway`. Publique exclusivamente 127.0.0.1:18080 atrás de HTTPS em um subdomínio irmão, por exemplo media.hubsymples.com.br. Preserve Origin, Cookie, Range e respostas 206. Desative cache, log de query strings e de cabeçalhos e aplique limite de requisições a /pair. Deixe CORS a cargo da ponte. Não exponha a porta Docker à internet.
4. Defina VITE_MEDIA_ORIGIN=https://media.hubsymples.com.br no build do Hub, sem barra final, e publique. Em Hub Media → Servidores, use o código gerado por `docker compose exec gateway node /app/server.mjs pair`. Ele vale por cinco minutos e uma utilização. A sessão de seis horas exige cookie seguro e chave da guia. Para mídia, o navegador usa cookie e autorização por faixa. Um novo pareamento substitui a sessão anterior.
5. Confira o espaço livre e o estado individual dos serviços. Teste um filme, um áudio e um livro com várias faixas. Avance para o meio do arquivo e confira a resposta 206. Encerre a sessão e confirme a recusa de novas requisições. O streaming usa os codecs nativos do navegador. Converta cópias incompatíveis antes da importação.

## Recuperação

Mantenha cópias independentes do acervo original, dos volumes de configuração e dos segredos cifrados. Pare os serviços ao copiar bancos locais. Teste a restauração numa máquina isolada. O diagnóstico da VPS de operações não cobre a biblioteca. Para desativar a ponte, remova VITE_MEDIA_ORIGIN, publique de novo, remova a rota do proxy e execute `docker compose --profile '*' down` sem remover volumes.

Os testes locais com `node --test deploy/media/server.test.mjs` validam os contratos com respostas simuladas. A validação das versões instaladas e do proxy depende da VPS.
