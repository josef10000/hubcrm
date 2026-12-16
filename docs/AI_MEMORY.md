# Memória de referência do DaVinci

Adaptador opcional para [AI Memory v3.7.5](https://github.com/akitaonrails/ai-memory/tree/v3.7.5). A memória fica desabilitada por padrão. Cada execução direta do proprietário pode ler uma seleção persistente do Segundo Cérebro. O histórico de vendas e as finanças continuam nos sistemas de origem.

## Limites e permissões

- A importação manual substitui a página `hub/approved.md` via MCP `memory_write_page`. Cada combinação de organização, proprietário e agente de Operações gera um projeto distinto no workspace `hub`.
- O gateway lê a página pela API HTTP autenticada, confere o escopo, descarta itens vencidos e fornece referências ao Hermes. O contexto fica limitado a 16 KB e 100 itens. Se a consulta falhar, a tarefa prossegue sem as referências e o gateway registra `memory_unavailable`.
- Só há leitura para solicitações diretas de origem `hub` de agentes permitidos, em gateway com terminal de programação desativado. Mensagens, subtarefas delegadas e conversas externas não recebem memória. Nenhuma ferramenta de gravação é oferecida ao modelo.
- O operador deve revisar o conteúdo antes de importar. As verificações de termos sensíveis são auxiliares. O provedor do modelo receberá o texto aprovado. Evite dados pessoais, credenciais e detalhes financeiros. Desative o uso para agentes que não possam transmitir informações ao modelo.
- As alterações no navegador não revogam uma exportação antiga. Para revogar, interrompa as execuções, desabilite o agente na lista e reimporte o mesmo escopo com `memories` vazio. A página anterior pode permanecer em versões Git e backups, sujeitos à política de retenção.

## Ativação na VPS

Em `deploy/operations-gateway`, use o arquivo complementar `ai-memory.compose.yaml`. Ele mantém a porta interna na rede privada e persiste os dados em volume. Prepare o arquivo de ambiente habitual do gateway. Injete `HUB_MEMORY_ADMIN_TOKEN` por cofre externo no processo Compose, jamais no arquivo .env do gateway. Use uma chave aleatória forte e independente. Durante o provisionamento, defina `HUB_MEMORY_READ_TOKEN` com valor provisório inválido e deixe `HUB_MEMORY_ENABLED=false`.

```sh
docker compose -f compose.yaml -f ai-memory.compose.yaml up -d ai-memory
docker compose -f compose.yaml -f ai-memory.compose.yaml exec ai-memory ai-memory healthcheck
```

No serviço AI Memory, configure `[auth].token_pepper` e as contas de leitura e escrita conforme a [documentação de instalação](https://github.com/akitaonrails/ai-memory/blob/v3.7.5/docs/install.md). Guarde o pepper separado do banco. A primeira importação deve ocorrer em instância dedicada e privada, antes de habilitar acesso ao gateway. Com o projeto retornado pela importação, no contêiner administrativo use:

```sh
ai-memory project access --workspace hub --project "$PROJECT" --mode restricted
ai-memory user grant --workspace hub --project "$PROJECT" --user leitor --level read
ai-memory api-key add --username leitor --label hub-gateway
```

Não compartilhe credenciais entre organizações. Restrinja a conta de escrita do operador aos projetos necessários. Configure o gateway com a chave de leitura em `HUB_MEMORY_READ_TOKEN`, a lista de IDs exatos separados por vírgulas em `HUB_MEMORY_AGENTS` e `HUB_MEMORY_ENABLED=true`. Recrie o serviço gateway usando os mesmos dois arquivos. A chave de administração e a de escrita ficam fora do gateway.

## Importação

Exporte a seleção aprovada no Segundo Cérebro. Execute em processo administrativo isolado com Node 22 e acesso privado à instância. Defina `HUB_MEMORY_URL` com a origem HTTPS ou use `http://ai-memory:49374` na rede privada. Injete `HUB_MEMORY_WRITE_TOKEN` nesse processo pelo cofre. Confira a identidade e o agente independentemente do conteúdo do arquivo.

```sh
node ai-memory.mjs "$ORG_ID" "$OWNER_UID" "$AGENT_ID" < selecao-revisada.json
```

## Recuperação

Execute o backup autenticado com a CLI do AI Memory e armazenamento restrito. Copie o resultado para fora do volume, cifre e verifique a integridade. Teste a restauração em ambiente isolado, sem processo AI Memory ativo, com destino novo. Nunca sobrescreva a instância de produção durante o teste.

```sh
umask 077
ai-memory backup --to /data/backup-hub.tar.gz
sha256sum /data/backup-hub.tar.gz > /data/backup-hub.sha256
sha256sum -c /data/backup-hub.sha256
ai-memory restore --data-dir /data-validacao --from /data/backup-hub.tar.gz
```

Guarde as credenciais, o pepper e as configurações externas em cofre à parte. O arquivo de backup nativo cobre wiki e banco, excluindo logs, modelos e transcrições brutas. Confira os projetos restaurados e as permissões antes de trocar o volume.

## Validação

Execute `node --test test/*.test.mjs`. A validação local adicional usou o binário Linux x86_64 3.7.5 verificado por SHA-256, dados fictícios e servidor de loopback autenticado. Testou escrita MCP, leitura HTTP, resposta 401 sem chave, backup e restauração em pasta vazia. O Compose foi validado com `config --quiet`. A implantação em rede privada, contas restritas e chamadas ao modelo dependem do ambiente de destino.
