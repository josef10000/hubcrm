# Matriz de homologação fiscal

**Nenhum cálculo está homologado para transmissão, pagamento ou decisão automática.** A referência temporal da simulação é 2026. Fora dela os dados são comparativos históricos. Não há verificação automática do enquadramento, da atividade ou da localidade do usuário.

| Função | Evidência consultada | Alcance do teste e ressalvas |
|---|---|---|
| Simples | [Câmara, LC 123, art. 18 §1º-A e anexos I a V](https://www2.camara.leg.br/legin/fed/leicom/2006/leicomplementar-123-14-dezembro-2006-548099-normaatualizada-pl.html) | Seis faixas por anexo. Testes de fronteira em centavos. A estimativa usa alíquota efetiva bruta. Não calcula partilha, isenções, exportação, sublimites ou CPP fora do DAS. Não seleciona anexo pelo Fator R. |
| Caso de referência | [Receita, Perguntas e Respostas, questão 5.3](https://www8.receita.fazenda.gov.br/SimplesNacional/Arquivos/manual/PerguntaoSN.pdf) | Comércio no mercado interno, anexo I, julho de 2026, sem substituição tributária. RBT12 de R$ 220.000 e receita de R$ 25.000. A alíquota de 4,60% gera R$ 1.150. Teste independente do código. |
| MEI geral | [Receita, perguntas MEI, 1.2](https://www8.receita.fazenda.gov.br/SimplesNacional/Arquivos/manual/PerguntaoMEI.pdf) | R$ 81.000 em ano completo ou R$ 6.750 por mês desde a abertura. Sinaliza excesso e a faixa de 20%. O enquadramento depende de conferência. Não abrange transportador autônomo de cargas. |
| IRPJ e CSLL | [Lei 9.249, art. 3º](https://www2.camara.leg.br/legin/fed/lei/1995/lei-9249-26-dezembro-1995-349062-normaatualizada-pl.html), [Receita IRPJ](https://www.gov.br/receitafederal/pt-br/assuntos/orientacao-tributaria/tributos/IRPJ) e [CSLL](https://www.gov.br/receitafederal/pt-br/assuntos/orientacao-tributaria/tributos/CSLL) | Alíquotas gerais sobre duas bases informadas. Revisar formação, adições e exclusões, presunções, exceções, incentivos e LC 224/2025. Resultados de teste aritmético não confirmam bases legais reais. |
| IBS e CBS | [LC 214, arts. 343, 346 e 348](https://www2.camara.leg.br/legin/fed/leicom/2025/leicomplementar-214-16-janeiro-2025-796905-normaatualizada-pl.html) | Comparação de hipóteses manuais, sem débito gerado. Conferir exceções, compensação e dispensa. Art. 348, III, c, exclui operações de optantes do Simples das alíquotas transitórias de 2026. |
| PGDAS-D e DEFIS | [Manual da Receita](https://www8.receita.fazenda.gov.br/SimplesNacional/Arquivos/manual/Manual_PGDAS-D_2018_V4.pdf) | Edição de 13/11/2026 limita expressamente sua aplicação a 2018–2026. Não valida a versão de 2027 ou a disponibilidade de serviços. |

## Controle de mudanças

O [catálogo](../../src/shared/sources60.ts) lista URL e nome. O [manifesto](../../src/shared/sourceChecks60.json) guarda a última tentativa e o SHA-256 quando disponível. Referências LexML são metadados. A publicação original pode ter alterações posteriores. Um retorno HTTP não prova a integridade ou a vigência de uma norma. Não redistribuímos manuais completos. Das 74 referências, 55 responderam e 19 ficaram indisponíveis na última coleta. Há alternativas da Câmara, Receita, IBGE, INSS, LexML e SVRS.

Execute no ambiente de revisão `python3 scripts/fiscal_radar.py /tmp/revisao-fiscal.json` e compare o resultado com o manifesto. Revise redirecionamentos, páginas de bloqueio, trechos alterados, publicação e datas de vigência antes de aceitar uma nova referência. Sem argumento o script grava o manifesto local. Não há agendamento em produção.

## Para liberar uma regra

Registrar fonte primária e trecho, vigência inicial e final, jurisdição, hipóteses e exclusões, testes independentes, valores-limite, arredondamento e exemplo contrário. Validar no programa oficial quando aplicável. Exigir revisão profissional identificada e revisão técnica em controle de versão. Uma marcação de parecer no formulário apenas registra a informação. Mudança de vigência exige outra revisão. Não inferir CNAE, UF ou município por localização pessoal.

## Verificações complementares

- [Anexo XI](https://www8.receita.fazenda.gov.br/SimplesNacional/Arquivos/manual/Anexo_XI.pdf) e [IBGE](https://servicodados.ibge.gov.br/api/v2/cnae/subclasses/8219999) sustentam a sugestão de digitador independente. Conferir a atividade efetiva no CCMEI.
- [INSS](https://www.gov.br/inss/pt-br/direitos-e-deveres/inscricao-e-contribuicao/tabela-de-contribuicao-mensal) e Perguntão MEI, itens 3.1 e 3.6. Em 2026, 5% de R$ 1.621 mais R$ 5 de ISS resultam em R$ 86,05 para serviços sem ICMS, sem acréscimos. Conferir o documento no PGMEI.
- Manual PGDAS-D, seção 8.2.1. Truncar Fator R a duas casas. Conferir início de atividade e aplicabilidade antes de escolher o anexo.
- [Exemplo mensal da Receita](https://www.gov.br/receitafederal/pt-br/assuntos/meu-imposto-de-renda/tabelas/exemplos-de-aplicacao-da-lei-15-270-2025). R$ 6.000 com deduções legais de R$ 649,60 resultam em R$ 382,88 após redução em 2026. Para dividendos, revisar a soma mensal por fonte e beneficiário residente, exceções e retenções prévias. A simulação não apura o ajuste anual.
