# Homologação da infraestrutura do Hub

Este ambiente reutiliza a API, o esquema de documentos, o codec de tipos e o migrador de [VPS_DATA_MIGRATION.md](VPS_DATA_MIGRATION.md). O projeto Docker `hub-staging` tem um volume próprio. O Firebase e o D1 continuam em operação. Nenhum dado é migrado ao iniciar os serviços.

## Subir um ambiente de teste

Use Linux com Docker Compose v2, OpenSSL, Node 22 e npm. Reserve o nome do projeto e a porta local 18092. Evite alterar o nome entre execuções. Opcionalmente, exporte `COMPOSE_PROJECT_NAME` e `HUB_STAGING_PORT` antes de começar.

```sh
cd deploy/infrastructure
./prepare.sh
docker compose up --build -d --wait
./health.sh
```

Em redes onde o construtor Docker não consegue validar o certificado do npm, instale a autoridade certificadora confiável ou use a opção abaixo. Ela resolve as dependências no host pelo mesmo lockfile, mantendo a validação TLS.

```sh
./build-offline.sh
docker compose up --no-build -d --wait
```

O PostgreSQL 17 fica na rede interna sem porta publicada. A API aceita conexões em loopback e usa `hub_app`. A fila usa `hub_worker`. Nenhuma das funções tem acesso de administração. Os arquivos em `secrets/` são montados individualmente, com diretório de origem em modo 0700. Guarde cópia criptografada fora da máquina. Para rotacionar, altere as credenciais no PostgreSQL e nos arquivos antes de recriar os processos. Scripts de inicialização só rodam na criação do volume. Se falharem, consulte `docker compose logs db` e corrija a causa antes de usar outro volume de homologação.

## Ensaio sem credenciais de produção

```sh
npm ci --prefix ../data-service --omit=dev --ignore-scripts
node --test validate.test.mjs
HUB_ALLOW_FIXTURES=yes ./smoke.sh
HUB_ALLOW_FIXTURES=yes ./rehearse.sh
```

O primeiro script grava tarefas e cache sintéticos em organizações aleatórias e testa concorrência, isolamento, reserva, expiração, cancelamento e novas tentativas. O segundo cria um documento de produto e uma função temporária com leitura e inserção, importa e confere o conteúdo e o SHA-256. A função é removida ao fim. Use somente uma instância descartável. No ensaio local com Docker, os testes passaram, a API confirmou saúde e o banco restaurado teve um documento, dois trabalhos e uma importação.

## Contrato do worker

Importe `postgresStore(pool, orgId)` de `postgres.mjs` no processo de confiança com um pool de `pg` e o segredo de worker. Derive a organização da autenticação no servidor. O adaptador define o escopo na transação. RLS protege contra consultas sem filtro, mas a credencial do worker pode selecionar outros escopos e nunca deve ir ao cliente ou ao agente.

- Use `enqueue(kind, dedupe, payload, at)` com identificador estável. A mesma chave com conteúdo diferente devolve `null`.
- `claim()` reserva por dois minutos. Renove antes do vencimento com `renew(job_id, lease_id)`. Interrompa a ação ao perder a reserva.
- Confirme com `finish(job_id, lease_id, result)` usando `done`, `retry` ou `failed`. O limite é de cinco tentativas. Use `cancel(job_id)` quando necessário. Repasse a chave de idempotência aos serviços externos e reconcilie efeitos de resultado incerto antes de repetir.
- `cache(key, value, segundos)` e `cached(key)` oferecem cache por organização até 24 horas. Valores expirados deixam de ser retornados e são removidos na próxima gravação.
- Antes de ativar esse consumidor, desligue o consumidor antigo para o mesmo fluxo. A fila atual do Hub permanece a fonte operacional até a troca controlada.

## Migração por módulo e retorno

1. Escolha a organização e a coleção. Congele gravações do módulo e faça backup da origem. Execute a exportação de `../data-service/migrate.mjs` segundo o guia de migração.
2. Execute `node validate.mjs firestore arquivo.ndjson ORGANIZACAO COLECAO`. A validação rejeita conteúdo vazio, tipos inválidos, IDs duplicados e caminhos de outras organizações. Compare contagem e hash aos registros de exportação. Separe arquivos grandes por coleção, pois a validação mantém as chaves em memória.
3. Para eventos brutos D1, use `node validate.mjs journey_events eventos.ndjson ORGANIZACAO` com uma linha JSON por registro. Esta etapa verifica apenas o formato e escopo dos eventos. Ainda será necessário migrar e conferir agregados, quotas, sessões e regras de retenção antes de desativar o D1.
4. Importe e verifique uma cópia em homologação com o migrador existente. Confira contagens, campos, permissões, referências, arquivos externos e latência. Valide a autenticação e a atualização em tempo real separadamente. Nunca aponte o frontend diretamente para o banco.
5. Só então autorize a virada do módulo com um escritor ativo por vez. Se houver divergência, pause novas escritas, reconcilie o delta pós-virada e retome a origem. Preserve os backups.

## Backups e monitoramento

```sh
arquivo=$(./backup.sh)
./restore.sh "$arquivo" hub_restore_ensaio
./health.sh
```

O dump exclui valores de cache. O checksum detecta corrupção acidental. A restauração exige um nome novo com prefixo `hub_restore_` e usa transação única. Restaure apenas arquivos de origem confiável. Em outro servidor, primeiro provisione os papéis pelo Compose. Antes de promover uma cópia, confira as contagens e os dados, e reconcilie tarefas pendentes com os provedores para evitar reenvios.

Exemplo para o crontab do operador após instalar o serviço, com caminho absoluto ajustado e alerta de erros configurado.

```cron
15 3 * * * /opt/hub/deploy/infrastructure/backup.sh
```

Configure criptografia, transporte externo, retenção e ensaios de restauração periódicos antes de usar dados reais. Os dumps locais não incluem imagens do Storage, configurações de agentes nem diretórios do AI Memory.

O diagnóstico local exibe estado dos contêineres, CPU, memória, disco, latência da API, conexões, tamanho do banco, última importação, filas e checksum do último dump. Acompanhe falhas e reservas vencidas. Métricas da VPS e integrações externas precisam de telemetria real. Não exponha o socket Docker pela web.

## Vetores opcionais

Para testar pgvector, inicie um projeto com volume novo e uma imagem PostgreSQL 17 que inclua a extensão, fixada por digest em `HUB_DB_IMAGE`. Execute `docker compose exec -T db psql -X -v ON_ERROR_STOP=1 -U postgres -d hub < vector.sql`. O índice usa distância cosseno e 384 dimensões. Verifique a dimensão do modelo, a necessidade do índice e as permissões antes de conceder acesso. O PostgreSQL padrão dispensa essa extensão. Não duplique o índice do AI Memory.
