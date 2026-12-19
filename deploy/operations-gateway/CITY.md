# Cidade Hub 7.0 · Gateway opcional

Sem `HUB_CITY_TOKEN`, o gateway não abre rotas da cidade. O navegador continua usando as observações locais. Use Node 22.13 ou superior com SQLite nativo, `npm ci --ignore-scripts` no diretório do gateway e `npm test`. A imagem Docker instala a dependência WebSocket pelo lockfile.

## Ativação

1. Configure o pareamento normal de uma organização por gateway. Aponte `HUB_URL` para a origem HTTPS exata do Hub. Configure o proxy TLS para permitir upgrade WebSocket. Não exponha a porta interna diretamente na internet.
2. Gere um segredo aleatório exclusivo de 32 a 128 caracteres alfanuméricos, hífen ou sublinhado. Configure `HUB_CITY_TOKEN` na VPS e no servidor do Hub. Configure o mesmo `HUB_ORG_ID` nos dois e `HUB_CITY_URL` no servidor do Hub com a origem HTTPS pública do gateway, sem caminho. Nunca use prefixo VITE para esses valores.
3. Recrie o contêiner com volume persistente de dados e publique o Hub. Confirme que a origem da VPS consta na política `connect-src` para WSS. Faça backup consistente dos bancos SQLite incluindo o WAL, ou pare o serviço antes de copiar o volume. Rotacione o segredo nas duas pontas.
4. Teste com um operador proprietário, sem privacidade ativada. Ao revogar acesso, as conexões existentes expiram em até cinco minutos. Reinicie o gateway para encerrar todas imediatamente.

## Contrato para serviços autorizados

As chamadas HTTP recebem `Authorization: Bearer <HUB_CITY_TOKEN>` e `?orgId=<HUB_ORG_ID>`. Oculte cabeçalhos de autenticação e subprotocolos dos logs. A credencial só deve existir em servidores confiáveis.

- `POST /city` recebe JSON com `snapshot`, `events` ou ambos. Limite de 65.000 bytes e 100 eventos por lote. A confirmação inclui `cursor`, horário de servidor em milissegundos e número de mudanças. Reenvios usam os mesmos identificadores.
- `GET /city?orgId=...&after=0` retorna `orgId`, `serverTime`, `cursor`, `more`, `events` e `days`. Repetir com `after` igual ao último cursor enquanto `more` for verdadeiro. Cada página contém até 100 eventos. Histórico limitado aos últimos 50 mil eventos e 1.095 dias observados. O maior nível e a maior contagem de metas do mesmo dia são preservados. As vendas refletem a última medição informada.
- `POST /city/ticket` fornece um passe de leitura de uso único, válido por 45 segundos. Só o servidor do Hub pode solicitá-lo após validar o proprietário. No navegador, abrir `wss://<origem>/city?orgId=...&after=0` com subprotocolos `city.v1` e `ticket.<passe>`. A conexão é somente leitura e valida a origem do Hub. Ao desconectar, obtenha novo passe e retome pelo cursor. Conexões frias recebem até 2 mil eventos recentes, com dias no fim da sequência. O servidor envia as mudanças e encerra a sessão em 5 minutos.

Exemplo de publicação de uma observação por um serviço de produtos confiável, com data ilustrativa.

```json
{
  "snapshot": {"day":"2026-12-17","products":18,"level":2,"goals":1,"sales":5},
  "events":[{"id":"build:abc:3","kind":"construction","productId":"offer:abc","stage":3}]
}
```

A data de observação segue Brasília. `at` opcional indica o instante do evento em milissegundos Unix. Use IDs opacos e estáveis, jamais textos de conversas, dados de clientes, valores ou instruções. Os produtos aceitam prefixos `offer:`, `physical:` e `blog:`. Estágios de construção vão de 0 a 6. Outros tipos aceitos são `sale`, `launch`, `goal`, `received`, `shipped` e `record`. Eventos de missão exigem `agentId`.

No ciclo do Hermes, o gateway registra automaticamente `mission_start`, `mission_done` ou `mission_error` por execução e tentativa. São observações do executor, independentes do aceite comercial. Elas não executam ferramentas nem atualizam tarefas. O Hub envia totais na leitura do painel. Com o pareamento ativo, o token configurado e a operação sem pausa, o gateway também solicita um resumo por hora com o navegador fechado. Para registrar ocorrências comerciais individuais sem o painel aberto, conecte os produtores de eventos ou um coletor autorizado a `POST /city`. O servidor não inventa atividades em períodos sem dados.
