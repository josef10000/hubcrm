# Hub Media · envio, aquisição e processamento

O provedor da VPS é livre. O exemplo usa o Storage Box da Hetzner montado na VPS. O gateway lê e grava nessa montagem. Os servidores de reprodução recebem apenas suas respectivas bibliotecas em modo de leitura. Veja [configuração do ambiente](MEDIA_VPS.md).

## Antes de ativar

1. Reserve um diretório local privado na VPS para `MEDIA_STATE`, montado em `/state`. O usuário do gateway deve poder gravá-lo. Use uma única instância do gateway, Node 22.13 ou superior e ffprobe atualizado. O Compose constrói a imagem.
2. Confira a montagem de `MEDIA_PATH` antes de subir o gateway. O gateway confirma o marcador `.hub-storage` com o texto `hub-media` na raiz dessa montagem antes de iniciar uma transferência. O usuário deve conseguir criar arquivos, renomear e mover arquivos dentro do mesmo volume. Mantenha `hub-incoming`, `video`, `audio` e `books` na mesma montagem, sem links simbólicos ou outros gravadores simultâneos. Monte apenas as três últimas pastas nos respectivos indexadores. Garanta acesso de leitura dos serviços aos arquivos publicados. Teste permissões com um arquivo curto.
3. No proxy HTTPS, preserve o streaming do corpo de requisições, desative o armazenamento temporário em disco do proxy e configure tamanho e prazos para arquivos grandes. O limite do gateway é de 50 GiB por arquivo por padrão, ajustável em bytes via `MEDIA_MAX_BYTES`. Evite registrar query strings, nomes de arquivos e cabeçalhos de sessão.
4. Valide os privilégios de atualização de biblioteca. O Jellyfin requer `JELLY_ADMIN_TOKEN` para solicitar a varredura. O usuário Navidrome precisa de permissão para iniciar a varredura. Para Audiobookshelf, confira o token e a biblioteca. Guarde essas credenciais apenas no servidor.

## Pedido de filme

O DaVinci encaminha uma proposta para revisão. Em **Hub Media → Processamento**, pesquise o título, confira o ano e confirme **Baixar e catalogar**. O fluxo de busca e confirmação funciona sem IA, desde que a ponte esteja pareada. O navegador envia o identificador do filme. A VPS busca o arquivo diretamente, mesmo depois de fechar o navegador.

Configure um catálogo privado em `MEDIA_STATE/sources.json`. Na ausência do arquivo, a busca retorna uma lista vazia. Substitua o domínio fictício por um servidor de distribuição configurado por você.

```json
{
  "origins": ["https://catalogo.example.org"],
  "items": [
    {
      "id": "curta-2026",
      "title": "Meu curta",
      "year": 2026,
      "url": "https://catalogo.example.org/filmes/meu-curta.mp4"
    }
  ]
}
```

- O catálogo pode ser gerado por outra integração que publique o arquivo por substituição atômica. Limite de 4 MiB. Cada ID deve ser único e estável, com até 96 letras ASCII, números, hífens ou sublinhados. O ano é opcional. Recomenda-se adicionar `sha256` com 64 dígitos hexadecimais minúsculos calculados sobre o arquivo original.
- O gateway devolve no máximo 50 correspondências com ID, título e ano. Ele verifica se a fonte selecionada mudou entre a entrada na fila e a transferência. Proteja o catálogo com permissões locais restritas.
- São aceitos links HTTPS diretos para arquivos em origens autorizadas, porta 443, IPv4 público e sem redirecionamentos. O servidor da fonte precisa responder HTTP 200. Links de páginas de streaming não funcionam. A pesquisa consulta somente o catálogo privado.
- A VPS organiza o filme em `video/Meu curta (2026)/Meu curta (2026).mp4`. O arquivo pode ser consultado no Jellyfin depois da indexação.

## Envio direto

Em **Acervo**, escolha o serviço e envie os arquivos ou a pasta. Mantenha a guia aberta até o fim da transferência local. Cada arquivo é transmitido separadamente para o gateway, com até oito níveis de subpastas. O trabalho prossegue na VPS após o recebimento. Envios interrompidos precisam ser reenviados.

Vídeos aceitos incluem MP4, MKV, WebM, MOV, AVI e M4V. Áudios e audiolivros aceitos incluem MP3, AAC, WAV, OGG, Opus, FLAC, M4A e M4B. O ffprobe verifica a presença da faixa esperada e coleta informações de codec, duração e legenda incorporada. Capas e sinopses dependem da configuração dos serviços de biblioteca. Não há conversão automática.

## Operação e recuperação

- O processo aceita um upload de cada vez e trabalha em série, com até 100 tarefas aguardando. O painel mostra até 200 tarefas. A fila em `/state/ingest.sqlite` registra estados, nomes e hashes de conteúdo. Inclua o banco e o catálogo no backup privado, com o gateway parado.
- O gateway compara o SHA-256 com arquivos publicados pela fila que ainda estão presentes e têm o tamanho esperado. O índice não cobre o acervo anterior, mudanças externas ou cópias recodificadas. Não substitui um arquivo de destino existente.
- Se o download falhar, reenvie a tarefa pela fila. Downloads reiniciam do começo. Quando a fonte muda, faça uma nova busca. A fila recupera trabalhos de processamento após reinício.
- **Arquivo salvo** com falha de atualização significa que o arquivo já está no acervo. Corrija a permissão ou disponibilidade do serviço e tente novamente. O gateway repete somente o pedido de varredura. A conclusão indica que o serviço aceitou a solicitação, e a indexação ainda pode demorar.
- Arquivos em análise com falhas ficam em `hub-incoming/<id>.part` para revisão. Confira o espaço disponível e retire manualmente os resíduos que decidir descartar com o gateway parado. Não altere arquivos de tarefas em andamento.

Para testar localmente, execute `node --test deploy/media/ingest.test.mjs`. O teste de áudio real exige ffprobe no PATH. As fontes e a atualização de biblioteca são simuladas nos testes.
