# Hub Fiscal 108 • guia de ativação

A aplicação continua no Hub Central em Financeiro → Hub Fiscal. O kit técnico complementa o aplicativo hospedado. Uma instalação independente para terceiros ainda requer provisionamento, licenciamento, isolamento por cliente, contas de administrador e revisão da LGPD. A autorização atual exige o proprietário configurado no servidor. Cadastrar um CNPJ não confere poderes de representação.

## Primeiro acesso

1. Informe um CNPJ e o mês. Abra a competência. Favoritar mantém o item na lista. Abrir sempre seleciona a empresa padrão e abre o mês corrente no próximo acesso. Remover da lista preserva livros e arquivos. Até 30 favoritos e 10 recentes por usuário dentro da organização.
2. Abra Cadastro e consulta de CNPJ. Consultar envia o número à BrasilAPI. Confira com o cartão CNPJ, CCMEI, inscrição municipal e estadual. A consulta para números alfanuméricos é manual. Salve os dados. Confirme o regime em Fechamento.
3. Confira quais movimentos da organização pertencem ao estabelecimento. O Financeiro Pessoal requer abertura explícita. Mantenha o PIN e o modo de privacidade. Concilie e classifique antes de encerrar.
4. Em Prontidão e declarações confira os prazos informados, relatórios, versões e o ano-calendário. A prévia DASN-SIMEI abrange MEI comum sem baixa ou mudança de regime. Confira também meses sem receita. Uma revisão aprovada registra o quadro interno com a referência informada. A entrega ocorre fora do sistema. Registre o protocolo e anexe o recibo em Documentos.

## Kit e teste independente dos conectores

No repositório execute `python3 scripts/fiscal_bundle108.py /tmp/fiscal108.zip` com destino novo. Extraia em pasta vazia. Verifique com `sha256sum -c SHA256SUMS` e execute `node --test deploy/operations-gateway/fiscal108.test.mjs`. Os hashes detectam corrupção acidental. Confirme a procedência por canal confiável. O manifesto descreve os padrões e não ativa serviços.

## Implantação futura

- Use ambiente isolado. Faça backup e valide restauração. Aplique fiscal78.sql uma vez e depois fiscal108.sql com usuário de migração. Teste RLS com dois clientes, dois CNPJs e ambientes distintos. Para o worker use papel sem BYPASSRLS, com USAGE do esquema, SELECT, INSERT e UPDATE somente das colunas receipt e accepted_at. Não dê DELETE.
- Ligue submissionStore108 a um pool PostgreSQL privado. Autentique o proprietário no servidor. Crie a revisão e referência estáveis por obrigação. ownerApproved deve conferir organização, escopo, digest, validade e revogação. snapshot deve reconstruir exatamente os dados aprovados. Nenhum desses valores pode ser aceito diretamente do navegador.
- Injete providers por ambiente e formulário com validate, send e status. Vincule o identificador interno ao protocolo remoto. A reserva da tentativa ocorre antes da rede. Retorno incerto exige consulta e, se preciso, recuperação manual. Repetir a mesma chave nunca dispara novo envio. Não gere uma chave nova para contornar pendências.
- Configure certificados em cofre compatível com o formato do provedor. O campo no Fiscal aceita somente identificador. Homologue assinatura, procuração, rejeição, expiração e recibo antes da liberação. DASN-SIMEI em produção permanece bloqueada no código até revisão contratual e técnica. Consulte a [documentação do Serpro](https://apicenter.estaleiro.serpro.gov.br/documentacao/api-integra-contador/pt/solucoes/integra-mei/dasnsimei/servicos/entregar_declaracao/).
- O agente usa finance.read já existente por competência. Conecte apenas resumos autorizados, sem CPF, extratos PF, certificados, XML ou credenciais na memória. Não delegue assinatura nem aprovação.
- Para revisar fontes execute `python3 scripts/fiscal_radar.py /tmp/revisao.json`. Compare com o catálogo, verifique texto, vigência e jurisdição. Não publique regras automaticamente.
- Retorno pela tag retorno-pre-79.0. Preserve cópia dos dados primeiro. A versão antiga desconhece as áreas codes, movement e certificate. Converta em cópia de teste ou mantenha leitor compatível. Uma tag não reverte dados.
