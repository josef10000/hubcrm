# Investimentos nas Finanças Pessoais

## Cotações

Ativos podem receber um ticker da B3, quantidade e preço médio por unidade. A tela Patrimônio apresenta o valor da posição, a variação diária informada pela fonte e o resultado total em relação ao custo cadastrado. O restante do patrimônio continua podendo ser atualizado manualmente.

As cotações são solicitadas pelo servidor à brapi.dev. Elas não são em tempo real: a modalidade gratuita pode apresentar atraso (aproximadamente 30 minutos). A tela usa cache compartilhado de 30 minutos e a atualização é iniciada pelo usuário.

## Proteção da cota gratuita

- Configure `BRAPI_TOKEN` como variável de ambiente secreta no deploy do servidor; a chave nunca é enviada ao navegador.
- O servidor registra as consultas em `marketQuoteUsage/{AAAA-MM}` por transação Firestore antes da chamada externa.
- O teto global é 250 tentativas por mês UTC, abaixo das 1.000 requisições/mês anunciadas pela brapi.dev para o plano gratuito. A margem também cobre um ciclo de até 31 dias que atravesse três meses UTC: no máximo 750 tentativas. O contador inclui falhas e não reinicia por usuário.
- Quando o teto é alcançado, o servidor bloqueia novas consultas até o próximo mês. O cache compartilhado evita novas consultas para o mesmo ticker durante 30 minutos.

## Fonte

- [Planos e limite mensal da brapi.dev](https://brapi.dev/faq/)
- [Frequência/atraso das atualizações](https://brapi.dev/faq/qual-a-frequencia)
- [Exemplo oficial de consulta](https://brapi.dev/docs/examples/typescript)

## Cadastro simplificado e API v2

Use **Relatórios → Patrimônio → Adicionar patrimônio**. Para ativos da B3, busque pelo nome ou ticker e selecione um resultado. Nome, ticker, classificação e preço são preenchidos pela fonte. Informe a quantidade; o preço médio de compra e os demais detalhes são opcionais. Sem custo informado, a cotação do cadastro é uma referência estimada e a interface não a apresenta como lucro histórico.

Operação oficial de cotação: `GET /api/v2/stocks/quote?symbols=...`. O autocomplete usa um catálogo local separado, sem chamadas à brapi ao digitar. O frontend solicita vários símbolos de uma vez ao Hub. No plano gratuito, o servidor divide os ativos em consultas individuais, conforme o limite oficial de um símbolo por requisição autenticada. `BRAPI_BATCH_SIZE=1` é o padrão; somente configure um lote maior se o seu plano permitir. A chave é enviada exclusivamente no header `Authorization: Bearer` pelo servidor. `BRAPI_API_KEY` continua como fallback temporário de instalações antigas; novas configurações usam `BRAPI_TOKEN`.

A identificação vem do catálogo público Lummios (1.172 ações e FIIs, versão 2026-10-26, CC BY 4.0), incluído no aplicativo com atribuição. As sugestões são filtradas localmente pelo início do ticker ou nome desde a primeira letra. Ativos fora do catálogo podem ser consultados por ticker. A seleção de um ativo ou o botão de atualização dispara a consulta de cotação. Cotações mantêm cache de 30 minutos. O servidor interpreta 401/403/404, campos nulos e `Retry-After` no 429, preserva uma pausa compartilhada e não faz repetição automática. Um preço nulo não vira zero nem sobrescreve o patrimônio. A variação diária nula fica indisponível; não é apresentada como zero nem como uma variação antiga na cotação nova.

Contrato conferido em 30/11/2026 com `https://brapi.dev/llms.txt`, `https://brapi.dev/openapi.json` e o dicionário oficial. Esses documentos passaram a informar 1.000 consultas/mês no plano gratuito; por isso o teto antigo foi reduzido. O limite protege o consumo feito pelo Hub; usos da mesma chave fora dele são independentes.

O catálogo é uma adaptação de ticker, nome e classe do [Universo de ativos da Lummios](https://developers.lummios.com.br/dados-abertos.html), versão 2026-10-26, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). A lista incluída é um snapshot; a consulta de cotação confirma a disponibilidade atual do ticker. Atualizar o catálogo em uma nova versão do app não consome a chave brapi.
