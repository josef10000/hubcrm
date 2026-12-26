# Audiência e E-mail • primeira entrega 27–28

## Operação

Entre como proprietário verificado, abra Negócios na dock e escolha Audiência. Cadastre uma marca e confira a grafia do remetente. A criação ainda não permite corrigir a marca pelo painel. Cada marca mantém seu relacionamento separado. Públicos continua responsável pelos perfis ideais. Use Contatos para cadastrar individualmente ou revisar a importação CSV. Confira erros antes de importar. Os lotes de até 100 registros são independentes. Em caso de falha, recarregue e compare os contatos antes de repetir. A exportação contém dados pessoais.

Em Captação, publique apenas formulários com aviso revisado e finalidade específica. O formulário incorporável envia ao mesmo domínio onde foi gerado. Gere em produção para usar em produção. O endpoint público exige as variáveis de Upstash do backend. A confirmação está pendente. Nenhum cadastro habilita marketing. Descadastro e bloqueio internos prevalecem sobre novas importações.

Em E-mail, escolha a marca e salve os rascunhos antes de mudar de página. Os modelos aceitam blocos comerciais do catálogo. Revise os links na prévia. A aprovação congela a versão e não programa envios. Use Calendário para planejamento. Em Jornadas, vincule um funil e simule os caminhos. Resultados simulados não contam como vendas. Em Desempenho, o teste DNS consulta registros do domínio do remetente, sem garantir entrega ou alinhamento.

## Persistência e API

POST /api/system_handler?action=mail28 usa Firebase Auth, proprietário verificado e organização derivada do perfil. Operações brands, brand, list, save, remove e dns. list recebe brandId e cursor. save recebe brandId e rows. O banco cria mail28Brands e suas subcoleções items e audit, além do índice de formulários mail28Forms. Sem migração destrutiva ou mudança nas regras do cliente. IDs de contatos são derivados da organização e endereço. Trate-os como dados pessoais. O cadastro e o consentimento não são compartilhados entre marcas.

POST /api/system_handler?action=subscribe28 aceita formId, email, name, consent e UTMs. Formulário ativo, aviso e autorização são obrigatórios. A resposta pública de cadastro válido não revela duplicidade. Antes do uso externo, verificar proteção contra abuso e os limites do Redis e do Firestore. A interface carrega todas as páginas da marca e ainda não deve receber a base completa de 20 mil pessoas. Não há teste de carga concluído.

## Etapas de ativação pendentes

1. Validar papéis por marca, retenção, exportação, exclusão e anonimização. Hoje só o proprietário entra. Planejar consultas indexadas de segmentos e migração antes da escala. Validar limites de custo e carga com dados sintéticos.
2. Implementar os adaptadores de api/_handlers/mailPolicy28.ts. Avaliar licença, custos e versões de Listmonk, SES, Reacher, n8n, Redis, PostgreSQL e Chatwoot. Manter no Cofre as credenciais dos provedores. Preservar o Resend transacional separado.
3. Implementar confirmação dupla, central pública de preferências e descadastro de um clique. Conectar filas, limites de frequência globais, bloqueios, webhooks assinados, reconciliação e pausa por falhas. Validar SPF, DKIM e DMARC com o provedor.
4. Integrar eventos reais de clique, entrega, resposta, venda e reembolso. A regra isolada de atribuição considera último clique elegível em sete dias e valores em centavos. Falta alimentar relatórios, LTV, mapa, radar e testes controlados com eventos reais.
5. Conectar CMS, DaVinci, JEV e memória autorizada. Aprovar conteúdo por versão e testar piloto com uma marca antes de liberar outra. O contrato não instala esses serviços.

## Testes

Vitest cobre CSV, segmentos, editor, jornada, atribuição e limites. Executar api/_handlers/mail28.test.ts no emulador Firestore do projeto demo-hub-workspace. Ele usa autenticação e limitador substituídos no teste. O cenário Hub 28 em tests/workspace-browser valida navegação móvel com API simulada. Não houve disparos nem acesso a dados reais de clientes para testes.

Retorno de código pela tag retorno-pre-hub-central-27.0. O retorno não apaga nem restaura dados.
