# Hub Fiscal no Financeiro Empresarial

[Guia das versões 149 a 188, busca global e limites](fiscal/HUB188.md)

[Guia atual de operação e limites da versão 148](fiscal/HUB148.md)

## Direção e operação

O [plano recebido](fiscal/PLANO.md) é uma referência. Prevalece a decisão de acesso exclusivo do proprietário e consulta opcional do agente, sem portal de contador. A implantação da VPS e da IA permanece desativada.

- [Matriz de implementação e arquitetura](fiscal/IMPLEMENTACAO.md)
- [Fontes, casos de referência e homologação](fiscal/HOMOLOGACAO.md)
- [Manual do agente financeiro](fiscal/AGENTE.md)

Em **Inteligência fiscal**, use o seletor para abrir Diagnóstico, Classificação de produtos, Simulador tributário e demais áreas. Simulações rápidas são transitórias. Para manter premissas, use Comparar regimes e salve o cenário. O identificador de cada cenário é único no mês. O histórico de fechamentos preserva a versão existente quando você encerra. Não há reconstrução de versões anteriores à implantação.

## Uso interno

Configure Empresa e tributação no Financeiro e abra Hub Fiscal. O mês atual abre automaticamente. A competência é criada na primeira gravação. Não existe portal externo. O modo de privacidade remove a área da tela. Somente o proprietário pode gravar, consultar arquivos, exportar e encerrar. Não armazene certificados, senhas ou chaves nos anexos. O ZIP baixado não tem senha.

- Em Lançamentos escolha uma movimentação paga ou preencha uma partida. Revise a competência, o valor e as contas. A lista de origem é de toda a organização. O vínculo por referência é único no livro, sem exclusão global entre empresas. Use referências próprias para separar taxas e ajustes. Corrija com estorno e nova partida.
- Em Livros e resultados confira contas, Diário e Razão. Os demonstrativos refletem apenas as partidas do mês. Os saldos anteriores não migram automaticamente. Não use como balanço oficial.
- Em Tributos a base e alíquota são informadas pelo usuário. Fator R é uma simulação temporária. Marcar uma guia paga não movimenta dinheiro. Em Documentos vincule a referência à partida. Anexar um XML não verifica assinatura nem autoriza a nota.
- O encerramento exige registro, documento e conferências manuais. As pendências são alertas. O bloqueio cobre os livros internos, sem paralisar recebimentos ou alterar o extrato. Reabertura exige motivo. Para o pacote em ZIP confira os valores monetários em centavos, a competência e a versão. O pacote inclui apenas os registros e arquivos incorporados.
- No cadastro de agentes permita finance.read somente ao agente responsável. Selecione o agente em Hub Fiscal → Agente financeiro. O serviço exige execução interna direta autorizada e permissão específica no livro. Pode revogar mesmo com o mês fechado. O agente recebe resumo determinístico, sem anexos nem poder de escrita. A IA e execução remota dependem da conexão futura.

## Limites e evolução

A implementação inicial usa Firestore privado, um livro por organização, CNPJ e mês, versão otimista e auditoria em transação. A partir da versão 78 o limite interno é 3.500.000 bytes de JSON por competência, em partes de até 400.000 bytes para livros grandes. A API ainda lê e devolve o livro inteiro. Arquivos separados de até 600.000 bytes. Não migrar histórico em massa para essa estrutura. A leitura de NF-e e NFC-e extrai chave, data e total. Sem homologação tributária, transmissão oficial, inteligência artificial ativa ou integração com software contábil nesta entrega.

Para escalar, preservar o contrato interno da interface e migrar documentos para armazenamento privado e lançamentos para PostgreSQL. Conciliar saldos e quantidades antes de trocar a fonte. Um evento deve identificar organização, estabelecimento, origem, referência, versão, competência, data de liquidação e moeda. Testar repetição, devoluções parciais, disputa, correção após fechamento e repasse líquido. Evitar gerar receita duas vezes por pedido e extrato.

Cada regra fiscal proposta precisa de fonte oficial, jurisdição, vigência, classificação, versão, memória de cálculo, exemplos independentes, testes e aprovação profissional. Regras sem cobertura devem permanecer indisponíveis. O primeiro recorte depende dos CNAEs, regime, município, UF, produtos e contratos reais. Nenhum dado real, documento fiscal privado ou segredo deve ser versionado no Git.

## Primeira competência do MEI

1. Em Financeiro → Empresa e tributação, confirme MEI e o início da vigência.
2. Na mesma tela, confira abertura, UF, município e CNAE no CCMEI e salve. Abra Hub Fiscal. Redação publicitária ou venda de software exigem verificação própria.
3. Em MEI, separe receitas com e sem documento por atividade. Grave também os meses sem receita. O acumulado considera os relatórios salvos e pode estar incompleto. Confira o CSV antes da DASN-SIMEI. A meta editável não alimenta o faturamento realizado.
4. Confira o DAS no PGMEI e registre valor e vencimento da guia em Tributos uma única vez. Os alertas de excesso exigem revisão imediata. Na mudança de regime confira a competência e o arquivamento do relatório.

Antes de reverter o código, faça backup integral dos dados e teste a restauração em ambiente separado. Livros grandes gravados em blocos exigem conversão ou leitor compatível. A tag de retorno não restaura o banco.

### Planejar uma atividade e conferir o mês

Em MEI → Escolher atividades, combine até 16 referências e descreva a entrega no campo de ocupações. As opções ficam no relatório da competência. Os identificadores xi1 a xi467 são permanentes e correspondem ao recorte da Tabela A do Anexo XI consultado. Não os reatribua em novas versões. O transporte da tabela B tem regras próprias e fica fora desta tela.

O catálogo distingue a ocupação de exemplos de contrato que precisam de análise. Para um site, diferencie programação, design e hospedagem. Para um e-book, identifique autoria, edição e revenda. Para roupas, separe produção e revenda. Um canal de venda não determina o CNAE. Confira o CCMEI, a nota e a operação efetiva antes de confirmar a incidência.

Use Revisar antes de salvar e confira CNPJ, período e as seis parcelas. Editar os valores exige nova conferência. Confirmar grava o relatório interno. O fechamento tem conferências próprias e exige cadastro, relatório e incidência definidos. Aprovar no Hub não altera o registro oficial, não paga o DAS e não entrega a DASN-SIMEI.

### Fontes do mês

O painel do proprietário usa os pagamentos da organização ativa, pela data de pagamento ou pela data do lançamento quando ausente. O Financeiro pode reunir mais de um estabelecimento. Confirme o CNPJ antes de vincular a movimentação. Conferir lançamentos abre a lista de movimentos disponíveis sem vínculo. Lançar em conta contábil e classificar a receita bruta são decisões separadas.

Abra Ver Financeiro Pessoal para consultar o livro do próprio usuário no mês. O resumo segue o mês da fatura para compras e créditos. Não soma transferências nem quitações de faturas à receita. Confira comprovantes e elegibilidade de cada dedução. O resumo não entra nos livros empresariais, no ZIP ou nas respostas ao agente. A consulta é encerrada ao recolher. O PIN do dispositivo e o modo privado continuam válidos.

## Versões 79 a 108

Veja [guia histórico de integração](fiscal/INSTALACAO108.md) e [cobertura por função e pendências](fiscal/ESCOPO108.md). O novo painel está em Prontidão e declarações.
