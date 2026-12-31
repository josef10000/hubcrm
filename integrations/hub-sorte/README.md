# Hub Sorte

Portal independente de resultados das dez modalidades numéricas implementadas. A publicação da Vercel usa Next.js e dados da CAIXA. A raiz do projeto é `integrations/hub-sorte`. O Hub Central lê `/api/resumo` em sua área de proprietário. O portal público funciona independentemente do painel.

## Desenvolvimento

Node 24 ou superior. Execute neste diretório.

```sh
npm ci
npm run check
npm run build
npm start -- -p 3012
```

Em outro terminal use `npm run smoke` e `npx tsx tests/offline.ts`. Configure CHROMIUM_PATH para o executável do Chromium e TEST_URL para outro servidor.

## Dados

`python3 scripts/history.py` importa as planilhas e os resultados mais recentes do serviço oficial. Confira o código de saída, execute os testes e versione data/*.gz. Cada pacote guarda o hash da planilha, os registros normalizados e a resposta mais recente. As ausências na fonte são indicadas pelo painel. A Federal tem lacunas de 5367 a 5375 e 5490 a 5498. A conferência de bilhetes cobre somente os cinco prêmios principais. Super Sete aceita jogos simples.

Na Vercel o portal consulta a API com revalidação de dez minutos e usa o acervo se ela falhar. Entre importações consulta também até quinze resultados intermediários por modalidade. Use LIVE_CAIXA=true para habilitar em desenvolvimento. A API JSON pública inclui /v1/results/latest, /v1/status, /v1/calendar e /v1/{modalidade}/latest, history, statistics e draws/{numero}. Valores monetários em centavos. CSV em /api/arquivo/{modalidade} e quadro incorporável em /widget/{modalidade}.

Jogos e avisos são locais. O service worker preserva a página inicial, o conferidor e páginas visitadas. Avisos são verificados ao abrir, voltar à aba ou a cada quinze minutos com ela ativa. Não há envio remoto de bilhetes, apostas, publicidade, analytics pago ou push em segundo plano.

O protótipo de Worker, D1 e integrações em apps/worker, migrations e docs é opcional e não está em produção. O portal utiliza arquivos versionados e cache da Vercel para permanecer no plano gratuito pessoal.

A rotina diária no GitHub Actions confere o último concurso e importa sequencialmente as novidades em JSON dos serviços oficiais servicebus2 e servicebus3. Se faltar um concurso, houver divergência ou a validação falhar, o lote não é publicado. Para atualizar localmente use `npx tsx scripts/update.ts`. O hash dos pacotes incrementais cobre as linhas normalizadas. A importação completa das planilhas continua disponível para reconstrução.

Se os serviços da CAIXA estiverem indisponíveis na rotina diária, o importador consulta a API pública Guidi, aplica as mesmas verificações e identifica a origem secundária. O histórico anterior permanece preservado no Git.

Quando os dois serviços oficiais e a API Guidi falham, o agendador usa somente arquivos de dados do projeto [loterias.json](https://github.com/eitchtee/loterias.json), com licença MIT em docs/loterias-json-LICENSE.txt. Exige coincidência com o último concurso disponível e continuidade da série. Nesse modo o rateio, a estimativa e o mês complementar do Dia de Sorte ficam pendentes até a reconciliação. O agendamento diário é às 08h37 UTC e está sujeito à disponibilidade do GitHub Actions.

## Abertura

A composição Sorte fica no estúdio Remotion compartilhado do Hub. Dentro de scripts/brand-motion, execute npm ci e node compile-sorte.mjs para atualizar a animação. Só o CSS compilado segue para o app. O trevo gira por 2,2 segundos e sai em 360 ms após o giro e a hidratação do HTML. A abertura aceita toque ou tecla para pular, com saída de segurança se o JavaScript falhar. O modo de movimento reduzido pula a abertura. Para testar, use TEST_URL=http://localhost:3012 npx tsx tests/opening.ts com o servidor de produção em execução.
