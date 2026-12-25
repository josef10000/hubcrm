# Hub Central 19.0 a 19.6

O ponto de retorno anterior às mudanças é `retorno-pre-hub-central-19.0`. A tag recupera o código da 18.2. Dados registrados após a publicação permanecem no banco.

## Uso diário

- **19.0** — Abra a paleta com Ctrl ou Cmd + K. Procure por “Registrar despesa”, “Cadastrar produto físico”, “Criar funil” ou “Hub Secrets”. A paleta respeita permissões. A navegação compartilhada permite fixar quatro telas. O relógio reúne favoritos e recentes. Altere a densidade em Layout na Visão Executiva.
- **19.1** — Em Hub Commerce, abra Catálogo para comparar variantes, conferir margem e alternar a prévia. O histórico começa nas alterações de preço registradas com esta versão. No Financeiro Pessoal, faça a revisão mensal em cinco etapas. A revelação temporária é local à revisão.
- **19.2** — Em Central de negócios, abra “Empresa inteira” para combinar produto, nicho, campanha e canal. Se faltar uma opção, consulte Vendas e amplie o período. Só entram no recorte linhas compatíveis com os identificadores disponíveis. Pedidos com vários itens sem identificação inequívoca do produto não devem ser atribuídos por semelhança de nome. O recorte fica na memória da página por conta e organização. A auditoria continua global. Nos conteúdos o vínculo é por produto e nicho. Para abrir o Arquiteto no mesmo produto, escolha “Funis do produto”. A análise empresarial permite inspecionar receitas e despesas pagas e identificar itens sem vínculo.
- **19.3** — Em Analytics, use Colunas para ajustar larguras e visibilidade e Shift + clique para combinar ordenações. Copiar resumo usa apenas os registros selecionados visíveis. Em Leads, alterne entre lista e quadro. Em Hub Media, confira a seção de conexão abaixo.
- **19.4** — O Arquiteto recolhe grupos de blocos preservando as conexões. O Chat permite consultar ramificações e anexos carregados, além de revisar a seleção antes de criar uma ideia ou solicitar uma decisão. O Ideias Studio inclui leitura, escrita focada, painel redimensionável e marcos com evidência.
- **19.5** — No Office, procure locais e agentes no diretório de ambientes. O diretor identifica cenas coletivas na simulação local, inclusive café, refeições e sinuca. O recurso utiliza Phaser e não gera chamadas de modelo.
- **19.6** — Para validar, execute os testes de unidade, gateway, mídia e navegador do repositório. Nos testes de navegador, utilize emuladores de autenticação e Firestore. Nunca aponte o projeto de testes ao banco de produção.

## Conexão futura

**Hub Media.** Siga [o guia da ponte](MEDIA_VPS.md) para configurar a VPS escolhida, montar o Storage Box e configurar Jellyfin, Navidrome e Audiobookshelf conforme necessário. Configure a origem HTTPS em `VITE_MEDIA_ORIGIN` antes do build. Ela deve ser uma origem irmã permitida pela ponte. Pareie em Infraestrutura. Confirme a capacidade do volume montado, o estado de cada serviço e a fila. Os sites de reprodução permanecem separados.

O mapa reutiliza as consultas autenticadas a `/health`, `/jobs` e `/monitor`. A barra de uma tarefa representa etapas. As mudanças de disponibilidade são observadas com o painel aberto e duram uma sessão. A estimativa de dias usa bytes disponíveis divididos pela média diária de entradas concluídas no mês, após o primeiro dia. A taxa exclui exclusões e escritas externas. Para inspecionar uma pasta, solicite a leitura no mapa do acervo.

**Agentes.** Siga [a preparação da VPS](VPS_PREPARACAO.md) e [o guia do cofre](VPS_SECRETS18.md). Configure o gateway, Hermes e o provedor escolhido. Use uma missão de teste antes de conceder permissões operacionais. Uma resposta aprovada ou concluída pode trazer contagens de entrada e saída do Hermes. Campos ausentes permanecem indisponíveis. A indicação do chat se limita à resposta medida mais recente entre as mensagens carregadas.

**AI Memory do Akita.** Mantenha a separação entre publicação autorizada e leitura do gateway em `deploy/operations-gateway/ai-memory.mjs`. Configure a lista de agentes habilitados e o escopo do proprietário no ambiente seguro da VPS. Teste o diagnóstico autenticado, depois uma tarefa do Hub permitida. A leitura privada continua excluída de chats, laboratório, subtarefas e execução com ferramentas de código. Não copie credenciais administrativas para o navegador.

Os testes locais não certificam a disponibilidade futura de provedores, DNS, permissões, volume ou modelos. Repita os diagnósticos com os serviços conectados antes de habilitar ações externas.
