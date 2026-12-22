# DaVinci e engenharia operacional 17

## Uso imediato

Abra Integrações e agentes → Oportunidades em /operations?tab=observer. A aba reavalia o último retrato recebido pela central, enquanto aberta. Ela não executa IA. A caixa detecta conexões ativas em erro, reservas e despesas a partir de 80% do orçamento global ou por agente, duas falhas ou mais na semana e revisões da semana pendentes por 24 horas. Falhas e revisões usam os 50 pedidos mais recentes disponíveis. Com acesso financeiro e uma meta de margem salva no Conselho, também compara lançamentos pagos do mês com o piso de caixa. O limite de observação é o período de consultas da central, sem monitoramento autônomo em segundo plano.

O parecer permite documentar custo e prazo. Os botões de decisão não executam ações. Adiar oculta por 24 horas, Sinais atuais permite reabrir. Uma mudança relevante de evidência pode gerar outro sinal. As últimas 300 decisões ficam neste navegador por organização e usuário. Não grave credenciais ou dados pessoais nos pareceres. Pedir análise cria um rascunho em Missões com sete funções distintas e síntese do DaVinci. Revise cada atribuição, aprove as evidências e anexe-as à etapa final. Sem agente elegível, a cadeira fica para revisão humana.

Em Histórico local, proponha uma decisão para a biblioteca. Conhecimento separa cinco acervos e a seleção filtra só a visualização. A prévia do AI Memory do Akita considera toda a memória autorizada do agente selecionado. O conteúdo pessoal é local. Siga [o procedimento de publicação e revogação](../deploy/operations-gateway/HUB_16.md). Não publique dados financeiros ou sensíveis.

## Controles da execução

Os limites monetários já são aplicados no Hub em centavos de dólar, considerando reservas, teto por tarefa, agente, dia e mês. O painel de limites distingue gasto estimado do saldo. A reserva disponível não garante que o horário, acesso e provedor estejam válidos.

Para habilitar os limites adicionais na VPS, em Oportunidades → Limites por agente exporte o plano. Em deploy/operations-gateway, copie agent-limits.json para data/ dentro de uma pasta restrita e garanta leitura do arquivo pelo UID 10001. Incorpore `-f limits17.yaml` ao comando Compose do gateway e recrie o serviço com a imagem atualizada. Uma versão ou organização divergente bloqueia a inicialização. Cada agente listado recebe teto de chamadas de ferramentas MCP por tarefa, concorrência por processo e minutos de execução no Hermes dentro do limite global. Uma vaga aguarda liberação sob a mesma concessão. Execuções simultâneas em réplicas separadas exigem coordenação adicional. O limite MCP não contabiliza chamadas internas do provedor de IA. Agentes omitidos mantêm as regras globais. Para remover o último plano retire a sobreposição e recrie o gateway.

O cliente do Hub interrompe cada operação após três falhas 5xx, de rede ou 429, com espera progressiva de 15 a 120 segundos e uma única sondagem ao fim da espera. Não repete mutações automaticamente. Respostas de autorização não ativam esse mecanismo. O gateway preserva sua fila de resultados e as chaves de idempotência. Teste primeiro numa organização isolada.

## Infraestrutura opcional de homologação

Nenhum desses serviços é provisionado no navegador. Use Linux com Docker Compose v2, disco persistente, acesso administrativo privado e um provedor de sua escolha. Revise versões, limites de memória e permissões de volumes antes de baixar imagens. Não substitua o banco de produção. A preparação cria segredos locais, portanto não compartilhe a pasta secrets.

Em deploy/infrastructure:

```sh
./prepare17.sh
stack() {
  docker compose -f compose.yaml -f observe14.yaml -f observe17.yaml --profile queue --profile search "$@"
}
stack up -d db api collector metrics dashboards uptime logs traces valkey search
./diagnose17.sh
```

Aguarde a inicialização do Loki e demais serviços antes de diagnosticar. O roteiro testa os endpoints locais, uma chave efêmera no Valkey e o estado do Meilisearch. Valkey fica preparado para cache com autenticação. A fila durável existente permanece no PostgreSQL. Os serviços de busca, cache, logs e rastros ficam em redes internas. Grafana usa apenas 127.0.0.1:13000 e Uptime Kuma usa 127.0.0.1:13001. Use túnel SSH. Complete a instalação do Uptime Kuma antes de compartilhar acessos.

Depois de subir a rede de telemetria, em deploy/operations-gateway com .env e o arquivo de limites revisados:

```sh
docker compose -f compose.yaml -f limits17.yaml -f observability17.yaml up -d --build --force-recreate gateway
```

Mantenha no comando os demais arquivos opcionais já usados na instalação. Ative apenas um gateway por organização na homologação. A telemetria optativa envia duração, código de resultado categórico e operação de lista fechada ao coletor OTLP. Nenhum título, argumento, prompt, identificador de cliente ou segredo é incluído. O gateway descarta amostras excedentes em vez de bloquear tarefas. Os rastros são locais por chamada, sem propagação para fornecedores. No Grafana, confira o indicador de duração no Prometheus, o fluxo de eventos do serviço hub-gateway no Loki e o identificador de rastro correspondente no Tempo. Retenções de referência de 7 dias para métricas e logs e 48 horas para rastros. Valide o consumo real e os formatos após subir as imagens.

### Pesquisa restrita

O cliente administrativo de pesquisa usa o segredo mestre no contêiner isolado. Não exponha a chave, nem o endpoint na internet. A indexação é manual e aceita apenas IDs, títulos revisados e um tipo dentre product, project e idea, em lotes de até mil registros. A filtragem técnica não substitui a revisão humana. Não inclua informações pessoais. Exemplos para índice de teste no shell onde stack foi definida:

```sh
printf '%s' '[{"kind":"idea","id":"demo","title":"Teste de retenção"}]' | stack run --rm -T search-client node /app/search.mjs upsert sandbox
stack run --rm -T search-client node /app/search.mjs find sandbox retenção
stack run --rm -T search-client node /app/search.mjs remove sandbox idea_demo
```

A ferramenta de homologação não envia conteúdos do Hub automaticamente. Não conecte índices de teste à operação. Para voltar ao estado anterior, recrie primeiro o gateway sem as sobreposições novas, depois pare a pilha opcional preservando volumes e backups. Teste a recuperação em ambiente isolado.

### Pesquisa a partir de Conhecimento

A consulta na interface é opcional e fica desligada sem configuração. Use um índice separado por organização. Publique apenas títulos revisados pelo operador. As memórias do Akita não são indexadas por esta integração.

1. Acrescente `-f title-search17.yaml` à função stack acima antes de `--profile`, execute `stack up -d search` e confira se a porta 17700 responde exclusivamente pelo loopback da VPS.
2. Em um terminal administrativo privado, defina HUB_ORG_ID com o identificador real, confirme o índice e emita uma chave de leitura. A saída é segredo. Não a deixe em logs, commits ou mensagens.

```sh
umask 077
stack run --rm -T search-client node /app/search.mjs issue-read-key "$HUB_ORG_ID" > secrets/title-reader.json
```

3. Sirva somente POST para o caminho de pesquisa do índice exato via HTTPS. No Caddyfile abaixo, substitua INDEX pelo campo index do JSON e configure o domínio real. Limite requisições na borda, não registre corpos nem autorização, não publique nenhuma outra rota do Meilisearch. Teste que chamadas sem chave e com uma chave de outro índice sejam negadas antes de prosseguir.

```text
titles.example.com {
    @allowed {
        method POST
        path /indexes/INDEX/search
    }
    handle @allowed {
        request_body {
            max_size 4KB
        }
        reverse_proxy 127.0.0.1:17700
    }
    handle {
        respond 404
    }
}
```

4. Configure variáveis somente do servidor no Hub. HUB_TITLE_SEARCH_ENABLED deve ser true, HUB_TITLE_SEARCH_ORG deve corresponder ao identificador usado na emissão, HUB_TITLE_SEARCH_ORIGIN deve ser a origem HTTPS sem barra final e HUB_TITLE_SEARCH_KEY deve receber somente o campo key do JSON, jamais a chave mestre. A chave expira após 90 dias. Guarde o uid para revogação administrativa. A implantação aceita uma organização fixa.
5. Em Integrações e agentes → Conhecimento → Pesquisa de títulos na VPS, confira o termo, autorize e consulte. A API verifica o proprietário e a organização da sessão, limita a 15 resultados e só repassa título, tipo e identificador. Cada nova consulta requer confirmação. O teste local simula o endpoint externo. Na homologação, teste também uma conta não proprietária, consulta negada por organização diferente e revogação. Para desativar, retire a variável de ativação, publique de novo, remova o domínio do proxy e revogue a chave.
