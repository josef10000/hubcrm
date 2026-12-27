# Hub Fiscal no Financeiro Empresarial

## Direção e operação

O [plano recebido](fiscal/PLANO.md) é uma referência. Prevalece a decisão de acesso exclusivo do proprietário e consulta opcional do agente, sem portal de contador. A implantação da VPS e da IA permanece desativada.

- [Matriz de implementação e arquitetura](fiscal/IMPLEMENTACAO.md)
- [Fontes, casos de referência e homologação](fiscal/HOMOLOGACAO.md)
- [Manual do agente financeiro](fiscal/AGENTE.md)

Em **Inteligência fiscal**, use o seletor para abrir Diagnóstico, Empresa, Classificação de produtos, Simulador tributário e demais áreas. Simulações rápidas são transitórias. Para manter premissas, use Comparar regimes e salve o cenário. O identificador de cada cenário é único no mês. O histórico de fechamentos preserva a versão existente quando você encerra. Não há reconstrução de versões anteriores à implantação.

## Uso interno

Abra Financeiro → Hub Fiscal e informe CNPJ e mês. A competência é criada na primeira gravação. Não existe portal externo. O modo de privacidade remove a área da tela. Somente o proprietário pode gravar, consultar arquivos, exportar e encerrar. Não armazene certificados, senhas ou chaves nos anexos. O ZIP baixado não tem senha.

- Em Lançamentos escolha uma movimentação paga ou preencha uma partida. Revise o CNPJ, a competência, o valor e as contas. A lista de origem é de toda a organização. O vínculo por referência é único no livro, sem exclusão global entre empresas. Use referências próprias para separar taxas e ajustes. Corrija com estorno e nova partida.
- Em Livros e resultados confira contas, Diário e Razão. Os demonstrativos refletem apenas as partidas do mês. Os saldos anteriores não migram automaticamente. Não use como balanço oficial.
- Em Tributos a base e alíquota são informadas pelo usuário. Fator R é uma simulação temporária. Marcar uma guia paga não movimenta dinheiro. Em Documentos vincule a referência à partida. Anexar um XML não verifica assinatura nem autoriza a nota.
- O encerramento exige registro, documento e conferências manuais. As pendências são alertas. O bloqueio cobre os livros internos, sem paralisar recebimentos ou alterar o extrato. Reabertura exige motivo. Para o pacote em ZIP confira os valores monetários em centavos, a competência e a versão. O pacote inclui apenas os registros e arquivos incorporados.
- No cadastro de agentes permita finance.read somente ao agente responsável. Selecione o agente em Hub Fiscal → Agente financeiro. O serviço exige execução interna direta autorizada e permissão específica no livro. Pode revogar mesmo com o mês fechado. O agente recebe resumo determinístico, sem anexos nem poder de escrita. A IA e execução remota dependem da conexão futura.

## Limites e evolução

A implementação inicial usa Firestore privado, um livro por organização, CNPJ e mês, versão otimista e auditoria em transação. A partir da versão 78 o limite interno é 3.500.000 bytes de JSON por competência, em partes de até 400.000 bytes para livros grandes. A API ainda lê e devolve o livro inteiro. Arquivos separados de até 600.000 bytes. Não migrar histórico em massa para essa estrutura. A leitura de NF-e e NFC-e extrai chave, data e total. Sem homologação tributária, transmissão oficial, inteligência artificial ativa ou integração com software contábil nesta entrega.

Para escalar, preservar o contrato interno da interface e migrar documentos para armazenamento privado e lançamentos para PostgreSQL. Conciliar saldos e quantidades antes de trocar a fonte. Um evento deve identificar organização, estabelecimento, origem, referência, versão, competência, data de liquidação e moeda. Testar repetição, devoluções parciais, disputa, correção após fechamento e repasse líquido. Evitar gerar receita duas vezes por pedido e extrato.

Cada regra fiscal proposta precisa de fonte oficial, jurisdição, vigência, classificação, versão, memória de cálculo, exemplos independentes, testes e aprovação profissional. Regras sem cobertura devem permanecer indisponíveis. O primeiro recorte depende dos CNAEs, regime, município, UF, produtos e contratos reais. Nenhum dado real, documento fiscal privado ou segredo deve ser versionado no Git.

## Primeira competência do MEI

1. Em Financeiro → Hub Fiscal → Fechamento, confira o CNPJ e o mês, selecione MEI e use Salvar conferências.
2. Em Inteligência fiscal → Empresa, confira a abertura, UF, município e CNAEs no CCMEI. A sugestão de SP e digitador independente é opcional e editável. Redação publicitária ou venda de software exigem verificação própria.
3. Em MEI, separe receitas com e sem documento por atividade. Grave também os meses sem receita. O acumulado considera os relatórios salvos e pode estar incompleto. Confira o CSV antes da DASN-SIMEI. A meta editável não alimenta o faturamento realizado.
4. Confira o DAS no PGMEI e registre valor e vencimento da guia em Tributos uma única vez. Os alertas de excesso exigem revisão imediata. Na mudança de regime confira a competência e o arquivamento do relatório.

Antes de reverter o código, faça backup integral dos dados e teste a restauração em ambiente separado. Livros grandes gravados em blocos exigem conversão ou leitor compatível. A tag de retorno não restaura o banco.
