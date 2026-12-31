# Hub Sorte · prévia interna

Portal independente da Hub Symples. Projeto incremental, sem coleta de apostas, anúncios, cadastros ou vínculo oficial com a CAIXA. Acervo inicial parcial. O portal funciona sem VPS, IA e Hub Central. A ativação pública e a coleta remota começam desligadas.

## Executar localmente

Use Node 24, npm e o diretório raiz. O monorepositório compartilha uma instalação para as duas aplicações. A primeira execução baixa dependências.

```sh
npm ci
npm run migrate
npm run api
```

Em outro terminal, rode `npm run dev` para abrir o site em http://localhost:3000. A API local atende em http://127.0.0.1:8787/v1. Um banco novo mostra o estado indisponível. Para o modo de produção local, inicie a API antes de executar `npm run build && npm start`.

### Importação inicial local

Guarde respostas JSON originais revisadas em uma pasta fora do repositório. Obtenha autorização de uso antes de automatizar ou redistribuir. Com o servidor local parado, repita o procedimento para cada modalidade, usando os arquivos correspondentes.

```sh
npx tsx scripts/import.ts mega-sena /caminho/mega/*.json
npx wrangler d1 execute DB --local --file=.wrangler/mega-sena.sql
```

O importador aceita mega-sena, lotofacil e quina. Cada arquivo deve conter um concurso. Ele gera uma carga inicial idempotente, ignora concursos já existentes e preserva originais em .wrangler/archive pelo hash. A carga local dispensa R2 e não simula execuções do cron. Para revisar correções use o sincronizador. Os dados reais e suas cópias locais estão fora do Git. Não promova a base de demonstração.

### Qualidade

```sh
npm run check
npm run build
npm run bundle
npm run smoke
```

O primeiro comando verifica a formatação, os tipos e os testes em SQLite. O terceiro empacota o Worker sem publicar. O teste de navegador exige o site ativo, Chromium em /usr/bin/chromium ou CHROMIUM_PATH e os três jogos importados. O GitHub Actions verifica o código e os dois builds. O teste de navegador é local. Consulte docs/openapi.yaml e docs/operacao.md.

## Escopo e limites

- Mega-Sena, Lotofácil e Quina têm regras de aposta, consulta de resultados, rateio, pesquisa por concurso, calendário, frequência e conferência local. A calculadora cobre a faixa principal. As frequências refletem somente o acervo disponível.
- O calendário mostra a próxima data divulgada por modalidade. A data prevista não confirma que o próximo sorteio ocorreu.
- O inventário das outras sete modalidades, a carga histórica integral, a comparação de combinações em vários concursos, o CSV licenciado, os gráficos financeiros, o editorial, a integração real com o Hub e os anúncios seguem pendentes. Super Sete não devolveu resultado utilizável no teste inicial. Dupla Sena, Timemania, Dia de Sorte, +Milionária, Federal e Lotomania exigem regras próprias. Não aplicar a essas modalidades o validador atual.
- Antes de abrir ao público, concluir a revisão de fontes e direitos, termos e privacidade, política de jogo responsável, contato, orçamento, desempenho, backups e restauração. A publicação de publicidade e qualquer operação comercial exigem avaliação separada.
