# Audiência e E-mail • primeira entrega 27–28

## Operação

Entre como proprietário verificado, abra Negócios na dock e escolha Audiência. Cadastre uma marca e confira a grafia do remetente. Em Permissões, o proprietário pode editar a marca e cadastrar membros verificados da organização. Cada marca mantém seu relacionamento separado. Públicos continua responsável pelos perfis ideais. Use Contatos para cadastrar individualmente ou revisar a importação CSV. Confira erros antes de importar. Os lotes de até 100 registros são independentes. Em caso de falha, recarregue e compare os contatos antes de repetir. A exportação contém dados pessoais.

Em Captação, publique apenas formulários com aviso revisado e finalidade específica. O formulário incorporável envia ao mesmo domínio onde foi gerado. Gere em produção para usar em produção. O endpoint público exige as variáveis de Upstash do backend. A confirmação está pendente. Nenhum cadastro habilita marketing. Descadastro e bloqueio internos prevalecem sobre novas importações.

Em E-mail, escolha a marca e salve os rascunhos antes de mudar de página. Os modelos aceitam blocos comerciais do catálogo. Revise os links na prévia. A aprovação congela a versão e não programa envios. Use Calendário para planejamento. Em Jornadas, vincule um funil e simule os caminhos. Resultados simulados não contam como vendas. Em Desempenho, o teste DNS consulta registros do domínio do remetente, sem garantir entrega ou alinhamento.

## Persistência e API

POST /api/system_handler?action=mail28 usa Firebase Auth, e-mail verificado, autorização por marca e organização derivada do perfil. Operações brands, brand, list, save, remove e dns. list recebe brandId e cursor. save recebe brandId e rows. O banco cria mail28Brands e suas subcoleções items e audit, além do índice de formulários mail28Forms. Sem migração destrutiva ou mudança nas regras do cliente. IDs de contatos são derivados da organização e endereço. Trate-os como dados pessoais. O cadastro e o consentimento não são compartilhados entre marcas.

POST /api/system_handler?action=subscribe28 aceita formId, email, name, consent e UTMs. Formulário ativo, aviso e autorização são obrigatórios. A resposta pública de cadastro válido não revela duplicidade. Antes do uso externo, verificar proteção contra abuso e os limites do Redis e do Firestore. Algumas telas ainda carregam todas as páginas do escopo selecionado e ainda não deve receber a base completa de 20 mil pessoas. Não há teste de carga concluído.

## Etapas de ativação pendentes

1. Validar papéis por marca, retenção, exportação, exclusão e anonimização. Os papéis descritos abaixo já estão disponíveis. Planejar consultas indexadas de segmentos e migração antes da escala. Validar limites de custo e carga com dados sintéticos.
2. Implementar os adaptadores de api/_handlers/mailPolicy28.ts. Avaliar licença, custos e versões de Listmonk, SES, Reacher, n8n, Redis, PostgreSQL e Chatwoot. Manter no Cofre as credenciais dos provedores. Preservar o Resend transacional separado.
3. Implementar confirmação dupla, central pública de preferências e descadastro de um clique. Conectar filas, limites de frequência globais, bloqueios, webhooks assinados, reconciliação e pausa por falhas. Validar SPF, DKIM e DMARC com o provedor.
4. Integrar eventos reais de clique, entrega, resposta, venda e reembolso. A regra isolada de atribuição considera último clique elegível em sete dias e valores em centavos. O relatório de checkout e mapa por UF estão disponíveis. Faltam cliques do provedor, LTV e testes controlados de envio.
5. Conectar CMS, DaVinci, JEV e memória autorizada. Aprovar conteúdo por versão e testar piloto com uma marca antes de liberar outra. O contrato não instala esses serviços.

## Testes

Vitest cobre CSV, segmentos, editor, jornada, atribuição e limites. Executar api/_handlers/mail28.test.ts no emulador Firestore do projeto demo-hub-workspace. Ele usa autenticação e limitador substituídos no teste. O cenário Hub 28 em tests/workspace-browser valida navegação móvel com API simulada. Não houve disparos nem acesso a dados reais de clientes para testes.

Retorno de código pela tag retorno-pre-hub-central-27.0. O retorno não apaga nem restaura dados.

## 28.1 • acesso e acompanhamento

Em Permissões, informe o e-mail de um membro ativo e verificado da mesma organização. O analista consulta indicadores agregados. O editor trabalha com modelos e campanhas sem a lista nominal de contatos. O gestor também trabalha com a audiência e pode exportá-la. Aprovação, receita, preferências individuais e gestão de acessos são do proprietário. Revogar impede novas consultas. Dados já visualizados ou exportados não são recolhidos.

Em Preferências, o proprietário pode baixar o cadastro individual e emitir um link de descadastro válido por 90 dias para entrega privada ao titular. Não há envio automático. A URL usa um fragmento e a página limpa o endereço ao abrir. A prévia não muda a inscrição. Confirmar cancela as comunicações comerciais daquela marca. O endpoint POST preferences28 usa token para preview e unsubscribe. As operações link, export e redact exigem a sessão do proprietário. Após revogação ou bloqueio, a remoção limpa os dados pessoais do cadastro e preserva uma chave pseudonimizada para supressão. Não elimina outros registros nem substitui uma revisão de retenção. Configurar expiração administrativa de mail28Tokens antes de escalar.

Em Audiência, Inteligência usa regiões informadas, sem inferir localização pelo IP. Os estados reconhecidos permitem explorar oportunidades e criar segmentos. O teste com 20 mil registros sintéticos cobre operações em memória, não o volume de requisições. Visão geral consulta contagens e no máximo oito recentes. A listagem usa escopos e páginas de até mil itens. Telas de contatos e segmentação ainda precisam de paginação de ponta a ponta para grandes bases.

Em E-mail, Desempenho, Receita, use uma campanha aprovada com UTM exclusiva na organização e gere o link. A consulta sob demanda cobre 30 dias do checkout próprio em reais, com limites de leitura e sinalização de cobertura parcial. Usa o toque de e-mail elegível mais recente entre a primeira e a última interação registradas até sete dias antes do pedido. Uma UTM sem horário não prova o toque. Valores pendentes não são receita paga. O cálculo não comprova causalidade ou lucro.

Testes locais com Firebase Emulator Suite e Vitest cobrem concessão e revogação de papéis, pedidos, descadastro e remoção. Os dois testes Playwright Hub 28 exercitam navegação móvel e link privado com respostas simuladas. Retorno de código pela tag retorno-pre-28.1. Para preservar os descadastros em um retorno, nunca restaure uma cópia antiga de contatos sem reconciliar as revogações.
