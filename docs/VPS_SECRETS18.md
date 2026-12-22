# Ponte da VPS para Hub Secrets

Use a ponte quando o cliente de IA aceitar um servidor personalizado no formato OpenAI ou Anthropic. Quem já usa [o contrato do Hub](./PROVIDERS18.md) pode chamar a API diretamente por HTTPS.

A ponte traduz pedidos de texto e transmite a chave virtual ao Hub Central. O Hub verifica as permissões e acessa o provedor. A ponte não precisa da chave principal, de acesso ao banco ou da chave de criptografia do cofre.

## Implantar pelo painel da VPS

1. No gerenciador de contêineres, crie uma aplicação Docker Compose a partir deste repositório, preferencialmente com referência fixa ao commit revisado. Escolha `deploy/secrets18/compose.yaml`, com diretório de trabalho `deploy/secrets18`. O painel precisa aceitar compilação por Dockerfile.
2. Nas variáveis do serviço, preencha `HUB_URL` com `https://hubcrm.hubsymples.com.br` sem barra final e `HUB_ORG_ID` com o identificador real da organização. Use o identificador da organização do Hub, não seu nome de exibição. Não cadastre tokens nessas duas variáveis.
3. Implante sem domínio público. O Compose vincula a porta 8188 ao endereço local da VPS. O contêiner roda sem privilégios e precisa de saída HTTPS até o Hub. Use Docker atualizado e mantenha a porta fechada no firewall externo.
4. Verifique a saúde do contêiner no painel. `GET /health` testa somente o processo local. Para testar a integração, autorize a consulta de modelos, emita uma chave virtual e consulte os modelos pelo cliente. Confira o histórico no Hub.
5. Se o painel não oferecer implantação Compose, mantenha o contrato HTTPS direto até preparar um serviço compatível.

## Conectar um cliente

| Configuração do cliente | Valor na mesma VPS, fora de contêineres |
| --- | --- |
| Base compatível com OpenAI | `http://127.0.0.1:8188/v1` |
| Base compatível com Anthropic | `http://127.0.0.1:8188` |
| Chave de API | Chave virtual individual, como segredo do cliente |
| Modelo | Nome exato permitido pelo [conector](./PROVIDERS18.md) |

Se o cliente estiver em outro contêiner na mesma máquina, conecte ambos a uma rede Docker privada dedicada pelo painel. Troque `127.0.0.1` pelo nome `hub-bridge`. Não envie a chave por HTTP em rede externa. Para uso remoto, prefira o contrato direto do Hub em HTTPS. Desative logs de cabeçalhos e conteúdo no cliente e em proxies.

Em Hermes, OpenCode ou clientes do Claude, use apenas perfis de texto que aceitem a base personalizada e permitam desligar ferramentas, imagens e recursos adicionais. A ponte atende `GET /v1/models`, `POST /v1/chat/completions` e `POST /v1/messages` com um único cabeçalho `Authorization: Bearer …` ou `x-api-key`. Não suporta integralmente Claude Code, execução de código, arquivos, chamadas de ferramentas ou a API Responses. O modo de eventos SSE entrega a resposta depois de recebê-la por completo. Parâmetros opcionais de amostragem não são repassados. Limites locais de 64 KiB por solicitação e oito pedidos simultâneos.

## Quando algo falhar

- **401 ou 403** — Confira validade, permissões, vínculo com a organização e bloqueios do Hub. Não cole a chave em chamados.
- **400 ou 415** — Confira formato JSON, modelo, texto e sequência de mensagens. Desative ferramentas no cliente.
- **429** — Verifique concorrência, limites e orçamento. Confira o histórico antes de repetir.
- **502 ou 503** — Verifique o Hub e o provedor. Uma falha de comunicação não garante que o provedor deixou de cobrar.

Em caso de suspeita, revogue a chave virtual no [Hub Secrets](./HUB_SECRETS.md), interrompa o cliente e confira o histórico. Se a credencial original tiver sido exposta, revogue-a também na origem. A troca de provedor, o acesso ao repositório privado e a primeira implantação precisam de configuração própria no painel de hospedagem.
