# Hub Fiscal • cobertura 79 a 108

A revisão é interna. O Hub não transmite, emite ou paga automaticamente. A tabela distingue recursos reaproveitados, extensões e requisitos em aberto.

| Versão | Uso e limites |
|---|---|
|79|Confronto de extrato com pagamento, partida e XML por data, valor e referência. Conferir taxas, estornos, CNPJ e grupos de vendas manualmente.|
|80|Oferta ou SKU em Classificação. A conferência do Simples indica divergências. Não infere o código tributário.|
|81|Transferências do livro pessoal excluídas do resumo. Sugestões empresariais pelo histórico textual, sem pareamento bancário entre titulares.|
|82|Movimentos dos sócios vinculados à partida. Revisar natureza e retenções.|
|83|Prévia local de OFX e CSV simples até 2 MB e 5.000 linhas. Use cabeçalho data;valor;descricao e data ISO. Não grava o extrato.|
|84|Revisão de regras por intervalo e parecer. Alterar fórmula exige revisão de código.|
|85|Catálogo de ocupações e avisos de revisão. Confirmar opção e cadastro no governo.|
|86|Comparação de cenários existentes com parâmetros informados. Não executa migração.|
|87|Segregação por linha, CNAE, destino e documento. Contratos digitais e SaaS requerem análise individual.|
|88|Simulação de IBS/CBS existente. Não calcula todos os créditos ou exceções.|
|89|DASN-SIMEI com totais, empregados, bloqueios e revisão versionada. Situações especiais ficam fora.|
|90|Resumo privado anual por data de lançamento e categorias informadas. Conferir informes e comprovantes.|
|91|PGDAS-D e DEFIS com quadro auxiliar por mês. Apuração completa e envio externos.|
|92|Eventos externos de original e retificadora por referência. Sem validação remota.|
|93|Histórico anual de protocolos declarados e anexos por competência.|
|94|Conferência estrutural parcial de NF-e/NFC-e, itens e protocolo quando presentes. Falta XSD oficial, assinatura e autorização remota.|
|95|NCM, CFOP, CST ou CSOSN e origem por SKU. Formato não comprova adequação. Para múltiplas operações no mesmo SKU ainda é preciso revisão.|
|96|Rotas do adaptador preparadas. Faltam emissores, assinatura e credenciamento.|
|97|Eventos de cancelamento, correção e devolução informados. Sem emissão ou baixa automática.|
|98|Identificador do cofre, ambiente e validade cadastrados. Não importar material secreto pelo formulário.|
|99|Testes isolados com emuladores e provedor local. Homologação oficial pendente.|
|100|Exemplos oficiais e testes de fronteira disponíveis em HOMOLOGACAO.md. Falta comparação em produção por serviço.|
|101|Auditoria por criação e snapshots internos. Retenção imutável contra administradores exige infraestrutura adicional.|
|102|Contrato de envio privado, reserva e consulta após falha. PostgreSQL e provedores reais ainda não validados.|
|103|Prontidão interna, obrigações e bloqueio de transmissão. Liberação externa depende de evidência por serviço.|
|104|Calendário de prazos registrados e guias, sem inferir feriados e prorrogações.|
|105|Radar de vigência e script de comparação de fontes. Execução agendada e análise normativa pendentes.|
|106|Projeção de 12 meses com crescimento composto e carga informada. Não substitui apuração.|
|107|Conferências mensais e revisão anual do MEI com validação server-side.|
|108|Agente autorizado somente para resumos. VPS, orquestração, memória e IA permanecem desligadas.|
