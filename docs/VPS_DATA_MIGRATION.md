# Dados na VPS

A migração foi preparada em `deploy/data-service`. Os módulos existentes continuam usando Firebase, incluindo as contas, sessões, consultas em tempo real e permissões. O serviço PostgreSQL é uma base executável para implementar os adaptadores e fazer o corte depois de validar a VPS.

## Componentes disponíveis

O Compose inicia PostgreSQL 17 e uma API Node 22 privada em `127.0.0.1:8092`. O banco não publica porta no host. O esquema preserva caminhos e IDs de documentos, organização, revisão e conteúdo JSON. As transações aceitam até 50 gravações condicionadas à revisão atual. O conflito devolve HTTP 409 e desfaz o lote inteiro. A listagem usa cursor por ID com páginas de 100 registros. A rota `/health` verifica uma consulta real no banco.

As novas coleções de distribuição são `distributionAccounts`, `distributionSites`, `distributionContents`, `distributionPublications` e `distributionMetrics`, abaixo de `organizations/{orgId}`. As operações atuais dessas coleções ainda usam o Admin SDK. As permissões, aprovações e leases de coleta devem continuar sendo verificadas no servidor durante a troca do repositório.

## Inicialização na VPS

Instale Docker com Compose, copie a pasta e crie um arquivo `.env` com permissões 600. Gere valores aleatórios próprios, por exemplo com `openssl rand -hex 32`.

```dotenv
POSTGRES_PASSWORD=SUBSTITUIR_POR_HEXADECIMAL_ALEATORIO
DATA_SIGNING_KEY=SUBSTITUIR_POR_OUTRO_SEGREDO_ALEATORIO
```

```sh
cd deploy/data-service
docker compose up --build -d
curl --fail http://127.0.0.1:8092/health
./backup.sh
./restore.sh backups/arquivo.dump hub_restore_test
```

O restore cria outro banco e recusa o banco principal `hub`. Compare a contagem e os dados antes de qualquer troca. O arquivo de backup permanece no host. Programe uma cópia criptografada para outro destino e ensaie a restauração periodicamente. Não exponha a API diretamente na Internet. O gateway deve alcançar o serviço pela rede privada ou por proxy HTTPS autenticado.

## Autorização

A API privada aceita tokens HMAC de até cinco minutos, limitados à organização, assinados com `DATA_SIGNING_KEY`. O helper `sign` fica em `token.mjs`. Apenas o backend deve emitir esses tokens após verificar a identidade e as permissões do usuário. Nenhuma chave entra no frontend. As rotas disponíveis são `GET /document?path=...`, `GET /collection?path=...&after=...` e `POST /transaction` com `{ "writes": [{ "path": "organizations/ORG/COLLECTION/ID", "revision": 0, "data": {} }] }`. Revisão zero cria e uma revisão positiva atualiza condicionalmente. O serviço não interpreta permissões de domínio ou aprova ações de agentes.

Na saída do Firebase Auth, use um provedor OIDC com issuer e audience próprios e valide a assinatura no gateway. Preserve o UID atual como identificador externo da conta, organização e vínculos de equipe. Tokens Firebase antigos não viram tokens OIDC automaticamente. Exporte contas com ferramenta oficial do Firebase Auth e trate hashes de senha conforme o importador do provedor escolhido. Quando não houver compatibilidade, use redefinição de senha. Migre login, renovação, revogação, recuperação de senha e MFA antes de remover a dependência do Firebase Auth.

## Exportação e conferência

O exportador usa Firebase Admin e Application Default Credentials no servidor. Não lê chaves do frontend. A biblioteca Firebase Admin precisa estar instalada no projeto principal. O arquivo exportado contém todos os documentos acessíveis pela credencial, inclusive segredos administrativos. Armazene-o criptografado com acesso restrito. O script percorre subcoleções inclusive sob documentos-pai ausentes.

```sh
node deploy/data-service/migrate.mjs export /CAMINHO_PRIVADO/hub.ndjson
```

Com `DATABASE_URL` apontando para o banco novo e dependências instaladas em `deploy/data-service`, execute a importação e a verificação.

```sh
node deploy/data-service/migrate.mjs import /CAMINHO_PRIVADO/hub.ndjson
node deploy/data-service/migrate.mjs verify /CAMINHO_PRIVADO/hub.ndjson
```

A importação inteira é transacional e recusa caminhos duplicados ou existentes, preservando os dados do destino. O relatório traz quantidade e SHA-256 das linhas. A verificação compara cada registro importado. O formato mantém tipos de timestamp com nanossegundos, referências, coordenadas, bytes e números não finitos. Mapas são envelopados para evitar colisão entre campos de usuário e metadados. O adaptador de domínio deverá decodificar esses tipos antes de servir os dados ao frontend. O exportador percorre listas de IDs por coleção e pode exigir divisão em organizações para bases grandes. Não substitui uma captura consistente de uma base que continua recebendo gravações.

## Sequência para o corte

1. Exercite o serviço, faça backup e restaure em uma VPS de homologação.
2. Implemente e teste os adaptadores das coleções de distribuição com leitura por organização, revisão, transações e leases. Compare os resultados com o Admin SDK.
3. Migre os demais repositórios e as consultas do frontend. Substitua `onSnapshot` por notificações SSE ou WebSocket com reconexão e isolamento por organização.
4. Migre a autenticação e as regras para políticas verificadas no backend.
5. Faça ensaio completo, registre falhas e compare contagens, valores financeiros, jornadas, arquivos e permissões.
6. Pause gravações no sistema de origem na janela de corte, exporte, importe e confira. Troque a configuração somente depois da conferência.
7. Preserve a origem em modo de leitura enquanto acompanha a operação. O retorno exige reconciliar novas gravações feitas na VPS, não apenas trocar uma URL.

PostgreSQL, disco, memória, backups e APIs externas continuam tendo limites. A VPS permite definir a capacidade e ampliar a infraestrutura, mas não elimina quotas das redes sociais nem dispensa monitoramento.

## Validação desta entrega

Testes locais cobrem integridade dos tokens e isolamento dos caminhos. Os scripts passaram na verificação sintática. A inicialização real do PostgreSQL, a exportação dos dados de produção e a restauração na futura VPS ainda precisam ser executadas no ambiente de destino. Nenhum dado foi migrado ou excluído.

### Recuperação por coleção da organização

O utilitário aceita o identificador da organização e uma coleção de primeiro nível no fim de cada comando. Execute no diretório deploy/data-service em ambiente administrativo. Use a credencial de leitura do Firebase para exportar. Para importar, aponte DATABASE_URL para um banco isolado com schema.sql aplicado.

```sh
node migrate.mjs export funis.ndjson ORG_ID funnels
node migrate.mjs import funis.ndjson ORG_ID funnels
node migrate.mjs verify funis.ndjson ORG_ID funnels
```

A exportação percorre as subcoleções, inclusive versões. Importação e conferência recusam caminhos de outras organizações ou coleções. Uma chave já existente cancela a importação inteira. Confira a contagem e o SHA-256 relatados pela importação e verificação. A verificação compara os documentos do arquivo, sem procurar registros adicionais no destino. Uma exportação com zero documentos não comprova recuperação.

Para módulos com várias coleções, repita para cada coleção relacionada durante uma janela sem gravações. A exportação não contém os arquivos apontados por URLs e não é um snapshot transacional. O backup completo do PostgreSQL continua em backup.sh e restore.sh. Mantenha os arquivos privados e fora do repositório.
