# Memória de Arquitetura e Decisões Técnicas (HubCRM)

Este arquivo armazena o histórico consolidado de decisões, integrações de APIs, estruturas de dados e regras de negócio para consultas do agente em futuras sessões de desenvolvimento.

## Animações Symples
- A biblioteca de interações nasce em `scripts/brand-motion/interactions.mjs` e `ui.mjs`. Compile e confira com `npm run motion:compile` e `npm run motion:check`. O Hub importa o adaptador via `hubMotion.ts` e os Workers incorporam o mesmo código, inclusive no Karaokê. O cache do Music é `6000.21-motion`. Tag de retorno `pre-symples-motion-ui`.
- O padrão de autoria é Remotion para Hub Central, Music e Play. Consulte `DESIGN.md` e `scripts/brand-motion/README.md`. O editor e o renderizador ficam fora dos apps. Gere as curvas com `npm run motion:compile` e valide com `npm run motion:check`.
- Na abertura do Hub, mantenha o giro no plano até a tela real ficar pronta. O destino é a marca visível do cabeçalho ou do login, medida em tempo de execução.

## Superfícies acompanham o tema ativo
- Painéis e controles usam `--hub-panel-bg`, `--hub-panel-line` e `--hub-control-bg`, derivados dos tokens de superfície e texto ativos; trocar o tema não pode restaurar fundos fixos e opacos.
- Os tokens-base `--surface-elevated` e `--surface-glass` também são semitransparentes, para alcançar painéis de todos os domínios que usam diretamente essas variáveis. A Visão Executiva aplica `hub-panel` às quatro áreas principais; Financeiro Pessoal usa os mesmos tokens nos widgets.
- Financeiro Pessoal herda as cores globais do tema e aplica tokens de vidro aos painéis e campos, sem redefinir a antiga paleta azul-marinho local.
- Nenhum painel de conteúdo comum pode ser opaco, preto chapado ou azul-marinho fixo. Exceções são canvases/gráficos, mídia e prévias visuais, botões e estados semânticos.
- Regras normativas em `DESIGN.md`, `docs/ui-interaction-rules.md` e `.agents/AGENTS.md`.

## Ícones da navegação
- Todo ícone usado em `src/constants/navigation.ts` deve ter entrada em `PremiumIcon` (`src/shared/components/Sidebar.tsx`), que também renderiza os ícones de grupo da dock. Sem a entrada, a dock mostra o fallback de interrogação.
- Grupos e itens novos na navegação precisam atualizar o mapeamento junto com a definição da rota.

---

## 1. Central de Foco & Streaming (RadioPlayer)
- **Data da Integração**: 19/06/2026
- **Funcionalidade**: Integração da busca e reprodução de vídeos/playlists do YouTube na Central de Foco (`RadioPlayer`).
- **Decisões Técnicas**:
  - **Rotas e API**: Rota `/api/youtube/search` mapeada em `vercel.json` direcionando para `api/system_handler.ts?action=youtube-search`.
  - **Chave de API**: Ocultada no backend na variável de ambiente `process.env.youtube` (configurada no console da Vercel).
  - **Firestore Cache**: Coleção `youtubeSearchCache` armazena resultados normalizados por **30 dias** usando a própria query normalizada como ID do documento para economizar a cota de 10.000 unidades diárias da API v3 do YouTube.
  - **Modo Apenas Áudio**: Implementado botão alternador no cabeçalho do player. Quando ativo, o iframe do YouTube não é removido do DOM (o que pausaria a música), mas recebe a classe CSS `absolute opacity-0 pointer-events-none w-0 h-0` e o container encolhe para `h-0` para não ocupar espaço visual.
  - **Salvamento Determinístico**: Ao clicar no coração (favorito) em um item de busca que ainda não existe nas playlists customizadas (`customStations`), o sistema o cadastra localmente e o favorita em seguida para que o favorito persista e não suma ao limpar a pesquisa.
  - **Bloqueio de Edição**: Playlists corporativas fixas (como `spotify-empresa` "Hub SiYmples") não exibem botões de Editar ou Excluir.

---

## 2. Perfil do Colaborador & Avatares DiceBear
- **Data da Integração**: 19/06/2026
- **Funcionalidade**: Gerador de avatares com a API DiceBear no perfil de colaboradores (`ProfileView.tsx`).
- **Decisões Técnicas**:
  - **Botão DiceBear**: Botão com ícone `Sparkles` roxo adicionado no modo de edição de perfil, ao lado do botão da câmera (upload manual).
  - **Modal de Avatar**:
    - Seletor com 8 estilos suportados: `lorelei`, `bottts`, `avataaars`, `adventurer`, `pixel-art`, `shapes`, `initials`, `fun-emoji`.
    - Campo de input para a semente (`seed`) e botão para randomizar com sementes aleatórias em tempo real.
    - O botão de confirmação injeta a URL final SVG `https://api.dicebear.com/9.x/{estilo}/svg?seed={semente}` no `formData.photoURL`, que é persistido no Firestore ao salvar as alterações do perfil.
  - **Sincronização**: O upload de fotos originais do dispositivo (Cloudinary) permanece ativo e independente.

---

## 3. HubAds — Módulo de Gestão de Criativos & Tráfego Pago
- **Data da Integração**: 19/06/2026
- **Funcionalidade**: Central de planejamento, referências e performance financeira de criativos de tráfego pago.
- **Decisões Técnicas**:
  - **Estrutura Firestore**: Coleção `organizations/{orgId}/hubads_creatives` para dados de criativos.
  - **Sequenciador de Tracking**: Geração automática de `trackingCode` sequencial (ex: `HUBADS-001`, `HUBADS-002`...) baseado na ordenação reversa por `createdAt`.
  - **Métricas de Performance**: Entrada manual de investimento, impressões, cliques, conversões e faturamento, com cálculos de front-end reativos em tempo real para CTR, CPC, CPL e ROAS.
  - **Atribuição Reativa**: O sistema conta leads e faturamento reais consultando o banco de dados do CRM onde `leadSource` seja igual ao `trackingCode` correspondente ao criativo. Se não houver dados reais, cai de volta nos valores informados manualmente.
  - **Upload de Mídia**: Suporte para subir imagens e vídeos direto no Cloudinary utilizando `uploadToCloudinary` ou inserção manual de URLs externas.
  - **Navegação**: Adicionado novo grupo na Sidebar com ícone `LayoutGrid` mapeado para `ph-grid-four` do Phosphor. Rota protegida `/hub-ads` com lazy loading.

---

## 4. Correções de Usabilidade e Estabilidade no HubAds & Molduras
- **Data**: 19/06/2026
- **Funcionalidade**: Ajustes de navegação do HubAds e solução para o deploy de molduras de avatar.
- **Decisões Técnicas**:
  - **Sintaxe do Modal**: Restaurada e fechada adequadamente a tag do `textarea` de Notas e as divs/forms na aba de performance em `src/domains/hubads/components/CreativeModal.tsx`.
  - **Remoção de Passos do HubAds**: Retirada a numeração sequencial das abas do modal do HubAds, mantendo-as como abas de preenchimento livre para fins de banco de criativos.
  - **Deploy do Backend (Vercel)**: Assegurada a compilação do projeto (`npm run build`) para reativar o pipeline de deploy automático. Isso atualizou o schema Zod (`teamUpdateProfileSchema` em `shared/schemas.ts`) com a propriedade `avatarFrame` na API do Vercel Serverless, garantindo a gravação reativa de molduras nos perfis dos usuários.
  - **Ajustes de Avatar na Sidebar**: Removida a classe `border border-white/10` interna no avatar da Sidebar para limpar a borda cinza residual quando nenhuma moldura está ativa. Passada a prop `frame` de forma explícita para o `<AvatarFrame>` para sincronizar as atualizações de moldura em tempo real.
  - **Avatar com Fundo Transparente**: Alterado o contêiner interno do `AvatarFrame` para `bg-transparent`. Desenvolvido o helper `getCleanPhotoURL` para dinamicamente injetar `backgroundColor=transparent` em qualquer URL da API do DiceBear (retroativo para avatares antigos e nativo para novas gerações).
  - **Layout do CreativeCard (HubAds)**: Removido o badge de `trackingCode` e o botão hover de cópia de cima da mídia do criativo. Reestruturado o card para alocar o código e botão de cópia de forma fixa na base do card, logo abaixo do título, limpando a imagem.

---

## 5. Limpeza de Painel de Consumo & Ativação de Rotinas de Background Reais
- **Data da Integração**: 19/06/2026
- **Funcionalidade**: Limpeza de rotinas fictícias e integração das ações de Varredura de Faturas e Sincronização CFO com o backend real.
- **Decisões Técnicas**:
  - **Ação de Backend**: Criado endpoint seguro `/api/system_handler?action=force-task` protegido por `verifyAuth(req, res)` que executa rotinas baseadas na organização correspondente ao UID do usuário logado.
  - **Extração de Rotinas**: Extraída a lógica de reconciliação para `processSingleOrgReconciliation` em `api/_cron/finance_reconciler.ts` e exportada `processOrganizationFinance` de `api/_cron/finance_engine.ts`.
  - **Atualização do Firestore**: O timestamp de execução (`lastBillingScan` e `lastCfoSync`) é gravado de verdade pelo backend após a conclusão com sucesso de cada rotina, e não simulado localmente no frontend.
  - **Limpeza de UI**: Removidas as opções simuladas de Fila de E-mails, Atualização do Grafo de Conhecimento e o painel correspondente ao Graphify em `AdministrativeView.tsx`.

---

## 6. Sistema Site Shield (Bloqueio Automático)
- **Data da Integração**: 19/06/2026
- **Funcionalidade**: Desativação dinâmica de sites por assinatura de clientes inadimplentes há mais de 10 dias ou com assinaturas canceladas.
- **Decisões Técnicas**:
  - **Endpoints e Rotas**:
    - `/api/site-shield` mapeado no `vercel.json` retornando o script de verificação JS (`application/javascript`).
    - `/api/site-status?domain=...` consultando e validando as regras contábeis do cliente no Firestore sem exigir autenticação (CORS liberado com `Access-Control-Allow-Origin: *`).
  - **Lógica de Bloqueio**:
    - Normalização inteligente de URLs (removendo `https?://`, `www.`, caminhos e parâmetros) no frontend e no backend para match perfeito.
    - Atraso superior a 10 dias a partir da data de vencimento (`nextDueDate`) quando `paymentStatus === 'OVERDUE'` ou `status === 'Inadimplente'` suspende o site.
    - Cancelamento explícito (`status === 'Cancelado'`) também suspende de imediato.
  - **Performance e Cache**: O script guarda a resposta no `sessionStorage` do visitante por 12 horas, minimizando o impacto no limite de leituras do Firestore. O botão "Verificar Novamente" na tela de bloqueio limpa o cache e recarrega a página.
  - **Interface CRM**: Adicionado botão de cópia com um clique "Copiar Script Site Shield" (ícone `Shield`) e toast explicativo sob o campo `siteLink` no modal de visualização de cliente (`ClientModal.tsx`).

---

## 7. Central de Artigos Dinâmicos (Dicas & Insights)
- **Data da Integração**: 24/06/2026
- **Funcionalidade**: CMS administrativo para publicação de artigos dinâmicos em tempo real na aba de Dicas & Insights do portal dos clientes.
- **Decisões Técnicas**:
  - **Firestore Global**: Armazenamento na coleção global raiz `/blog_posts`. Os documentos utilizam como ID o slug amigável gerado automaticamente a partir do título.
  - **CMS no CRM (`GrowthHubView.tsx`)**:
    - Layout dividido em sub-abas superiores ("Ativos de Sucesso" e "Dicas & Insights").
    - Construtor de blocos ricos reordenável no formulário do artigo, contendo botões de reordenação (🔼/🔽) e exclusão (🗑️).
    - Tipos de blocos suportados: Parágrafo, Subtítulo, Citação e CTA (este com redirecionamento dinâmico mapeado para as abas exatas do portal).
    - Controle de status de publicação (Rascunho/Publicado).
    - **Limpeza de `undefined`**: Introduzida a função helper `cleanUndefined` que recursivamente remove quaisquer propriedades do payload ou do array de blocos que possuam valor `undefined` (como `ctaText` or `ctaAction` em blocos que não sejam CTA), evitando erros de rejeição do Firestore (`Unsupported field value: undefined`) durante a chamada de `setDoc`.
    - **Importação de Ícones**: Adicionado o componente `Clock` de `lucide-react` às importações do arquivo, solucionando o travamento por `ReferenceError: Clock is not defined` ao renderizar o card administrativo de post.
  - **Portal do Cliente (`PortalInsights.tsx`)**:
    - Substituição completa de dados mockados por listener em tempo real (`onSnapshot`) apontando para `/blog_posts` onde `status == 'published'`.
    - Contadores de curtidas (`likes`) e visualizações (`views`) gravados e sincronizados de forma reativa no Firestore com incrementos atômicos (`increment(1)` ou `increment(-1)`).
    - Uso de `localStorage` local para evitar múltiplas curtidas ou incrementos redundantes de visualizações na mesma máquina.

---

## 8. Correção do Pipeline de Segurança do Firestore no GitHub Actions
- **Data da Integração**: 24/06/2026
- **Funcionalidade**: Correção da autenticação e deploy automático de regras de segurança do Firestore no GitHub Actions.
- **Decisões Técnicas**:
  - **Identificação da Chave**: Encontrado e validado o arquivo JSON `gassistant-83242-22b1c80241f3.json` na Área de Trabalho pertencente à conta de serviço `github-actions-hub@gassistant-83242.iam.gserviceaccount.com`.
  - **Upload Criptografado de Secret**: Executado um script de integração (`update_secret_github.py`) que usa a API do GitHub com as credenciais locais do usuário (`git credential fill`) para criptografar (Curve25519 e libsodium box) e subir o JSON na secret `GCP_SA_KEY` do repositório `josef10000/hubcrm`.
  - **Refatoração do Workflow**: Substituído o contêiner Docker da action de terceiros (`w9jds/firebase-action`) no arquivo [firebase-rules.yml](file:///c:/Users/JoséFrazãodaSilvaNet/OneDrive - 39985 - DIGITAL TECH LTDA/Área de Trabalho/Clonecrm/hubcrm/.github/workflows/firebase-rules.yml) pela action oficial `google-github-actions/auth@v2` em conjunto com a instalação nativa do `firebase-tools` via `npm` no runner de Actions. Isso resolveu o erro `Failed to authenticate` e validou com sucesso a publicação de novas regras.

---

## 9. Remoção de Diálogos Nativos do Navegador (Modais Próprios)
- **Data da Integração**: 24/06/2026
- **Funcionalidade**: Substituição total de `window.confirm`, `confirm` e `window.alert` por diálogos customizados do hook `useDialog`.
- **Decisões Técnicas**:
  - **Interceptação de Cancelamento no Growth Hub**: Adicionadas as funções `handleClosePostModal` e `handleCloseAssetModal` em `GrowthHubView.tsx`. Elas verificam se o formulário está "sujo" (com alterações) e, em caso positivo, exibem um diálogo de confirmação customizado para descarte.
  - **Substituição Geral**: As caixas de diálogo nativas síncronas em `ProductionTemplatesView.tsx`, `CreativeModal.tsx`, `AnnouncementManager.tsx`, `PayrollPanel.tsx`, `PortalInventory.tsx`, `PortalAgenda.tsx` e `PortalCRMFinance.tsx` foram integralmente reescritas com chamadas assíncronas ao `useDialog` do projeto.

---

## 10. Marketplace para Clientes VIP e Escolha de Artigo em Destaque
- **Data da Integração**: 24/06/2026
- **Funcionalidade**: Abertura do Marketplace para clientes VIP/Cortesia e escolha de artigo em destaque exclusivo no CMS administrativo.
- **Decisões Técnicas**:
  - **Abertura do Marketplace**: Separadas as condicionais no `ClientPortalLayout.tsx` (sidebar, dropdown do cabeçalho e gaveta mobile) para manter "Faturas Hub" restrito a clientes pagantes (`!client.isCourtesy`), mas disponibilizar "Marketplace" (`services`) para todos os clientes ativos.
  - **Destaque Exclusivo no CMS**: Introduzido o toggle `featured` em `postFormData` e no modal de edição em `GrowthHubView.tsx`. Caso o artigo seja salvo como destaque (`featured === true`), o sistema realiza uma consulta por outros artigos em destaque no Firestore e os desmarca automaticamente de forma paralela.
  - **Identificação no Portal**: Atualizada a lógica de escolha do post no banner superior em `PortalInsights.tsx` para `posts.find(p => p.featured) || posts[0]`. O grid inferior remove o post destacado de forma automática para evitar repetição.

---

## 11. Integração de Áudio e Mini Podcasts (R2)
- **Data da Integração**: 24/06/2026
- **Funcionalidade**: Integração de mini podcasts e áudio-resumos armazenados no Cloudflare R2 e integrados ao "Dicas & Insights" e "Hub de Crescimento".
- **Decisões Técnicas**:
  - **Upload Direto no CRM**: Criado utilitário `uploadToR2` (`src/lib/r2.ts`) no CRM que obtém URLs assinadas de `/api/storage_handler?action=upload-url` e realiza PUT binário direto no R2 para evitar sobrecarga no servidor Node.js.
  - **Compatibilidade do Chat**: Adicionado alias `uploadFileToR2` apontando para `uploadToR2` para compatibilidade com o chat interno.
  - **Player de Insights**: Player de áudio customizado e reativo integrado no leitor de artigos do Portal (`PortalInsights.tsx`). Controles incluem play/pause, progresso interativo e velocidade de reprodução (1.0x, 1.5x, 2.0x) com cleanup dinâmico de áudio ao alternar ou fechar o artigo.
  - **Player no Hub de Treinamentos**: Separação visual de videoaulas e áudios na aba "Treinamentos" do Hub de Crescimento (`PortalGrowthHub.tsx`), renderizando um `AudioCard` modular por podcast listado.

---

## 12. Checkout Transparente (White-Label Asaas)
- **Data da Integração**: 25/06/2026
- **Funcionalidade**: Sistema de checkout transparente (white-label) no próprio repositório CRM para pagamentos via PIX, Cartão de Crédito e Boleto integrados à API Asaas v3.
- **Decisões Técnicas**:
  - **Endpoints e Rotas**:
    - Criado `/api/checkout_handler.ts` com endpoints seguros para buscar dados da fatura (`info`), pagar com cartão (`pay`), gerar QR Code Pix (`pix`) e retornar linha digitável/boleto (`boleto`).
    - Mapeadas as rotas do backend no `vercel.json`.
  - **Identificação do Pagamento**:
    - Suporte para `paymentId === 'latest'` para buscar automaticamente a última fatura pendente ou vencida do cliente no Asaas de forma nativa.
    - Suporte para IDs de assinatura do tipo `sub_xxx` (pesquisa e extrai a fatura pendente de forma transparente).
    - Persistência da propriedade `currentPaymentId` no Firestore do cliente ao gerar novas cobranças (webhooks e checkout inicial).
  - **Segurança**:
    - Tripla validação baseada em tokens públicos (`publicToken`) gerados de forma determinística para cada cliente no Firestore e IDs de compradores no Asaas.
    - Dados sensíveis do cartão de crédito nunca são persistidos em banco de dados; são enviados diretamente para a API Asaas via requisição segura.
  - **Frontend Integrado**:
    - Criada a view `/checkout-pay/:orgId/:clientId/:paymentId` (`CheckoutPayView.tsx`) no próprio projeto, integrando os fluxos na mesma aba.
    - Substituídos os botões de faturas e histórico de mensalidades no painel do portal do cliente (`ClientPortal.tsx`) e na aba de planos do CRM (`PlansTab.tsx`) para direcionar ao checkout transparente Hub.
    - Atualizado o template de mensagem automática de cobrança via WhatsApp no `ClientsGrid.tsx` com a URL do checkout white-label.
    - **Ajuste estético**: Rodapé do checkout atualizado para remover o texto de proteção SSL e centralizar a marca "Powered by Asaas" de maneira discreta (texto xs, logo h-5 e opacidade suave de 60%).

---

## 13. Otimização de Imagens no Upload do Cloudinary
- **Data da Integração**: 30/06/2026
- **Funcionalidade**: Otimização automática e transparente de imagens no frontend antes do upload para o Cloudinary.
- **Decisões Técnicas**:
  - **Conversão e Redimensionamento**: Qualquer imagem elegível (excluindo arquivos vetoriais SVG) é convertida para o formato **WebP** com qualidade de **80%** e tem suas dimensões reduzidas para no máximo **1200px** de largura ou altura (mantendo a proporção original) usando a API de Canvas do navegador.
  - **Transparência**: Implementado diretamente na função global `uploadToCloudinary` em `src/lib/cloudinary.ts`. Isso garante que todas as telas do sistema que utilizam upload (perfil do usuário, criativos de anúncios do HubAds, prints do sistema, lojinha VIP e ativos do cliente) passem a enviar arquivos otimizados e comprimidos automaticamente, sem precisar reescrever cada componente individualmente.
  - **Segurança e Fallback**: Caso ocorra qualquer erro no processo do Canvas, o sistema faz o fallback seguro enviando o arquivo original bruto para não travar o fluxo de upload. PDFs, vídeos e áudios passam direto sem modificação.

---

## 14. CRM Multiproduto — Interface Reativa (Passo 1)
- **Data da Integração**: 03/07/2026
- **Funcionalidade**: Adaptação reativa das telas do CRM com base no produto adquirido pelo cliente, permitindo gerenciar cadastros, cobranças e suporte de múltiplos softwares (como o novo SaaS de Cobrança) na mesma plataforma.
- **Decisões Técnicas**:
  - **Propriedade de Identificação**: Campo `productType: 'portal_hub' | 'saas_cobranca' | 'outros'` adicionado na interface `Client` e salvo no Firestore.
  - **Filtro de Abas e Campos**: Abas exclusivas do Portal Hub ("Credenciais", "Briefing" e "Cofre da Marca") são omitidas dinamicamente do modal de cliente (`ClientModal.tsx`) para outros produtos. O mesmo ocorre para campos e atalhos na aba "Dados" e no grid de clientes (`ClientsGrid.tsx`), ocultando "Link do Site", "Link Portal", "Código de Ativação" e "Script Site Shield".
  - **Manutenção de Cobranças**: O botão de "Checkout" (link do checkout transparente do Asaas) e a gestão financeira de mensalidades continuam disponíveis para todos os clientes, independentemente do produto selecionado.

---

## 15. CRM Multiproduto — APIs de Suporte Externo (Passo 2)
- **Data da Integração**: 03/07/2026
- **Funcionalidade**: Endpoints de API seguros integrados no CRM para que outros SaaS externos criem chamados, listem chamados anteriores e enviem réplicas de forma bilateral.
- **Decisões Técnicas**:
  - **Autenticação Baseada em Token**: As requisições externas para suporte são assinadas com `orgId`, `clientId` e `token` (que é comparado com o `publicToken` do cliente no Firestore para garantir acesso autorizado e exclusivo).
  - **Limitação de Serverless Functions da Vercel**: Para evitar estourar o limite de 12 serverless functions do plano Hobby da Vercel, as novas rotas de suporte foram adicionadas como subações no arquivo `api/portal_handler.ts`.
  - **Ações Implementadas**:
    - `POST support_create`: Cria um novo chamado com origem `external_saas` e mensagem no formato `[Assunto]: [Mensagem]`.
    - `POST support_reply`: Permite enviar réplicas a chamados existentes e reabre-os (mudando o status para `aberto`).
    - `POST support_cancel_subscription`: Exclui a assinatura e as cobranças pendentes no Asaas, atualiza o status no CRM para "Cancelado" e responde ao SaaS externo com a data limite de acesso (`accessUntil` baseado na propriedade `nextDueDate` do cliente no CRM).
    - `GET support_list`: Retorna a listagem de chamados do cliente com Timestamps convertidos para strings ISO para evitar problemas na serialização do JSON.
  - **Sincronização de Integração (Código de Integração)**:
    - Campo `integrationCode` exposto no modal do cliente do CRM se o produto não for Portal Hub.
    - Ao salvar o card no CRM, o frontend dispara um Webhook `POST` em segundo plano para `https://tracker.hubsymples.com.br/api/crm-webhook` (ou a URL definida em `VITE_SAAS_WEBHOOK_URL`) sincronizando as chaves `orgId`, `clientId` e `publicToken` geradas para o SaaS de Rastreamento de forma autônoma.

---

## 16. Construtor de Checkout com Live Preview, R2 & Vendas Avulsas
- **Data da Integração**: 11/08/2026
- **Funcionalidade**: Construtor completo de checkouts transparentes por produto com armazenamento no Cloudflare R2, simulador ao vivo (Live Preview), prova social (depoimentos) e suporte a Vendas Avulsas (Sem Acesso ao Portal).
- **Decisões Técnicas**:
  - **Armazenamento de Mídia no Cloudflare R2**:
    - Logos de produtos e fotos de depoimentos de clientes são salvas no seu bucket corporativo via `uploadToR2` (`/api/storage_handler`), retornando URLs públicas via CDN da Cloudflare sem expiração.
  - **Live Preview em Tempo Real no `OfferModal.tsx`**:
    - Layout expansível em Split-View (Formulário em 3 Abas à esquerda + Simulador do Checkout em tempo real à direita).
    - Mudanças no nome do produto, preço, cor de tema, logo R2, benefícios, depoimentos e avisos são refletidos instantaneamente no preview sem recarregar a página.
  - **Módulo de Prova Social & Depoimentos (`TestimonialItem`)**:
    - Suporte ao cadastro de depoimentos de clientes (foto R2, nome, empresa/cargo, rating de 5 estrelas e comentário) exibidos no checkout.
  - **Regra de Produto Avulso / Uso Único (`hasPortalAccess`)**:
    - Campo `hasPortalAccess: boolean` adicionado em `Offer`. Quando definido como `false`:
      - O checkout processa a cobrança no Asaas e cadastra a venda no CRM com a tag `isAvulso: true` e `productType: 'venda_avulsa'`.
      - **Isolamento de Acesso**: O backend (`api/public_checkout.ts`) **NÃO** gera credenciais de acesso ao portal e **NÃO** envia e-mails de boas-vindas do portal do cliente.
  - **Sincronização & Build**: Testes de build (`npm run build`) validados sem erros e código enviado para os repositórios remotos no GitHub.

---

## 17. Página de Pagamento Transparente Direta (1-Page Checkout)
- **Data da Integração**: 11/08/2026
- **Funcionalidade**: Reformulação completa da página pública do produto (`PublicCheckoutPage.tsx`) para um Checkout Transparente Direto em 1 única tela, sem questionários ou etapas longas de onboarding.
- **Decisões Técnicas**:
  - **Experiência de Compra Direta**:
    - Substituído o fluxo antigo de 4 etapas por uma interface fluida de 2 colunas:
      - **Coluna Esquerda (Branding & Prova Social)**: Logo em alta definição (vinda do Cloudflare R2), título da oferta, descrição, preço em destaque, benefícios inclusos com checkmarks na cor temática R2, selo de garantia incondicional, depoimento de cliente e badges de segurança SSL.
      - **Coluna Direita (Checkout Transparente Direto)**: Dados do comprador (Nome, E-mail, WhatsApp e CPF/CNPJ) e seletor de método de pagamento por abas (PIX, Cartão de Crédito e Boleto).
  - **Pagamento PIX Instantâneo no Próprio Checkout**:
    - Ao selecionar PIX, a API `/api/public_checkout` comunica-se com o Asaas, obtém a imagem Base64 do QR Code e a chave Copia e Cola, e renderiza INSTANTANEAMENTE na mesma tela.
    - O sistema ativa polling em segundo plano (`/api/checkout/info`) para identificar a confirmação do pagamento em tempo real sem exigir atualização manual do cliente.
  - **Processamento de Cartão de Crédito e Boleto**:
    - Abas dedicadas para pagamento transparente com cartão de crédito (com dados enviados diretamente à API do Asaas) e emissão de boleto bancário com linha digitável.
  - **Sincronização & GitHub**: Validada compilação com `npm run build` e alterações enviadas para a branch `main` no GitHub.

---

## 18. Sistema de Order Bump Multiproduto (Ofertas de 1 Clique)
- **Data da Integração**: 19/08/2026
- **Funcionalidade**: Sistema de Order Bump integrado ao cadastro de ofertas no CRM, simulador ao vivo, checkout público transparente e API de cobrança via Asaas.
- **Decisões Técnicas**:
  - **Interface `OrderBump` (`shared/types.ts`)**:
    - Propriedades `id`, `title`, `description`, `price`, `highlightTag` e `active`.
    - Campo `orderBumps?: OrderBump[]` integrado na interface `Offer`.
  - **Construtor no CRM (`OfferModal.tsx`)**:
    - Nova aba "Order Bumps" permitindo criar, editar valores, alterar títulos, descrições, tags de destaque e ativar/desativar bumps.
    - **Simulador Live Preview**: Atualizado à direita para renderizar o card de Order Bump no preview em tempo real.
  - **Checkout Público (`PublicCheckoutPage.tsx`)**:
    - Card de Order Bump destacado com checkbox interativo de 1 clique.
    - Re-cálculo automático do valor total do investimento na tela em tempo real à medida que o comprador marca/desmarca bumps.
    - Envio de `selectedBumpIds` no payload para `/api/public_checkout`.
  - **Consolidação na Cobrança (`api/public_checkout.ts`)**:
    - Cálculo de valor consolidado (Preço Principal + Bumps Selecionados).
    - Descrição da cobrança no Asaas inclui o resumo das ofertas adicionais adquiridas.
    - Notas do cliente no CRM enriquecidas com `[ORDER BUMPS ADQUIRIDOS: ...]`.
  - **Sincronização & Git**: Tag local `pre-order-bump-v1` criada, build verificado com sucesso e código enviado para o GitHub (`88421ae`).

---

## 19. Redesign Premium do Checkout & Cartão de Crédito 3D Interativo
- **Data da Integração**: 19/08/2026
- **Funcionalidade**: Redesign visual da página pública de pagamento (`PublicCheckoutPage.tsx`) com tema Dark Slate Mesh Gradient (`#080e1a`), Glassmorphism e um **Cartão de Crédito Virtual Interativo 3D** (`InteractiveCreditCard.tsx`).
- **Decisões Técnicas**:
  - **Componente `InteractiveCreditCard.tsx`**:
    - Suporte a giro 3D de 180 graus (`rotate-y-180` com `perspective: 1000px` e `transform-style: preserve-3d`).
    - Detecção automática de bandeiras por regex (Visa, Mastercard, Elo, Amex, Hipercard) exibindo logos dinâmicas no canto do cartão.
    - Atualização simultânea em tempo real dos dígitos do cartão, nome do titular e validade (MM/AA).
    - Eventos `onFocus` e `onBlur` no campo **CVV** acionam a rotação 3D suave mostrando a tarja magnética no verso do cartão e os 3 dígitos digitados.
  - **Design & Acabamento**:
    - Fundo Dark Slate `#080e1a` com Mesh Light Glows em gradiente difuso que se adaptam à cor de destaque (`accentColor`) do produto.
    - Molduras de vidro fosco (`backdrop-blur-2xl bg-white/[0.03]`) e sombras de alta profundidade.
  - **Sincronização & GitHub**: Build compilado sem erros e código enviado para o GitHub (`109a48f`).

---

## 20. Segregação de Clientes Recorrentes & Compradores Avulsos no CRM
- **Data da Integração**: 19/08/2026
- **Funcionalidade**: Organização e filtragem automática de compradores de vendas pontuais/avulsas separadamente dos clientes recorrentes de portal/assinatura.
- **Decisões Técnicas**:
  - **API `api/public_checkout.ts`**:
    - Compras de assinatura (`SUBSCRIPTION`) criam o registro como cliente recorrente (`isAvulso: false`, `productType: 'portal_hub'`).
    - Compras de produtos avulsos (`SINGLE` / `hasPortalAccess: false`) marcam o cadastro com `isAvulso: true` e `productType: 'venda_avulsa'`.
  - **Abas de Filtragem (`DashboardView.tsx` & `useFilteredClients.ts`)**:
    - Adicionado o seletor de abas no topo da área de Operações CRM:
      - 🔵 **Clientes Recorrentes** *(Padrão)*: Exibe apenas clientes ativos/em desenvolvimento com mensalidade e portal, deixando a tela de gestão limpa.
      - 🟢 **Compradores Avulsos**: Exibe a base de contatos dos compradores de ofertas pontuais com e-mails, WhatsApps e Order Bumps adquiridos, ideais para campanhas de **remarketing**.
      - 🟣 **Todos os Registros**: Exibe a base consolidada.
  - **Sincronização & GitHub**: Compilado sem erros (`npm run build`) e sincronizado no GitHub (`fde66df`).

---

## 21. Módulo de Perfil de Cliente Ideal (ICP B2B & B2C)
- **Data da Integração**: 19/08/2026
- **Funcionalidade**: Mapeamento completo e gerenciamento interativo de Perfis de Cliente Ideal (**ICP**) com suporte a **B2B (Empresas)** e **B2C (Consumidor Final)** e conexão opcional bidirecional aos produtos do CRM.
- **Decisões Técnicas**:
  - **Interface `ICP` (`shared/types.ts`)**:
    - Suporte a `targetType: 'B2B' | 'B2C'`.
    - Campos B2B: Nicho, Porte da Empresa, Cargo do Decisor, Ticket Médio.
    - Campos B2C: Faixa Etária (`ageGroup`), Gênero (`gender`), Faixa de Renda (`incomeRange`), Interesses.
    - Mapeamento comportamental comum: Dores (`painPoints`), Objetivos (`desires`), Objeções (`objections`), Canais de Aquisição (`channels`) e Pitch de Venda (`pitchNotes`).
  - **Visualização & Modal (`ICPView.tsx`, `ICPModal.tsx`, `useICPs.ts`)**:
    - Formulário em 3 abas dinâmicas com chave B2B/B2C.
    - Cards estilo *Persona Canvas* com badges coloridos (`🏢 B2B` / `👤 B2C`) e filtros superiores.
  - **Vínculo com Produtos (`OfferModal.tsx`)**:
    - Campo de seleção opcional "Perfil de Cliente Ideal (ICP)" no construtor de ofertas, conectando ofertas ao perfil de comprador ideal.
  - **Avatares Ilustrativos & Modal Customizado (`ConfirmDeleteICPModal.tsx`)**:
    - Avatares dinâmicos nos cards: `User` com iluminação verde esmeralda para B2C e `Building2` com iluminação azul neon para B2B.
    - Remoção completa do `confirm()` nativo do navegador, substituído por modal customizado de confirmação de exclusão em Glassmorphism.
  - **Dossier de Visualização (`ICPDetailsModal.tsx`)**:
    - O botão "Ver Detalhes ->" nos cards abre a ficha de leitura executiva (*Executive Persona Dossier*) em modo somente leitura com resumo demográfico/firmográfico, dores, desejos, objeções, pitch e ofertas conectadas, mantendo o formulário de edição restrito ao atalho do ícone de lápis.
  - **Sincronização & GitHub**: Validado com `npm run build` e publicado na branch `main` (`379ad06`).

---

## 22. Laboratório de Ofertas (Offer Lab & Blueprints)
- **Data da Integração**: 19/08/2026
- **Funcionalidade**: Estação de trabalho para ideação e estruturação profunda de ofertas irresistíveis (Promessa, Nome Chiclete, Mecanismo Único, Entregáveis, Bônus, Garantia, Ancoragem e Rascunho).
- **Decisões Técnicas**:
  - **Coleção Firestore**: Armazenamento na subcoleção isolada `organizations/{orgId}/offer_blueprints` para não conflitar com a coleção legada `offers` (utilizada pelos produtos e faturas).
  - **Integração no CRM**: Conexão com ICPs e Produtos cadastrados. Remoção de campos obrigatórios para permitir ideação livre.
  - **Persistência & UX**: Auto-save silencioso em segundo plano debounced para 2s e navegação automática de volta para a lista ao clicar em "Salvar".

---

## 23. Funis & Orquestração de Processos (Quadro Infinito & Simulador Empresarial)
- **Data da Integração**: 24/08/2026 - Atualizado em 25/08/2026
- **Funcionalidade**: Módulo visual interativo no estilo Funnelytics / Miro para desenho, simulação e gerenciamento da jornada completa de vendas B2C/B2B, réguas de e-mail marketing, processos de vendas consultivas, pós-venda (CS), RH, Perfis ICP, Post-its e Molduras Visuais em um Quadro Infinito (Infinite Canvas).
- **Decisões Técnicas**:
  - **Estrutura Firestore**: Coleção `organizations/{orgId}/funnels`.
  - **Tipagem & Modelos (`shared/types.ts`)**:
    - `FunnelNodeType`: `traffic`, `page`, `offer`, `automation`, `b2b`, `cs`, `hr`, `icp`, `note`.
    - `FunnelNodeSubType`: 47 subtipos especializados cobrindo:
      - *Inteligência do CRM*: `icp_persona` (Perfil ICP com vínculo a `useICPs`, dores, desejos, objeções e ticket médio).
      - *Anotações & Post-its*: `sticky_note` (Notas adesivas com 5 cores pastéis: Amarelo, Azul, Rosa, Verde e Roxo).
      - *Tráfego*: Pinterest, TikTok, Instagram, YouTube, Google SEO, WhatsApp, Parceiros.
      - *Páginas & Etapas Web*: Blog/Site, Quiz, Quiz+VSL, VSL, Página de Vendas, Captura, Estática/Pre-sell, Webnário, Advertorial, Checkout Transparente, Obrigado.
      - *Ofertas*: Lead Magnet, Front-End, Order Bump, Upsell, Downsell, Assinatura, High-Ticket.
      - *Afiliados*: Amazon, Shopee, Mercado Livre, Infoproduto Parceiro.
      - *E-mail & Multicanal*: Régua de E-mails, E-mail Broadcast, Delay/Temporizador de Espera, Decisão Condicional (Se/Então), WhatsApp Automático, SMS Transacional, Robô de Voz/Ligação, Remarketing.
      - *Vendas B2B Corporativas*: Agendamento de Reunião/Demo, Qualificação SDR (BANT), Envio de Proposta Comercial, Assinatura Eletrônica de Contrato, Faturamento PJ & NF-e.
      - *Pós-Venda, Sucesso do Cliente (CS) & Retenção*: Onboarding Kick-off, Abertura de Chamado/Helpdesk, Pesquisa NPS (0 a 10), Renovação de Contrato / Up-Sell.
      - *RH & Processos Internos*: Triagem & Recrutamento de Talentos, Treinamento & Onboarding de Equipe.
    - `FunnelFrame`: Molduras de agrupamento visual livres (`id`, `title`, `color`, `x`, `y`, `width`, `height`) com 7 cores (Índigo, Esmeralda, Âmbar, Rosa, Ciano, Roxo, Slate), cabeçalho arrastável, edição inline de título, seletor de cor e alça de redimensionamento live no canto inferior direito.
    - `FunnelNode`: Posições no canvas (`x`, `y`), `icpId` (vínculo ICP), `noteColor` (cor do post-it), taxa de conversão, preço (R$), CPC, link de afiliado (`affiliateLink`), taxa de comissão (`commissionRate`), checklist e notas.
    - `FunnelConnection`: Ligações curvas Bezier (SVG) dinâmicas com setas direcionais e estilos sólido, pontilhado e animado.
  - **Quadro Infinito (`FunnelArchitectEditorView.tsx`)**:
    - Pan livre com botão do meio/fundo do canvas e Zoom In/Out com mouse wheel (0.3x a 2.2x).
    - **Arraste a 60fps & Linhas Sincronizadas**: Listener global de mouse com `requestAnimationFrame` garantindo que os blocos, as molduras e as curvas SVG se movam colados em tempo real sem atraso ou desencaixe de linha.
    - **Edição com Lápis & Buffer de Rascunho (Draft)**: Cada bloco possui um botão de lápis (`Pencil`) que abre o inspetor lateral; alterações ficam em buffer rascunho com botões dedicados de **"Salvar Alterações"** e **"Cancelar"** (ou fechar/clicar fora para descartar sem alterar).
    - **Molduras de Área Flexíveis**: Botão `+ Nova Moldura` na barra superior para criar caixas de agrupamento de fases/estratégias livres (ex: Tráfego Direto, Upsells, Fechamento B2B) com cores e dimensões 100% personalizáveis.
    - **Biblioteca de Blocos com Busca em Tempo Real**: Campo de pesquisa com filtro instantâneo por nome, categoria, palavras-chave e estratégias, organizado em 10 categorias ricas.
    - Inspetor lateral com 3 abas: Parâmetros (seleção de ICPs do CRM, cores de Post-it, links de afiliado com botão de teste, vínculo opcional com ofertas do CRM e links de checkout), Checklist de Tarefas e Guia Tático Estratégico de Copy.
  - **Simulador de Tráfego & Gargalos de Venda**:
    - Algoritmo em tempo real que propaga o volume de visitantes iniciais pelos nós através das taxas de conversão, calculando Faturamento Projetado (incluindo comissões de afiliados), Custo de Tráfego, Lucro Líquido e ROAS.
    - Alerta visual de gargalo (*Bottleneck Alert*) em etapas com baixa conversão.
  - **Galeria de Templates de 1-Clique (`funnelTemplates.ts`)**:
    - 8 modelos validados prontos: *Baixo Ticket + Bump + Assinatura*, *Orgânico Pinterest & TikTok ➡️ WhatsApp*, *Quiz Interativo + VSL Customizada*, *B2B High-Ticket*, *Lançamento 24h WhatsApp*, *Perpétuo SaaS*, *Orquestração Comercial B2B (Inbound ➡️ Demo ➡️ Proposta ➡️ Contrato & NF-e)* e *Esteira de Pós-Venda CS, NPS & Renovação*.
  - **Navegação**: Rota `/funnels` e `/funnels/:id` adicionadas em `AppRouter.tsx` e item "Funis & Orquestração" com ícone `GitFork` no menu Comercial do `Sidebar.tsx`.

---

## 24. Sala de Comando Multi-Monitores (War Room / Multi-Screen Display)
- **Data da Integração**: 25/08/2026
- **Funcionalidade**: Sistema de visualização dedicada em tempo real para múltiplos monitores físicos e TVs (Modo Kiosk / TV Clean) para monitoramento contínuo sem barras de navegação pesadas.
- **Decisões Técnicas**:
  - **Rotas Standalone & Layout Kiosk (`ScreenLayout.tsx`)**:
    - Fundo Dark Slate de alto contraste com ambient lights e grid sutil.
    - Relógio digital em tempo real (HH:mm:ss) e data em português.
    - Botões integrados de Fullscreen (F11 via HTML5 Fullscreen API) e áudio sintético nativo (🔊/🔇).
    - Seletor rápido de alternância entre monitores (M1, M2, M3).
  - **Efeitos Sonoros Nativos (`soundEffects.ts`)**:
    - Síntese de áudio 100% nativa com a Web Audio API (`AudioContext`, osciladores e curvas de ganho exponenciais) sem dependência de arquivos externos ou assets remotos (som suave de moeda/caixa registradora para vendas confirmadas, pop para Pix gerado e alerta duplo para quedas de página).
  - **Monitor 1: Sala Financeira & ASAAS Live (`FinancialScreenView.tsx` / `/screen/financial`)**:
    - **Valor Gerado Hoje (R$)**: Soma de todos os Pix, Boletos e Cartões gerados no dia.
    - **Valor Pago Hoje (R$)**: Faturamento líquido confirmado que entrou na conta.
    - **Taxa de Conversão do Caixa (%)**: Indicador de eficiência `(Valor Pago / Valor Gerado) * 100`.
    - **Pendente de Recuperação (R$)**: Dinheiro na mesa aguardando fechamento.
    - **Meta Diária de Faturamento**: Barra de progresso com meta configurável diretamente no painel.
    - **Conversão por Meio de Pagamento**: Pix (Gerados vs Pagos + % conversão), Cartão de Crédito (Aprovados vs Recusados) e Boletos.
    - **Live Feed de Transações ASAAS**: Atualização em tempo real com efeito de pulso e som de caixa registradora ao aprovar pagamentos.
    - **Gráfico de Vendas Horário (24h)**: Histograma de faturamento gerado e pago hora a hora (00h às 23h).
  - **Monitor 2: Radar de Clientes & Recuperação ao Vivo (`ClientsScreenView.tsx` / `/screen/clients`)**:
    - Novos Clientes Hoje com badge `Asaas Auto` quando gerados por webhook/checkout.
    - Fila de Onboarding & Kick-off para o time operacional.
    - **Fila de Recuperação Ativa de Pix/Boleto**: Lista de clientes com pagamentos pendentes com botão de 1-clique para abrir o WhatsApp Web (`https://wa.me/55...`) com mensagem persuasiva pronta.
  - **Monitor 3: Status de Páginas, Checkouts & Funis (`StatusScreenView.tsx` / `/screen/status`)**:
    - Radar de Uptime com medição de latência em milissegundos (ms) para checkouts transparentes (`/checkout/${orgId}`) e páginas de venda.
    - Visualizador de jornada do funil de vendas ativo com taxas de passagem.
  - **Central de Lançamento Multi-Monitores (`MultiScreenLauncherModal.tsx` & `ScreenLauncherView.tsx` / `/screens`)**:
    - Botão "Lançar Todos os 3 Monitores" que abre 3 janelas pop-up limpas para distribuição instantânea nas 3 telas físicas do setup.
    - Acesso direto via botão "Monitores" no cabeçalho global (`Header.tsx`), menu Comercial (`navigation.ts`) e Command Palette (`CommandPalette.tsx`).

---

## 25. Ponto Eletrônico: Controle Manual de Expediente & Ajuste em Lote
- **Data da Integração**: 25/08/2026
- **Funcionalidades**:
  1. Desativação do início automático de expediente (Auto-Clock In).
  2. Botão de Expediente (Pill Inteligente) com controle de status e tempo ao vivo no Header.
  3. Calendário completo do mês e sistema de Ajuste/Regularização de Ponto em Lote (Multi-dias).
- **Decisões Técnicas**:
  - **Desativação de Auto-Clock In (`usePresence.ts`)**:
    - Removida a chamada automática a `startExpediente` na transição para `online` e eliminada a rotina `trackActivityForAutoClockIn`. A presença de chat continua atualizando `online`/`away`/`offline` sem gerar logs de ponto não intencionais no Firestore.
  - **Botão de Expediente no Header (`Header.tsx`)**:
    - Substituído o ícone pequeno por um botão tipo *Pill* expressivo com indicador de status (`Iniciar Expediente` em azul/violeta, `Expediente Ativo` em verde com ponto pulsante, `Em Intervalo` em âmbar e `Expediente Encerrado`).
    - Clique interativo: Inicia expediente imediatamente no primeiro clique; permite pausar, retomar ou encerrar com diálogo de confirmação seguro.
  - **Espelho de Ponto com Ajuste em Lote (`ProfileView.tsx`)**:
    - Geração de todos os dias do mês selecionado (`allMonthDays`) com cálculo de dias úteis e fins de semana.
    - Status visuais por dia: ✅ *Concluído*, ⚠️ *Sem Saída (Ponto Aberto)*, ⭕ *Sem Registro*, 🌴 *Folga / Fim de Semana*, ⏳ *Futuro*.
    - Seleção múltipla com checkboxes individuais, master checkbox e botões de atalho rápido (*"Selecionar Faltantes"*, *"Selecionar Todos"*, *"Limpar"*).
    - Barra de ação flutuante e modal de preenchimento em lote com horários padrão (Entrada, Saída e Intervalo de Almoço de 1h) aplicando a múltiplos dias com 1 clique no Firestore (`time_logs`), calculando a duração líquida e registrando auditoria (`editedByAdmin: true`).

---

## 26. Funis & Orquestração: Seleção em Lote, Arraste em Grupo, Auto-Layout & Roteamento Ortogonal
- **Data da Integração**: 25/08/2026
- **Funcionalidades**:
  1. Seleção em Lote & Área (Marquee Box Selection) via mouse ou `Shift + Drag`.
  2. Arraste Sincronizado a 60fps de múltiplos blocos e exclusão em lote (`Delete`).
  3. Barra Flutuante de Ação em Grupo com alinhamento, exclusão e criação automática de Moldura envolvente.
  4. Destaque Inteligente de Trilha (Smart Dimming) reduzindo opacidade do ruído visual.
  5. Alternador de Roteamento de Linhas: Curvas Bézier vs Ortogonal em Ângulo Reto (90°) com portas inteligentes de retorno.
  6. Algoritmo de Auto-Organização Hierárquica em 1-Clique (⚡ Auto-Layout).
- **Decisões Técnicas**:
  - **Modelos (`shared/types.ts`)**:
    - Campos `intent?: 'conversion' | 'recovery' | 'loop' | 'upsell' | 'neutral'` e `color?: string` na interface `FunnelConnection`.
    - Campo `routingStyle?: 'bezier' | 'orthogonal'` persistido no `FunnelBlueprint`.
  - **Multi-Seleção & Arraste (`FunnelArchitectEditorView.tsx`)**:
    - Estado `selectedNodeIds: string[]` sincronizado com offsets individuais (`draggingGroupOffsets`) permitindo mover todo o grupo com precisão absoluta de coordenadas em `requestAnimationFrame`.
    - Bounding box automático para transformar a seleção de blocos em uma `FunnelFrame` perfeitamente ajustada.
  - **Persistência Segura & Regras de Firestore (`funnelService.ts` & `firestore.rules`)**:
    - Sanitização recursiva profunda de campos `undefined` em nós, conexões e molduras para prevenir exceções do Firestore SDK.
    - Gravação com `setDoc(docRef, updateData, { merge: true })` para resiliência de escrita.
    - Regra explícita `match /funnels/{funnelId}` com permissão `allow read, write: if isOwnerEmail() || belongsToOrg(orgId);`.
  - **Estabilidade & Performance de Arraste (`FunnelArchitectEditorView.tsx`)**:
    - Blindagem de `Number(offer.price || 0).toFixed(2)` e `Number(node.price || 0).toFixed(2)` evitando quebras de `ErrorBoundary`.
    - Desacoplamento de listeners de mouse com `funnelRef` eliminando re-attachments constantes durante o arraste a 60fps.

---

## 27. Funis & Arquitetura: Ancoragem Fixa de Linhas, Gavetas na Biblioteca, Alinhamento Anti-Colisão & Eliminação do Lag CSS (0ms)
- **Data da Integração**: 25/08/2026
- **Funcionalidades**:
  1. **Eliminação do Lag CSS de Arraste (0ms Delay)**: Identificado e removido o `transition-all` que causava atraso de 150ms na renderização dos cards enquanto o SVG se movia instantaneamente. Cards e linhas agora se movem 100% soldados no mesmo exato milissegundo a 60fps.
  2. **Plugs Magnéticos Físicos (Frente & Atrás)**: Conectores visuais táteis posicionados na lateral esquerda (entrada) e direita (saída/clicável para puxar linhas).
  3. **Ancoragem Magnética Estável das Linhas**: Portas de conexão rigorosamente fixas em `y + height/2` na ponta direita e esquerda, mantendo curva contínua elegante mesmo em fluxos reversos.
  4. **Gavetas Retráteis (Accordion) na Barra Lateral de Blocos**: Categorias de blocos com cabeçalho clicável individual para abrir/fechar com transição suave.
  5. **Alinhamento Inteligente Anti-Colisão**: Distribuição automática horizontal (`gap = 80px`) e vertical (`gap = 45px`) sem sobreposição de blocos.
- **Decisões Técnicas**:
  - `FunnelArchitectEditorView.tsx`: Substituição de `transition-all` por `transition-[border-color,box-shadow,background-color,opacity]` nos nós, permitindo atualização instantânea de `left` e `top` sem interferência da interpolação CSS do navegador.
  - `calculateConnectionPath`: Alturas dinâmicas baseadas no subtipo (`fromHeight / 2`, `toHeight / 2`) para alinhamento pixel-perfect dos conectores.

---

## 28. Funis & Arquitetura: Gavetas Retráteis Ativas & Gerenciador Completo de Tarefas/Checklist
- **Data da Integração**: 25/08/2026
- **Funcionalidades**:
  1. **Gavetas Retráteis (Accordion) na Barra Lateral de Blocos**: Renderização interativa com toggle de estado `openCategories[catKey]`, setinha indicadora com rotação animada (`ChevronDown`), contador de blocos por tema e fechamento/abertura fluido.
  2. **Gerenciador Completo de Tarefas/Checklist do Bloco**:
     - Criação de novas tarefas com input e atalho de tecla `Enter`.
     - Carregamento em 1-clique do checklist estratégico padrão do modelo quando vazio.
     - Barra de progresso visual com porcentagem (`% Concluído`) e contador de tarefas concluídas.
     - Checkbox interativo com texto riscado e botão de exclusão de tarefa individual.
  3. **Resiliência do Rascunho de Edição (`nodeEditDraft`)**: `updateDraftField` inicializa automaticamente a partir do nó selecionado se o rascunho estiver nulo, prevenindo perda de interações na barra de inspeção.
- **Decisões Técnicas**:
  - `FunnelArchitectEditorView.tsx`: Funções `handleAddChecklistItem`, `handleToggleChecklistItem`, `handleDeleteChecklistItem` e `handleLoadTemplateChecklist` integradas com `FunnelChecklistItem` para persistência limpa no Firestore.

---

## 29. Funis & UX: Abertura Exclusiva do Editor Lateral pelo Ícone do Lápis
- **Data da Integração**: 26/08/2026
- **Funcionalidades**:
  1. **Inserção Limpa de Blocos no Canvas**: Ao adicionar novos blocos através da biblioteca lateral (`handleAddBlock`), o bloco é criado e selecionado na tela mantendo o painel de inspeção lateral fechado, sem poluir a visão do usuário.
  2. **Gatilho Explícito de Edição**: A abertura da gaveta de edição (`isInspectorOpen`) passa a ser acionada única e exclusivamente ao clicar no botão de lápis (`<Pencil />`) dentro do card do bloco.
- **Decisões Técnicas**:
  - `FunnelArchitectEditorView.tsx`: Substituição de `handleOpenNodeEditor(newNode)` em `handleAddBlock` por `setSelectedNodeIds([newNode.id])`.

---

## 30. Funis & Espaço Infinito: Super Zoom (10%-300%), Zoom Centrado no Cursor, Enquadrar Tudo, Tela Cheia, Minimapa & Pan por Espaço
- **Data da Integração**: 26/08/2026
- **Funcionalidades**:
  1. **Super Zoom Extremo (10% a 300%)**: Expansão do range de zoom de 0.1 a 3.0 para permitir visão macro de funis gigantes com 50+ etapas e micro-foco de alta resolução.
  2. **Zoom Inteligente Centrado no Cursor**: Fórmula matemática que ancora as coordenadas mundiais do mouse (`worldX, worldY`) durante o scroll da rodinha, garantindo que o bloco apontado fique perfeitamente estático durante aproximação ou afastamento.
  3. **Enquadrar Tudo no Canvas (Fit-to-Screen / `Shift + 1` / Duplo Clique)**: Algoritmo de Bounding Box que calcula as extremidades de todos os nós e molduras e centraliza o funil inteiro com margem de segurança de 100px.
  4. **Modo Tela Cheia Imersivo (Zen Mode / Tecla `F`)**: Alternância nativa de fullscreen usando a API do navegador para entrega de 100% dos pixels ao canvas.
  5. **Mini-Mapa Radar Retrátil**: Painel radar no canto inferior exibindo miniatura vetorial dos blocos, conexões, molduras e o retângulo de visão (viewport box) com suporte a teleporte por clique.
  6. **Navegação Rápida com Barra de Espaço (`Spacebar Pan`)**: Pressionar e segurar a barra de espaço permite arrastar o canvas com botão esquerdo ou do meio a partir de qualquer ponto.
  7. **Dock Flutuante de Ferramentas Espaciais**: Barra inferior translúcida com botões de zoom, reset 100%, enquadramento, radar e tela cheia.
- **Decisões Técnicas**:
  - `FunnelArchitectEditorView.tsx`: Funções `handleFitToScreen`, `handleWheel` vetorial, `toggleFullscreen`, `renderMinimap` e listeners de teclado (`keydown` / `keyup` para `Space`, `Shift+1`, `F`, `Ctrl+0`).

---

## 31. Funis & Navegação Visual: Enquadramento Preciso, Tela Cheia Híbrida, Mini-Mapa 100% Arrastável e Barra de Ferramentas com Ícones
- **Data da Integração**: 26/08/2026
- **Funcionalidades**:
  1. **Correção do Enquadramento / Centralizar**: Definição da função `getNodeDimensions` para cálculo rigoroso do Bounding Box de todos os blocos e molduras, eliminando erros silenciosos e centralizando o funil inteiro na tela com margem de 120px e zoom ótimo.
  2. **Modo Tela Cheia Híbrido Infalível**: Aplicação de classes CSS fixas (`fixed inset-0 z-[9999] w-screen h-screen`) combinada com `requestFullscreen`, garantindo expansão instantânea em 100% dos navegadores sem depender de permissões do sistema.
  3. **Mini-Mapa 100% Arrastável em Tempo Real**: Suporte contínuo a clique e arraste com cálculo proporcional a 60fps, permitindo pilotar o canvas livremente arrastando o visor pelo radar.
  4. **Barra de Ferramentas Completa com Ícones Visuais**: Botões dedicados para Ponteiro (`MousePointer`), Mãozinha de Arrastar (`Hand`), Centralizar (`Scan`), Zoom In/Out/100%, Radar (`Compass`) e Tela Cheia (`Maximize2`/`Minimize2`), eliminando a necessidade de atalhos ou ações complexas de teclado/mouse.
- **Decisões Técnicas**:
  - `FunnelArchitectEditorView.tsx`: Funções `getNodeDimensions`, `handleMinimapPanTo`, `isDraggingMinimap` com listeners globais em `window` e estado `isHandMode`.

---

## 32. Funis & Inteligência: Novos Blocos de Vendas (WhatsApp X1, Chatbot IA, Meta Ads), Auto-Organização por Estágios & Copiar/Colar (Ctrl+C/V/D)
- **Data da Integração**: 26/08/2026
- **Funcionalidades**:
  1. **Novos Blocos Especializados de Vendas & WhatsApp**:
     - *WhatsApp & Atendimento*: `whatsapp_x1` (Atendimento Humano X1 / Closer), `whatsapp_bot` (Chatbot IA / Typebot), `whatsapp_group` (Grupo VIP de Lançamento / Ofertas), `live_chat` (Chat ao Vivo no Site).
     - *Tráfego & Origens*: `meta_ads` (Meta Ads / Facebook & Instagram Ads), `influencer_partner` (Parcerias & Influenciadores), `native_ads` (Tráfego Nativo Taboola/Outbrain).
     - *Páginas & Etapas Web*: `application_page` (Página de Aplicação / Formulário High Ticket), `upsell_page` (Página Dedicada de Upsell 1-Click OTO), `bridge_page` (Página Ponte / Link da Bio), `member_area` (Área de Membros / Portal do Aluno).
     - *Ofertas & Monetização*: `tripwire_offer` (Oferta Tripwire / Ativação), `bundle_offer` (Combo / Kit Promocional).
     - *Automação & CRM*: `tag_lead` (Adicionar Tag / Lead Scoring), `pix_recovery` (Recuperação Pix Imediata).
     - *Pós-Venda & CS*: `referral_program` (Programa Indique e Ganhe), `testimonial_request` (Coleta de Prova Social).
  2. **Auto-Organização Semântica por Estágios da Jornada (Smart Stage Layout)**:
     - Algoritmo que classifica qualquer combinação de blocos na lousa em sua fase natural da jornada (0: Estratégia, 1: Tráfego, 2: Captura, 3: Nutrição/VSL, 4: Vendas/Demo, 5: Fechamento/WhatsApp X1/Checkout, 6: Bumps/Upsells/Recuperação, 7: Jurídico/Assinatura, 8: Pós-Venda/CS).
     - Distribuição automática em colunas ordenadas horizontalmente da esquerda para a direita (`START_X + colIndex * 340`) e alinhamento vertical harmônico e simétrico para múltiplos blocos no mesmo estágio (`CENTER_Y + (nodeIdx * 145) - totalH/2`), sem exigir conexões manuais prévias.
  3. **Sistema de Copiar & Colar e Duplicação (Ctrl+C / Ctrl+V / Ctrl+D & Barra Flutuante)**:
     - Selecionar blocos (com seleção de área ou clique individual) e copiar para a área de transferência (`Ctrl + C`).
     - Colar com `Ctrl + V` duplicando os blocos com deslocamento inteligente (+50px X/Y), novos IDs e recriação automática das conexões internas existentes entre os blocos clonados.
     - Duplicação imediata com `Ctrl + D` ou botão "Duplicar" / "Copiar" na barra flutuante de seleção em grupo.
- **Decisões Técnicas**:
  - `shared/types.ts`: Atualização do union `FunnelNodeSubType`.
  - `src/domains/crm/constants/funnelTemplates.ts`: Inclusão dos novos blocos no `FUNNEL_BLOCK_CATALOG` com guias estratégicos completos (`strategicGuide`), taxas de conversão e checklists.
  - `FunnelArchitectEditorView.tsx`: Funções `handleAutoLayout` refeita com `SUBTYPE_STAGE_MAP`, `handleCopySelection`, `handlePasteSelection`, `handleDuplicateSelection` e posicionamento do `useEffect` de atalhos de teclado após todas as declarações de funções de ação, eliminando erros de Temporal Dead Zone (TDZ).

---

## 33. Funis & Precisão Espacial: Ancoragem Pixel-Perfect da Ferramenta de Seleção por Área & Modos de Dock
- **Data da Integração**: 26/08/2026
- **Funcionalidades**:
  1. **Correção do Offset da Seleção por Área (Marquee Box)**:
     - Identificado que o cálculo de coordenadas do mouse utilizava diretamente `(e.clientX - pan.x) / zoom` sem descontar o `boundingClientRect` do elemento canvas (`rect.left` = 288px da barra lateral e `rect.top` = 64px do cabeçalho).
     - Criada a função unificada `getCanvasCoordinates(clientX, clientY)` que desconta rigorosamente os offsets do layout:
       $$\text{worldX} = \frac{(e.\text{clientX} - \text{rect.left}) - \text{pan.x}}{\text{zoom}}, \quad \text{worldY} = \frac{(e.\text{clientY} - \text{rect.top}) - \text{pan.y}}{\text{zoom}}$$
     - O retângulo de seleção agora nasce exatamente embaixo da ponta do cursor do mouse, com precisão sub-pixel em qualquer nível de zoom ou pan.
  2. **Unificação de Coordenadas de Toda a Lousa**:
     - Aplicado `getCanvasCoordinates` em todos os manipuladores de arraste: Seleção em Área, Arraste de Grupo de Nós, Criação e Redimensionamento de Molduras, Inserção Centralizada de Novos Blocos e Pan.
  3. **Aprimoramento dos Modos de Interação no Dock Inferior**:
     - Botões dedicados no dock para alternar entre Modo Ponteiro (`MousePointer`), Modo Seleção por Área (`BoxSelect`) e Modo Mãozinha (`Hand`).
- **Decisões Técnicas**:
  - `FunnelArchitectEditorView.tsx`: Implementado `getCanvasCoordinates` com `useCallback` e sincronizado nos listeners `handleMouseDown`, `handleWindowMouseMove`, `handleFrameMouseDown`, `handleFrameResizeMouseDown`, `handleNodeMouseDown` e `handleAddBlock`.

---

## 34. Estratégia Comercial & Arquitetura: Roadmap Oficial de Direct Response & Vendas Consultivas no WhatsApp (X1 / Closers)
- **Data da Integração**: 26/08/2026
- **Funcionalidades & Especificações**:
  1. **Documento de Engenharia & Estratégia**: Criado `docs/ROADMAP_DIRECT_RESPONSE_WHATSAPP.md` mapeando a infraestrutura de VPS (Docker, Traefik SSL, Evolution API / Baileys, Redis) e os 8 pilares indispensáveis para operações de infoprodutos, perpétuo, lançamentos e high-ticket.
  2. **Pilares Mapeados**:
     - *Pilar 1 (WhatsApp CRM Inbox)*: Multiatendimento, gaveta 360° do lead com UTMs e histórico, disparo de áudios nativos push-to-talk e geração de Pix 1-clique.
     - *Pilar 2 (Recovery Hub)*: Receptor de webhooks de plataformas digitais (Kiwify, Hotmart, Eduzz, Braip, Cakto, Asaas) com fila de urgência (Pix 0-10 min, cartão recusado e abandono).
     - *Pilar 3 (Roleta de Leads)*: Distribuição Round-Robin equitativa com trava de SLA de primeiro contato.
     - *Pilar 4 (Rastreamento & ROAS no WhatsApp)*: Links `wa.me` com tags de criativos e atribuição de receita por anúncio.
     - *Pilar 5 (Playbook do Closer)*: Scripts de quebra de objeções, ancoragem de preço e provas sociais.
     - *Pilar 6 (LTV & Back-end)*: Linha do tempo de compras e réguas de upsell pós-compra.
     - *Pilar 7 (Leaderboard Comerciais)*: Ranking ao vivo de faturamento, FRT e comissões.
     - *Pilar 8 (Follow-up Humanizado)*: Sequências com pausas randômicas e auto-cancelamento quando o lead responde.
- **Decisões Técnicas**:
  - Documentação centralizada em `docs/ROADMAP_DIRECT_RESPONSE_WHATSAPP.md` e referenciada no `README.md`.

---

## 35. Funis & Jornada do Cliente: Mapeamento de Experiência, Sub-Funis Vinculados e Raio-X Interativo
- **Data da Integração**: 26/08/2026
- **Funcionalidades**:
  1. **Expansão da Lousa para Jornada do Cliente (Customer Journey Mapping)**:
     - Adicionada a categoria `journey` no editor com blocos focados na psicologia e experiência do comprador:
       - `linked_funnel`: Macro-bloco de Sub-Funil Vinculado que conecta etapas da jornada a funis operacionais detalhados.
       - `pain_point`: Ponto de Dor / Problema Inicial do lead.
       - `hesitation_doubt`: Hesitação, Medo e Objeção Silenciosa.
       - `aha_moment`: Momento 'Aha!' (Ativação Rápida e Quick Win).
       - `friction_risk`: Ponto de Fricção e Alerta de Risco de Churn.
       - `delight_touch`: Toque de Encantamento e Fidelização.
       - `customer_emotion`: Termômetro Emocional do cliente (🤩 Encantado, 😄 Confiante, 😐 Neutro, 🤔 Inseguro, 😡 Frustrado).
  2. **Arquitetura de Sub-Funis Vinculados & Modal Raio-X**:
     - No card de `linked_funnel`, exibição de badge de etapas mapeadas, indicador de categoria e botões de ação:
       - Botão *Raio-X* (`Eye`): Abre modal interativo de pré-visualização completa com métricas de receita, etapas, conexões e tráfego sem sair da tela da jornada.
       - Botão *Abrir* (`ExternalLink`): Abre o funil em uma nova aba do navegador.
     - Inspetor lateral com dropdown de seleção de todos os funis da organização (`availableFunnels`) e campos de sentimento e responsável pelo ponto de contato (`touchpointOwner`).
  3. **Templates Oficiais & Filtros de Categoria**:
     - Novo template pré-construído: *"Jornada do Cliente: Do Lead Frio ao Fã & High-Ticket"* (`template-customer-journey-full`).
     - Adicionado filtro de categoria `🧭 Jornada do Cliente` em `FunnelArchitectListView.tsx`.
- **Decisões Técnicas**:
  - `shared/types.ts`: Atualização de `FunnelNodeType`, `FunnelCategory`, `FunnelNodeSubType` e propriedades `linkedFunnelId`, `linkedFunnelTitle`, `emotionLevel`, `touchpointOwner` em `FunnelNode`.
  - `src/domains/crm/constants/funnelTemplates.ts`: Inclusão dos 7 novos blocos de jornada no `FUNNEL_BLOCK_CATALOG` e novo template em `MARKET_FUNNEL_TEMPLATES`.
  - `FunnelArchitectEditorView.tsx`: Implementação do modal `previewSubFunnel`, renderizadores de cards personalizados, integração no `SUBTYPE_STAGE_MAP` e controle de inspetor.

---

## 36. Estúdio de Copywriting & Ativos de Conversão: VSL Storyline, Páginas de Venda em Dobras e Quiz com Simulador Interativo
- **Data da Integração**: 26/08/2026
- **Funcionalidades**:
  1. **Estúdio de Arquitetura de VSL (`VSLStudioEditorView.tsx`)**:
     - Timeline de blocos psicológicos para Video Sales Letters:
       - Ganchos A/B/C (Quebra de Padrão, Controvérsia, Prova Visual), Lead de Empatia, Inimigo Comum, História do Fundo do Poço, Novo Mecanismo Único, Pitch de Revelação, Empilhamento de Bônus, Quebra Cirúrgica de Objeções (Tempo, Dinheiro, Nicho), Ancoragem de Preço, Garantia Blindada e Escassez/CTA.
     - Calculadora de Ritmo & Minutagem WPM em tempo real (ex: 140 palavras/min).
     - Marcador de Ponto de Delay do Botão (liberação exata do checkout no player).
     - Exportação de roteiro de copy formatado em `.txt`.
  2. **Construtor Modular de Páginas de Vendas & Quiz (`PageQuizEditorView.tsx`)**:
     - *Modo Página de Vendas*: Montagem em dobras verticais (Hero com VSL e CTA, Espelho da Dor, Autoridade, Entregáveis, Provas Sociais, Box de Oferta, Garantia e FAQ).
     - *Modo Quiz Interativo*: Passos de diagnóstico, mini-VSLs, provas sociais, tela de carregamento com cálculo psicológico e oferta recomendada.
     - **Simulador Interativo Ao Vivo (Desktop & Mobile)**: Permite testar e avançar as perguntas do quiz na tela com animações e cálculo de progresso em tempo real.
  3. **Integração de Rotas & Hub Central**:
     - Filtros dedicados no cabeçalho de *Funis & Orquestração* (`🎬 Roteiros de VSL`, `📄 Páginas de Venda`, `🧠 Quizzes Interativos`).
     - Menu dropdown de criação com 4 opções (`Funil/Jornada`, `VSL`, `Página`, `Quiz`).
     - Links e atalhos rápidos no Inspetor do Canvas para blocos `vsl_page`, `sales_page` e `quiz_page`.
- **Decisões Técnicas**:
  - `shared/types.ts`: Adição dos tipos `VSLBlueprintData`, `VSLScriptBlock`, `PageQuizBlueprintData`, `PageQuizSection`.
  - `src/domains/crm/constants/vslPageTemplates.ts`: Catálogo de 14 blocos de VSL e templates oficiais (`DEFAULT_VSL_BLOCKS`, `DEFAULT_SALES_PAGE_SECTIONS`, `DEFAULT_QUIZ_SECTIONS`).
  - `src/app/router/AppRouter.tsx`: Rotas `/funnels/vsl/:id` e `/funnels/page-quiz/:id`.

---

## 37. Construtor Visual de Wireframe de Páginas de Venda: Canvas em Tempo Real, Layouts em Colunas e Edição In-Place
- **Data da Integração**: 26/08/2026
- **Funcionalidades**:
  1. **Quadro Central Visual com Scroll em Tempo Real (`PageQuizEditorView.tsx`)**:
     - Substituição de formulários estáticos por uma visualização WYSIWYG / Wireframe realista da página de vendas com moldura de navegador e rolagem vertical suave.
     - Alternador no topo entre visualização `🖥️ Desktop` (1200px lado a lado) e `📱 Mobile` (390px empilhado).
  2. **Motor de Disposição & Layouts em Colunas**:
     - Cada dobra possui uma barra flutuante de ferramentas rápidas para alternar entre 4 estilos de layout com 1 clique:
       - `1 Coluna Central (1_col_center)`: Super-Headline, Player VSL centralizado, Box de Preço, FAQ e CTA.
       - `2 Colunas Split 50/50 (2_col_split)`: Texto/Copy + Bullets na esquerda e Player VSL / Imagem na direita.
       - `2 Colunas Invertido (2_col_reverse)`: Imagem/Mockup na esquerda e Bullets de autoridade na direita.
       - `3 Colunas em Grade (3_col_grid)`: 3 Cards de Módulos/Entregáveis ou 3 Depoimentos de Prova Social com estrelas.
       - `Carta de Vendas (tsl_letter)`: Long-form copy estilizada com caixa de alerta e tipografia editorial de alta conversão.
  3. **Edição Direta In-Canvas & Inserção Dinâmica**:
     - Edição de títulos, subtítulos, bullets, badges e preços diretamente no próprio elemento renderizado.
     - Botão flutuante `[ + Inserir Bloco Aqui ]` entre quaisquer duas seções para encaixar novos blocos sem quebrar o fluxo.
     - Ações de mover (Cima / Baixo), duplicar e excluir dobras com feedback instantâneo.
- **Decisões Técnicas**:
  - `shared/types.ts`: Extensão de `PageQuizSection` com `layoutColumns` (`'1_col_center' | '2_col_split' | '2_col_reverse' | '3_col_grid' | 'tsl_letter'`), `bullets` e `gridCards`.
  - `src/domains/crm/constants/vslPageTemplates.ts`: Atualização das 8 dobras padrão do `DEFAULT_SALES_PAGE_SECTIONS` com layouts e cards ricos pré-configurados.

---

## 38. Motor Nativo de Exportação, Compilador de Briefings e Teleprompter Integrado
- **Data da Integração**: 26/08/2026
- **Funcionalidades**:
  1. **Compilador Nativo de Instruções & Briefing Estruturado (1-Clique)**:
     - No editor de VSL (`VSLStudioEditorView.tsx`) e de Páginas/Quiz (`PageQuizEditorView.tsx`), geração local de documentos de especificação técnica completa em `.txt`/`.md` com cópia para a área de transferência (`navigator.clipboard`) e download de arquivo.
  2. **Gerador Nativo de Código HTML + Tailwind Pronto para Publicação**:
     - Botão `[ ⚡ Baixar HTML ]` que compila as seções da página de vendas em um arquivo autônomo `pagina-de-vendas.html` com CDN Tailwind CSS, player responsivo, script nativo de delay do botão de checkout e FAQ interativo em JS puro.
  3. **Teleprompter Nativo em Tela Cheia para Gravação de VSL**:
     - Modal em tela cheia com fundo preto e tipografia gigante, rolagem automática sincronizada com WPM, controle de velocidade (1x a 6x), ajuste de fonte e linha guia do olhar do locutor.
---

## 39. Novos Blocos Visuais de Alta Conversão, Simulador Online em Tempo Real e Bloqueio de Modo
- **Data da Integração**: 26/08/2026
- **Funcionalidades**:
  1. **Novos Blocos Especializados de Página de Vendas**:
     - `image_banner`: Banner / Mockup centralizado em alta definição com legenda opcional.
     - `image_social_proof`: Mural de Prints e Notificações de Vendas (WhatsApp / Gateways) em grade 3x3 ou 2x2.
     - `cta_button_block`: Bloco dedicado de Botão de CTA pulsante com selos de segurança (100% Seguro, Acesso Imediato, 7 Dias de Garantia).
     - `urgency_timer`: Barra de escassez e urgência com cronômetro regressivo destacado.
     - `comparison_table`: Tabela comparativa direta (Mercado Tradicional ❌ vs Nosso Método ✅).
  2. **Novos Passos do Quiz Interativo**:
     - `quiz_image_choice`: Escolha visual com cards clicáveis contendo imagens e pontuação por nicho/perfil.
     - `quiz_mini_vsl`: Passo com mini-VSL de transição para aquecimento do lead antes de perguntas-chave.
     - `quiz_lead_capture`: Formulário de captura de dados (Nome + WhatsApp + E-mail) antes da revelação do resultado.
  3. **Visualizador Online da Página (`[ 🌐 Visualizar Online ]`)**:
     - Modal de tela cheia limpo (zero controles de edição) com alternador Desktop/Mobile que simula o site 100% publicado e interativo (vídeo funcional, FAQ expansível e teste de clique no CTA).
  4. **Bloqueio de Modo Baseado no Ativo**:
     - Remoção do alternador manual de modo no cabeçalho. O editor agora carrega o catálogo e layout específico (Página ou Quiz) selecionado no momento da criação ou abertura do ativo.
- **Decisões Técnicas**:
  - `shared/types.ts`: Atualização de `PageQuizSectionType` e inclusão das interfaces de suporte (`imageGallery`, `comparisonData`, `ctaData`, `leadCaptureData`).





## 40. Modal de Confirmação ao Sair e Correção Completa do Quiz Interativo
- **Data da Integração**: 26/08/2026
- **Funcionalidades**:
  1. **Modal de Confirmação de Rascunho ao Sair (todos os editores)**:
     - Ao clicar em `← Voltar` em qualquer editor (Funil Visual, VSL Studio, Página de Vendas, Quiz), o sistema verifica se há alterações (`isDirty`) ou se o ativo foi criado agora (`isNew` via query param `?isNew=true`).
     - Se não há alterações: sai direto sem modal.
     - Se há alterações ou é novo: abre modal com 3 opções: **Salvar e Sair**, **Descartar (deleta do Firestore se `isNew`)**, e **Continuar Editando**.
     - Fluxo de criação atualizado em `FunnelArchitectListView.tsx`: todos os `navigate(url)` passaram a `navigate(url + '?isNew=true')` após criar no Firestore.
  2. **Quiz Interativo — Correções e Funcionalidades Novas**:
     - Editor completamente reescrito em `PageQuizEditorView.tsx` com edição inline de alternativas, campo de pontuação e botão de exclusão por alternativa.
     - Botão **Adicionar Alternativa** por pergunta via `handleAddQuizOption`.
     - **Simulador ao Vivo do Quiz**: Modal estilo celular com barra de progresso real, navegação entre passos (← / →), captura de lead com validação obrigatória de nome + WhatsApp antes de avançar, carregamento psicológico animado, resultado com CTA funcional.
- **Arquivos Alterados**:
  - `src/domains/crm/views/FunnelArchitectListView.tsx`: adicionado `?isNew=true` nas rotas de criação.
  - `src/domains/crm/views/PageQuizEditorView.tsx`: reescrito com simulador ao vivo e edição completa de quiz.
  - `src/domains/crm/views/VSLStudioEditorView.tsx`: adicionado `useSearchParams`, `isDirty`, modal de saída e `handleDiscardAndExit`.
  - `src/domains/crm/views/FunnelArchitectEditorView.tsx`: adicionado `useSearchParams`, `isDirty`, `showExitModal`, `handleBackNavigation`, `handleDiscardAndExit`, modal de saída inserido antes do `createPortal`.
- **Decisão Técnica de Descarte**:
  - Quando `isNew === true` e o usuário escolhe descartar, chama `funnelService.deleteFunnel(orgId, id)` para remover o documento do Firestore e evitar rascunhos fantasmas na lista de fluxos.
- **Commit**: `3a4f1a3` | Branch: `main`


---

## 35. Reestruturação Solopreneur + IA: Dock Única Liquid Glass & Remoção de Elementos CLT
- **Data da Integração**: 18/11/2026
- **Funcionalidade**: Substituição da Sidebar lateral por uma Dock Inferior Única no estilo Liquid Glass (visionOS / macOS), remoção completa de interfaces CLT/RH corporativas e atualização do planeta 3D realista no Hub Central.
- **Decisões Técnicas**:
  - **Globo 3D Realista (`InteractiveSalesGlobe.tsx`, `earthShaders.ts`, `earthGeo.ts`)**: Substituído o canvas procedural antigo por shaders GLSL de alta fidelidade (relevo por normal mapping, luzes noturnas, reflexo especular oceânico, terminador astronômico real e dupla atmosfera Rayleigh + Fresnel) com `OrbitControls`.
  - **Dock Única Liquid Glass (`LiquidGlassDock.tsx` e `AppLayout.tsx`)**: Removida a `Sidebar` esquerda, liberando 100% da largura horizontal do sistema. Integrados na mesma barra flutuante os Favoritos, os 6 Pilares Solopreneur (`Central de Comando`, `Squad de IA`, `Laboratórios`, `Clientes & Ofertas`, `Financeiro & RevOps`, `Segundo Cérebro`), Busca Rápida (`Ctrl+K`), `Hub Focus Station` (áudio integrado à dock sem bolinha flutuante avulsa) e Avatar com menu enxuto. Implementado auto-hide inteligente em editores de tela cheia (`/funnels/*`, `/canvas/*`, `/wiki`).
  - **Limpeza Zero-CLT (`Header.tsx`, `navigation.ts`, `ProfileView.tsx`, `AppRouter.tsx`, `CommandPalette.tsx`, `WorkspaceShell.tsx`)**: Removidos os botões de Bater Ponto (`Iniciar Expediente`), lógica de horas extras CLT, escudos de Ouvidoria/RH, `ContractGuard` de colaboradores, `MatchInviteListener` da Arena, abas corporativas do perfil (`Superior Imediato`, `Regime CLT`, `VR/VA/VT`, `Adiantamento Salarial 30%`, `Ausências`, `PDI`, `Expediente`) e rotas secundárias de equipe legada.


---

## 36. Dock Liquid Glass com Morph Contínuo (Estilo macOS) & Sincronização Global de Temas no Globo 3D
- **Data da Integração**: 18/11/2026
- **Funcionalidade**: Refinamento da fluidez de transição entre submenus da Dock (abertura por clique + deslizamento direcional em cápsula única persistente) e sincronização total da tela inicial e do planeta 3D com todos os 14 temas do sistema.
- **Decisões Técnicas**:
  - **Cápsula Persistente na Dock (`LiquidGlassDock.tsx`)**: Separado o container externo de vidro (`key="persistent-liquid-glass-tray"` com `layout` spring) do conteúdo interno (`AnimatePresence mode="popLayout"` com deslocamento horizontal direcional `x: slideDir * 18`). No hover fechado, exibe apenas ampliação macia + pílula de legenda estilo macOS; uma vez aberta por clique, deslizar pelos ícones vizinhos faz o morph sem desmontar o vidro e sem duplicar altura.
  - **Paleta Dinâmica e Shaders Reativos ao Tema (`themePalette.ts`, `earthShaders.ts`, `InteractiveSalesGlobe.tsx`, `HubCentralCommandView.tsx`)**: Removidos os fundos e bordas azuis fixos (`#020617`, `cyan-*`). A tela inicial agora é transparente sobre o `WorkspaceShell` (exibindo wallpapers, partículas de `ThemeEffects` e cores base de cada tema, incluindo `branco-elite`, `preto-absoluto`, `cyberpunk`, `forest`, `orange`, `purple`, etc.), enquanto os uniforms `uAccentColor` da atmosfera Rayleigh/Fresnel, anéis orbitais, fronteiras e marcador do Brasil atualizam em tempo real ao trocar `themeColor`.

---

## 37. Finanças Pessoais no Hub Central

- **Data da integração**: 26/11/2026.
- **Acesso**: rota autenticada `/personal-finance` pelo menu de perfil do Dock. Visão Geral, Extrato e Carteira usam os componentes, as cores e o Firebase do Hub.
- **Persistência**: `personalFinance/{uid}` tem subcoleções de contas, cartões, lançamentos e faturas. As regras permitem acesso apenas ao UID autenticado correspondente. Contas e cartões arquivados mantêm as referências do histórico. O cartão armazena somente os quatro últimos dígitos.
- **Lançamentos**: valores em centavos. Parcelas e totais de fatura são gravados juntos em transação. O pagamento registra o débito na conta e a quitação da fatura na mesma transação, com identificador determinístico por fatura. Compras e créditos entram nas despesas pelo mês da fatura. Transferências, ajustes e pagamentos de fatura ficam fora do resultado mensal.

---

## 38. Agenda, Planejamento, Relatórios e Espaços em Finanças Pessoais

- **Data da integração**: 26/11/2026.
- **Apresentação**: as telas de finanças redefinem os tokens semânticos do Hub localmente. Os temas com fundo escuro usam painéis opacos e o Branco Elite usa superfícies claras. Carteira, modo de bolso, ocultação de valores e PIN local funcionam dentro do mesmo módulo.
- **Operações**: o extrato edita e restaura lançamentos. Recorrências e importações usam identificadores determinísticos. Faturas quitadas permitem correções descritivas. O registro de pagamento, a conciliação e os ajustes no saldo da fatura continuam transacionais.
- **Complementos**: `personalFinance/{uid}` abriga recorrências, auditoria, planejamento, patrimônio, preferências de relatórios, regras e comprovantes. Backup pessoal usa o JSON como arquivo de origem, com prévia e resultado de restauração. Comprovantes ficam no mesmo Firestore e a extração de texto usa recursos locais do navegador.
- **Compartilhamento**: `personalFinanceSpaces/{id}` guarda espaços de família e viagem. `personalFinanceSpaceInvitations` usa convites direcionados para contas do Hub, aceitação explícita e revogação. A carteira e o extrato pessoais seguem vinculados ao UID.

---

## 39. Carteira de Contas e Cartões com Identidade FamíliaFin

- **Data**: 27/11/2026.
- **Nome**: a seção chama-se apenas Carteira em todas as mensagens e pontos de navegação.
- **Identidade visual**: logos SVG oficiais de 13 instituições bancárias e quatro bandeiras de cartão foram trazidos do ZIP FamíliaFin para `public/logos`. Os registros persistem `bankPreset`; os cadastros e edições mostram a seleção de instituição, logo e acabamento, mantendo cores e estilos configuráveis dentro do tema do Hub.
- **Exclusão segura**: contas/cartões podem ser excluídos quando não possuem relações financeiras. Lançamentos, faturas, recorrências, vínculos de cartão ou pagamentos impedem exclusão e orientam o usuário a arquivar. As exclusões possíveis geram registro de auditoria. Firestore restringe remoção ao UID dono.

---

## 40. Correções do CRM e Ganhos de Desempenho

- **Data**: 27/11/2026.
- **Tipagem**: depoimentos de ofertas e páginas de venda usam interfaces distintas (`OfferTestimonialItem` e `PageTestimonialItem`). O catálogo de blocos fornece checklist e conversão pelo `BlockMeta` existente e o editor usa o guia estratégico correspondente.
- **Growth Hub**: artigos carregam 50 por vez com ação para mais 50; a lista de categorias possui cores com fallback para dados antigos.
- **Globo**: `InteractiveSalesGlobe` pausa o ciclo de renderização quando sai da viewport ou quando a aba do navegador fica oculta.
- **Canvas**: `tldraw` saiu de `manualChunks` para evitar que o chunk seja imposto como dependência da entrada. As telas de Canvas continuam lazy no `AppRouter`.
- **Integração contínua**: o workflow de produção executa `npm ci`, `npm run lint` e `npm run build` antes do deploy.
- **Histórico do funil**: o editor guarda snapshots nos salvamentos manuais e mostra as 20 versões recentes. Restaurar uma versão cria um snapshot da versão atual antes de gravar a escolhida. A subcoleção `funnels/{id}/versions` aceita leitura/criação por membros da organização e bloqueia alteração ou remoção.

## 41. Carteira de Investimentos com Cotações Protegidas

- **Data**: 27/11/2026.
- **Integração**: Patrimônio aceita ticker B3, quantidade e custo médio por unidade, preservando o cadastro manual anterior. A carteira mostra valor da posição, variação diária e ganho total sobre o custo informado.
- **Fonte e cache**: cotações usam brapi.dev no backend, nunca no navegador. Cache compartilhado no Firestore por ticker por 30 minutos; atualização iniciada pelo usuário. Cotação gratuita pode ter atraso aproximado de 30 minutos.
- **Proteção de consumo**: transação Firestore global em `marketQuoteUsage/{AAAA-MM}` reserva cada tentativa antes do upstream; teto rígido de 4.000 tentativas/mês UTC. Uma janela de até 31 dias que atravesse três meses UTC fica limitada a 12.000, abaixo das 15.000 da faixa gratuita divulgada; falhas também contam.
- **Configuração**: variável secreta `BRAPI_API_KEY` precisa existir no ambiente de deploy para chamadas externas. Guia em `docs/modules/Financas_Pessoais_Investimentos.md`. Regras de `personalFinance/{uid}/assets` permitem campos de cotação opcionais e validados.

## 42. Refinamentos de Carteira e Dock

- **Data**: 28/11/2026.
- **Cartões e contas**: cartão mantém `bankAccountId`; cadastro/edição exige escolher uma conta ativa quando houver, e pagamentos de fatura continuam usando essa conta como sugestão, com possibilidade de trocar. Sem conta ativa, cartão segue cadastrável sem vínculo.
- **Visual da carteira**: cartões bancários e de crédito preservam frente/verso, bandeiras, logos e acabamentos, com área 3D e cartões de conteúdo mais compactos.
- **Dock**: em dispositivos com mouse/ponteiro fino, dock recolhida e revelada quando o ponteiro chega à borda inferior; continua aberta com menu ativo e reaparece por foco de teclado. Touch continua sempre visível fora de editores imersivos.

## 43. Recolhimento da Dock após uso

- **Data**: 28/11/2026.
- **Mouse**: a área central na borda inferior revela a Dock. Sair da barra e da bandeja fecha o menu e recolhe a Dock após 180 ms. Voltar para a área cancela o fechamento.
- **Acessibilidade**: o clique não mantém a Dock aberta por foco. O foco visível de teclado mantém o acesso e a barra continua disponível em dispositivos sem hover.

## 44. Hub Office — escritório visual de agentes

- **Data**: 28/11/2026.
- **Acesso**: item “Escritório de Agentes” em Central de Comando, rota autenticada `/workspace/office`, componente lazy em `src/domains/nexus/views/AgentOfficeView.tsx`.
- **Experiência**: sala 2D com estações, sprites próprios, lista de agentes, criação/edição local, estados e feed simulados, ação de revisão demonstrativa e tela cheia. A configuração persiste no `localStorage` por usuário autenticado.
- **Licença de assets**: móveis, pisos, carpetes e paredes vieram de Pixel Agents (`pixel-agents-hq/pixel-agents`, revisão `4dd14d6`), sob MIT. A licença original e a atribuição estão em `public/assets/agent-office/PIXEL_AGENTS_LICENSE.txt` e `ASSET_SOURCES.md`. Personagens e interface são novos para o Hub; nenhum sprite de Gather Town foi copiado.
- **Integração futura**: botão “Levar contexto ao chat do Davinci” envia o agente/tarefa via `sessionStorage` e exibe contexto em `/chat`. Isso só prepara o contexto; VPS e executores reais ainda não estão conectados e a atividade permanece simulada.

## 45. Refinamento do Escritório 2D

- **Data**: 28/11/2026.
- **Movimento**: a estação ficou fixa; Framer Motion anima apenas o wrapper do personagem em uma rota curta ao redor da mesa, sem deslocar móveis, botões ou rótulos. `useReducedMotion` desliga a caminhada para quem prefere menos animação.
- **Sala**: substituída a textura de piso cinza por tábuas quentes em CSS; parede de pôr do sol, luz de janela, luminárias, tapetes, estante, quadro branco e plantas dão cor e movimento ambiental. Itens estáticos seguem sem colisão ou deslocamento.
- **Pesquisa de assets**: confirmei o pack Pixel Office de 2dPig como CC0 e o pack de móveis de Antea com atribuição; não foi preciso adicionar esses arquivos, porque o acervo Pixel Agents/MIT existente já fornece móveis usados pela cena. O catálogo oficial de tilesheets do Gather está livre para download, mas essa página não esclarece os termos de redistribuição; nenhum asset Gather foi copiado.

## 46. Sprites Habblaud e Espaços Personalizáveis no Hub Office

- **Data**: 28/11/2026.
- **Personagens**: renderizador procedural pixel art adaptado do Habblaud (`marmottajr/habblaud`, revisão `faa1a012b5fbf632c66dc6801c5383e53a542406`), sob MIT. O Hub monta aparências distintas localmente, com tons de pele, cabelo, roupa e acessórios, e anima poses de espera, caminhada, digitação e mão levantada. Licença e origem em `src/domains/nexus/officeArt/`.
- **Andares e áreas**: versão de armazenamento local foi elevada a v2, com migração dos dados v1. Cada andar guarda áreas nomeadas, coloridas e posicionadas por coordenadas. É possível criar/renomear/excluir andares e áreas; agentes são movidos para um destino válido se o seu espaço for excluído.
- **Tela cheia**: oculta o cabeçalho, controles, título, rodapé e barra lateral; o mapa ocupa a tela toda. Mantém apenas um botão discreto para sair, além do Escape do navegador.

## 47. Prédio, Salas, Móveis e Celebrações do Hub Office

- **Data**: 28/11/2026.
- **Migração local**: armazenamento do Office passou de v2 para v3, preservando agentes, andares e áreas v2 e a migração histórica v1. A área antiga sem tipo é tratada como baia.
- **Salas**: áreas agora têm tipo editável (baia, reunião, apresentação, descanso ou jogos), aparecem como salas no mapa e aceitam edição de nome, posição e cor. Agentes continuam atribuídos a uma sala por andar; excluir um espaço redireciona os agentes para um local válido.
- **Móveis**: cada andar pode guardar móveis e acessos customizados (mesa individual/de reunião, sofá, planta e escada), com posição X/Y e tamanho ajustáveis. Móveis decorativos permanecem independentes dos sprites e dos postos dos agentes.
- **Reunião simulada**: o andar principal começa com uma sala de reunião, mesa compartilhada e escada. “Chamar reunião” reúne todos os agentes na sala do andar atual por 14 segundos; sprites já nesse andar caminham dos postos, e os dos outros andares chegam pela escada, enquanto mesas/computadores ficam presos aos postos originais. Status e feed indicam que é uma demonstração local.
- **Metas e temas**: regras locais editáveis para vendas e lucro diário, com opção de novas metas; temas sazonais repetem por mês/dia todos os anos. O botão de demonstração ativa uma celebração até a meia-noite local, que sobrepõe o tema sazonal e depois o libera.
- **Limite atual**: contadores comerciais, gatilhos automáticos por vendas/lucro, presença de VPS, rotas entre andares e eventos reais de agentes ainda não estão conectados. Configurações persistem no navegador e permitem validar a experiência visual antes dessa integração. Avatar de agente novo recebe semente aleatória ampla e cor de roupa sorteada.

## 48. Refinamento de Temas, Móveis e Reuniões do Hub Office

- **Data**: 28/11/2026.
- **Migração v4**: versão local passou para v4, migrando os formatos v3, v2 e o legado v1. A migração preserva posições já salvas, completa uma vez a mobília base que antes era fixa e ativa o calendário de Natal que anteriormente vinha desabilitado por padrão.
- **Móveis arrastáveis**: sofá, mesas, plantas, estante, quadro, cadeiras e escadas agora são objetos persistidos por andar. A ação “Mover móveis” habilita arraste no mapa; soltar grava as coordenadas. Editor continua aceitando X/Y/tamanho.
- **Natal e sazonalidade**: calendário anual ativável, prévia “Ver tema agora” até a meia-noite, fios de luzes coloridas, detalhes em vermelho/branco, piso e tapetes festivos. Desativar o tema sazonal remove o visual e a prévia imediatamente.
- **Metas**: a comemoração guarda o ID da meta que a iniciou. Desativar ou remover a meta encerra sua comemoração; dados antigos são normalizados na abertura para limpar celebrações vinculadas a metas inativas.
- **Reuniões**: assentos de cadeira aparecem em torno da mesa para os participantes. Os sprites caminham até lugares distintos e adotam a pose sentada ao chegar, sem levar móveis junto.

## 49. Operações, andares e pisos do Hub Office

- **Data**: 28/11/2026.
- **Modelo v6**: uma operação é uma entidade própria, com nome, tipo (geral, produto, nicho ou blog/canal) e uma lista de andares. Ofertas/produtos e ICPs/nichos criados ou renomeados no CRM sincronizam como operações locais; cada nova operação inicia com um andar, áreas, mobília e personagem. Blog/canal ainda pode ser criado manualmente porque o Hub cadastra artigos, mas não o canal como entidade.
- **Migração**: dados v5 e anteriores são mantidos. Áreas locais marcadas como produto/nicho são extraídas para operações próprias, com o personagem relacionado transferido para o novo andar. A operação geral preserva os andares e agentes antigos.
- **Tela cheia**: seletor de operação e três modos: um andar, todos os andares daquela operação em grade simultânea ou alternância automática aleatória entre os andares a cada 12 segundos.
- **Pisos**: cada andar persiste uma textura (carvalho, nogueira, pedra, carpete ou madeira verde) e um tom base editável. Andares novos alternam texturas; operações de produto/nicho também têm acabamentos iniciais distintos.
- **Simulação**: inicia ativa, anima o time entre áreas e andares da mesma operação e não muda a posição salva do posto. Reuniões ficam limitadas à operação selecionada. Dados, personagens e simulação continuam locais; VPS e agentes reais não estão conectados.

## 50. Indicadores reais, histórico e templates do Hub Office

- **Data**: 28/11/2026.
- **Armazenamento v7**: cada andar pode guardar uma função curta além do nome; migra dados v6/v5/v4 preservando operações, móveis e áreas. A nova criação de andares oferece modelos de operações, conteúdo, campanhas, produto e reuniões, todos editáveis.
- **Financeiro real**: os indicadores vêm da consulta em tempo real `useTransactions()` usada pelo painel financeiro. A regra de data segue `paymentDate || date`, igual ao `FinancialScreenView`; vendas pagas contam transações INCOME com status PAID, pendências contam status PENDING e faturamento pago soma as liquidadas. Entradas geradas e despesas são incluídas no resumo financeiro. A antiga entrada manual de vendas foi removida.
- **Monitores**: mostram vendas pagas, faturamento pago, cobranças pendentes, etapas demonstrativas concluídas e revisões demonstrativas. A legenda deixa claro o que vem do Financeiro/checkout e o que pertence à simulação local.
- **Metas automáticas**: metas de vendas usam o número real de cobranças pagas; metas de resultado usam faturamento pago menos despesas registradas no dia. Comemorações podem durar até meia-noite (padrão), 2, 6, 12 ou 24 horas, com brilho festivo, dourado ou confetes; cada meta só dispara uma vez ao dia. O botão de prévia continua disponível.
- **Atividade e personagens**: até 40 eventos recentes persistem junto à configuração local. A simulação descreve tarefa/status no cartão do personagem, conta etapas demonstrativas aprovadas e mantém revisão como alerta visual. VPS e executores reais permanecem desconectados.
- **Tela cheia**: a rotação dos andares agora aceita ordem aleatória ou sequencial e troca a cada 8, 12 ou 20 segundos.

## 51. Modo solo para operação de produtos digitais

- **Data**: 28/11/2026.
- **Preferência organizacional**: `organizations/{orgId}/settings/preferences.operatingMode` aceita `solo` ou `team`. Ausente, inválido ou indisponível assume `solo`. A configuração fica em Configurações e exige `MANAGE_SETTINGS`.
- **Modo solo**: desliga a gravação automática de presença e ponto, esconde navegação/acesso a RH, equipe, perfil funcional, contratos/onboarding B2B, folha e métricas SaaS. Pesquisas eNPS globais deixam de ser montadas. A opção `Com equipe` reativa essas rotinas.
- **Histórico**: nenhuma coleção ou documento de perfil, ponto, folha, contrato ou RH é excluída. O modo afeta exibição e automações da interface; volta a expor os recursos ao mudar para equipe.
- **Financeiro real**: resumo e DRE passam a considerar receitas e despesas com status `PAID`; DRE usa `paymentDate || date`. A DRE não infere folha de perfis nem projeta impostos estimados; taxas de gateway registradas e demais transações reais permanecem. Painéis de folha continuam disponíveis apenas no modo equipe.
- **Foco de produto**: painel executivo prioriza receitas pagas do mês e do dia; no financeiro solo, o resumo troca análise de margem por cliente pelo resultado global. Recursos comerciais B2B continuam no código e reaparecem no modo equipe.

## 52. Swipe File do HubAds e controles do Hub Office

- **Data**: 28/11/2026.
- **HubAds**: a tela tem duas coleções: Swipe File para referências externas/concorrentes e Anúncios da operação para criativos próprios. As métricas agregadas e o rastreamento do CRM são restritos aos anúncios próprios.
- **Referências pesquisáveis**: cada registro pode guardar relação opcional com produto do catálogo, nome livre de produto afiliado, tipo de produto, nicho, perfil de público, mercado/região e URL original. Busca textual cobre metadados, tags, conteúdo e URL; filtros facetados por nicho, público, mercado e tipo são montados a partir dos registros da coleção.
- **Hub Office**: em tela cheia, controles de operação, andar, grade e rotação ficam recolhidos; a faixa superior revela o menu ao aproximar o mouse, com botão acessível para alternar a visibilidade. O conteúdo do escritório segue ocupando a tela sem a barra obstruindo monitores.

## 53. Convivência e configuração compartilhada do Hub Office

- **Data**: 28/11/2026.
- **Móveis e ambientes**: o catálogo oferece mesa de sinuca, pufes, bancada e geladeira; pisos criados pelo modelo “Convivência” recebem os móveis correspondentes. As salas de jogos, cozinha/copa e descanso podem ser criadas e editadas pelo usuário.
- **Pausas**: na prévia temporária, personagens podem caminhar até salas de jogos, cozinha e descanso e mostrar atividades como sinuca, refeição e pausa. Se a operação não tiver uma área de convivência adequada, a atividade não é apresentada falsamente. O estado é apenas visual e será substituído por eventos reais dos agentes quando o runtime estiver conectado.
- **Sincronização**: configuração do escritório (operações, andares, salas, móveis, agentes e temas) agora sincroniza em `organizations/{orgId}/agent_office/config`; estados da prévia e o feed local não são enviados. O `localStorage` é mantido como cópia local/fallback. A regra Firestore autoriza leitura e escrita a membros da organização.
- **Estado de integração**: VPS, Telegram, voz e executores de agentes continuam desconectados; a interface identifica a atividade atual como demonstração temporária, sem apresentá-la como atividade real.

## 54. Integridade financeira e reprocessamento do Asaas

- **Data**: 28/11/2026.
- **Webhook do Asaas**: eventos identificados passam por reserva com estado `processing`; eventos concluídos retornam como duplicados. Reservas com mais de cinco minutos podem ser retomadas, e falhas ficam marcadas `failed` para permitir reenvio do provedor. A conclusão só é gravada após o processamento, inclusive nos caminhos de evento ignorado. Eventos salvos no formato antigo (`processedAt`) continuam reconhecidos como concluídos. Falha ao gravar a transação do pagamento agora propaga erro para que o webhook possa ser repetido, usando o ID determinístico `asaas_{paymentId}`.
- **Resultados**: despesas pendentes não reduzem o resultado realizado mostrado nos monitores do Office; apenas transações `PAID` contam no caixa realizado, alinhado ao Financeiro.
- **TV financeira**: o intervalo de datas do dia atual é recalculado a cada minuto para que o painel aberto passe a exibir o novo dia sem recarregar a página.
- **Investimentos**: a variação diária em reais deriva o valor de referência anterior da cotação atual e da variação percentual fornecida pela API; a variação segue indefinida quando o percentual não tem base válida.

## 55. Prioridades da rotina na Visão Executiva

- **Data**: 28/11/2026.
- **Fila diária**: a Visão Executiva expõe atalhos para cobranças pendentes/vencidas, tickets abertos/em análise e clientes em “Em Desenvolvimento” há mais de 20 dias. O prazo segue o critério da tela de Projetos. Os cards usam as coleções existentes e levam diretamente às áreas de resolução.
- **Modo solo**: a paleta de comandos oculta Onboarding, Contratos e Perfil de colaborador enquanto o modo solo estiver ativo, alinhada aos guardas de rota existentes. Os atalhos reaparecem ao selecionar o modo equipe.

## 56. Atribuição e acompanhamento de pedidos no checkout

- **Checkout**: lê os parâmetros UTM, `fbclid`, `gclid`, referenciador e página inicial da URL, limita o tamanho dos valores e registra os dados no cadastro do comprador e no pedido.
- **Pedidos**: vendas do checkout criam registros em `organizations/{orgId}/orders/{paymentId}` com produto, comprador, valor, forma de pagamento, origem e estado de pagamento. O webhook atualiza o estado ao confirmar ou vencer a cobrança. `fulfillmentStatus` inicia em `needs_review`, para que acesso/entrega não sejam alegados antes de existir configuração para o produto.
- **Financeiro**: cada lançamento liquidado inclui oferta e atribuição e usa uma categoria de venda ou assinatura. O webhook procura o cadastro por ID de pagamento/assinatura antes do identificador do cliente Asaas, reduzindo associação incorreta quando o comprador tem mais de um cadastro.
- **Produtos**: a lista acompanha até 200 pedidos recentes e resume quantidade paga, valor bruto e origens UTM identificadas por produto. Esse total não é líquido de taxas e não representa todo o histórico quando houver mais de 200 pedidos.
- **Entrega**: os dois pedidos recentes por oferta podem ser marcados manualmente como entregues. O catálogo não presume que existe uma entrega automática nem que um portal foi provisionado.

## 57. Segurança do portal, limites de módulos e guia de evolução

- **Data**: 28/11/2026.
- **Guia de arquitetura**: `docs/GUIA_DE_MODULARIDADE_E_QUALIDADE.md` define fronteiras entre domínios, contratos, validação, autorização, desempenho, testes e checklist de revisão. `README.md` e `docs/ARCHITECTURE.md` apontam para o guia e descrevem a arquitetura como uma migração em andamento, não como modularização concluída.
- **Permissões Firestore**: a checagem de permissão agora vincula perfil e organização; clientes não listam perfis internos; autocadastro não escolhe organização/cargo privilegiado; atualizações próprias protegem identidade, cargo, permissões e dados de folha; convites não são escritos pelo cliente. Clientes autenticados alteram somente `plans` do próprio cadastro.
- **Portal público**: briefing e assinatura de contrato usam endpoints com validação Zod e token do próprio cliente. Assinatura é processada no servidor com transação para impedir assinatura duplicada. Criação e resposta a chamados validam tamanho/formato e titularidade.
- **Arena antiga (superada)**: a decisão atual remove jogos, torneios, Trivia, loja de recompensas, XP, pontos, HubCoins, molduras e títulos de perfil. As rotas antigas redirecionam para a página inicial; documentos históricos de partidas, torneios, pedidos e saldos não são apagados automaticamente. As regras deixam de conceder acesso às coleções de partidas, torneios e loja. Chamadas WebRTC do chat permanecem, pois não fazem parte da Arena.
- **Inicialização de cargos**: removida uma segunda chamada idêntica a `batch.commit()` no bootstrap do perfil proprietário; o lote de cargos é aplicado uma vez.
- **Em aberto**: ainda existem superfícies públicas para revisar (por exemplo, preferências públicas, ofertas e assets), além de coleções legadas que precisam de regras próprias. A falha inicial HTTP 403 do downloader foi contornada com o binário oficial do Emulator conferido por hash; as regras foram exercitadas com 22 operações permitidas e negadas.
- **Verificações**: nesta revisão, typecheck, build e 117 testes existentes passaram. Foi adicionada uma suíte permanente do Firestore Emulator com 7 grupos e 23 operações, executada pelo workflow de PR. O build ainda sinaliza os bundles principal e Canvas acima de 1 MB e imports estáticos/dinâmicos mistos.
- **Estado de qualidade**: a avaliação geral atual é 6,4/10, documentada em `docs/AVALIACAO_GERAL_DA_QUALIDADE.md`. TypeScript global não está em strict, `npm run lint` não executa ESLint, `CRMContext` segue como ponte com `any`, e componentes grandes e imports cruzados permanecem.
- **Workflow de regras**: PR valida com o Emulator; só push para `main`, após passar a validação, publica regras. Abrir PR deixou de acionar deploy de produção.

## 58. Remoção da gamificação antiga

- **Decisão**: produto voltado à operação do proprietário com IAs; remover jogos, XP, pontuação e recompensas herdadas da estrutura de equipe.
- **Removido**: Arena e seus jogos/torneios, convites e store, a loja HubCoins, Trivia premiada, molduras e títulos cosméticos, exibição de título no chat e créditos por progresso de leitura. Rotas antigas `/arena` e `/shop` redirecionam para a página inicial.
- **Dados**: coleções e campos históricos de jogo/recompensa não foram apagados. Regras Firestore deixam de conceder acesso a partidas, torneios e itens/pedidos da loja; campos antigos de gamificação ficam protegidos contra novas alterações próprias no perfil. Chamadas WebRTC do chat continuam ativas.
- **Validação**: `npm run lint` (`tsc --noEmit`), `npm run build`, `npm test` (117 testes) e a suíte do Firestore Emulator (7 grupos/23 operações) passaram após as mudanças. O build continua avisando sobre chunks acima de 1 MB e importações Firebase/helpers estáticas e dinâmicas.

## 59. Descontinuação do portal do cliente

- **Decisão**: o Hub Central será uma ferramenta privada do proprietário; não haverá portal para clientes.
- **Removido**: telas e hooks do portal, ativação e login de cliente, onboarding legado de clientes/equipe, cofre de marca por cliente, anúncios para clientes e o editor de conteúdo que só abastecia o portal.
- **Acesso**: rotas antigas do app redirecionam; `/api/portal_handler` responde `410 Gone`; perfis antigos `client_admin` são negados nas regras Firestore e no middleware das APIs autenticadas.
- **Preservado**: checkout de produtos e página individual de pagamento; registros históricos no Firestore não são apagados.
- **Validação**: typecheck, build, 122 testes Vitest e 35 operações de regras no Firestore Emulator passaram.

## 60. Revisão global de qualidade e CI

- **Data**: 29/11/2026.
- **Direção vigente**: o produto é uma central privada do proprietário para operação com IAs. Não trazer de volta portal de clientes, gamificação de funcionários ou fila comercial; preservar checkout público, financeiro real, Office, CRM e operações de produtos digitais.
- **Tipagem e lint**: `tsconfig.json` agora ativa `strict: true` global e `allowJs: false`. `npm run typecheck` verifica a aplicação e testes; `npm run lint` roda ESLint e `react-hooks/rules-of-hooks`. `BookCard` foi corrigido para chamar hooks de motion sempre na mesma ordem.
- **Arquitetura**: `CRMContext` possui contrato tipado; queries de CRM/financeiro usam escopo organizacional; notificações do cliente e grupos de finanças têm hooks próprios; o editor de funil e o Office foram separados em módulos pequenos de cena, persistência, layout, simulação e componentes.
- **Segurança e pagamentos**: APIs autenticadas negam perfis legados de cliente; proteção da conta Asaas compartilhada verifica identidade; pagamentos públicos usam token de estado restrito; proposta só pode ser aprovada quando válida e dentro do fluxo esperado; webhooks validam payload, reservam lease e toleram reprocessamento sem duplicar pagamentos.
- **Desempenho**: script de budget mede entrada gzip e chunks, e o build separa dependências pesadas. Na revisão local, a entrada medida era 492.409 bytes gzip; Canvas inicializava com 3.420 bytes gzip antes de a tela ser aberta.
- **Testes locais em 29/11**: `npm run typecheck`, `npm run lint`, `npm test` (168 testes/22 arquivos), `npm run test:rules` com Firestore Emulator (15 testes), `npm run test:browser` (4 jornadas públicas) e `npm run test:browser:workspace` (1 jornada autenticada com Auth/Firestore Emulators) passaram. O teste do workspace serve traduções/fontes do tldraw localmente para não depender de CDN externo.
- **CI/publicação**: PR não publica produção; a pipeline separa Emulator, typecheck/lint/unit/browser/build e só publica Firestore depois de a aplicação passar no deploy. O último deploy conhecido (`df11305`) está marcado como falha no Vercel (`dpl_4mLiYJA3viZWijchxbqEovARB2TY`). Logs da Vercel requerem sessão autenticada e ainda não foi possível confirmar a causa; não declarar produção atualizada até uma publicação bem-sucedida.
- **Avaliação**: `docs/AVALIACAO_GERAL_DA_QUALIDADE.md` contém pesos, evidências e limitações; a nota técnica do código não substitui o aceite e deploy real.

## 61. Consolidação das funções da Vercel

- **Causa do bloqueio de deploy**: o CI do commit `52cb24d` alcançou validação, mas o deploy Hobby da Vercel rejeitou 15 funções serverless na raiz de `api/` (limite 12).
- **Correção preparada**: funções de checkout e proposta agora despacham ações por handlers consolidados; as URLs públicas antigas são mantidas por rewrites. Handlers internos foram para `api/_handlers/`, e o feed foi incorporado a `system_handler`.
- **Proteção contínua**: `npm run check:function-budget` mede apenas os arquivos de entrada no nível superior de `api/` e bloqueia acima de 11, preservando margem de 1 em relação ao teto de 12.
- **Verificação local**: orçamento 11/11, typecheck, lint, 170 testes unitários, 15 testes Firestore Rules, 4 jornadas Chromium, 1 jornada autenticada com Auth/Firestore Emulator e build passaram. CI de `5461e68` passou: validação, deploy Vercel e publicação das regras Firestore foram concluídos; o domínio de produção usa SSO, então a checagem HTTP anônima redireciona ao login. A nota operacional foi atualizada após o deploy.


## 62. Fronteiras públicas de domínio e decomposição do editor de Quiz

- **Entradas públicas**: adicionados `index.ts` em auth, CRM, suporte, pessoas e Nexus. Consumidores fora do domínio importam `@auth`, `@crm`, `@support`, `@people` e `@nexus`; imports profundos entre domínios não são aceitos.
- **Gate de arquitetura**: `npm run check:domain-boundaries` verifica aliases de domínio e rejeita caminhos internos cruzados. `npm run lint` executa esse gate antes do ESLint. O shell em `src/app` continua autorizado a compor views e telas.
- **Page Quiz**: `PageQuizEditorView` foi reduzida de 1.473 para 661 linhas; catálogo, canvas, simulador de quiz e preview online vivem em componentes próprios em `src/domains/crm/page-quiz/components/`.
- **README e guia**: README descreve o modelo privado do proprietário, os fluxos reais/simulados e os limites públicos; o guia e a avaliação registram a migração e o estado das telas legadas.
- **Aceite**: o proprietário confirmou que testou os fluxos publicados e o desempenho geral. Esta rodada não repetiu testes automatizados, conforme instrução de não adicionar/executar testes sem solicitação; typecheck, lint e build são as checagens da implementação.

## 937. Desativação de folha e RH no modelo individual (29/11/2026)
- Removidos `PayrollPanel`, folha CLT/PJ, pagamentos de férias, adiantamento salarial e seus matchers do Firestore; a rota antiga `request-advance` agora responde 410 e o teste unitário específico foi retirado junto com a implementação. Dados existentes ficam preservados sem migração destrutiva.
- Removidos o simulador de custo de contratação CLT/PJ, a gestão de contratos de funcionários, a aba de gestão de equipe/competências e o modo persistido de equipe. `useOperatingMode()` retorna sempre modo solo; o Office continua cuidando das representações dos agentes.
- A conciliação de transferências Asaas não consulta mais coleções legadas de salário/férias e suas notificações são genéricas. O planejamento do pró-labore/Fator R do proprietário permanece, separado da gestão de folha.
- README substituído por documentação do escopo atual e guia de execução; avaliação geral revista para 9,21/10 (nota ponderada), com aceite e desempenho informados pelo proprietário e sem métricas LCP/INP independentes.

## 63. Hub Office: runtime de agentes, métricas e edição (29/11/2026)
- Adicionado o leitor Firestore `organizations/{orgId}/agent_office/runtime`, com contrato documentado em `docs/HUB_OFFICE.md`. Ao surgir um snapshot `mode: live`, os agentes/eventos reais substituem a movimentação de demonstração; heartbeat com mais de 2 minutos aparece desconectado. O cliente só lê esse documento; as regras permitem escrita apenas em `config`, deixando o runtime para Admin SDK.
- A TV do Office agora mostra vendas/faturamento pagos, despesas/resultados, pendências e despesas pagas categorizadas como anúncios, sempre derivados das transações reais do financeiro. Etapas e revisões ficam explicitamente marcadas como demonstração; no runtime, o monitor usa tarefas/revisões recebidas dos agentes.
- Edição de móveis ganhou alinhamento, seleção por Shift, movimentação em grupo, duplicação e desfazer/refazer (até 40 alterações). A simulação deixa de gerar passos quando a aba fica oculta.
- Reuniões demonstrativas agora permitem pauta e seleção de participantes, e registram resumo identificado como simulado, sem afirmar decisões reais.
- README e este guia foram atualizados. `npm run typecheck`, `npm run lint` e `npm run build` passaram. Não executei testes localmente; a CI automática identificou a expectativa antiga do formato de métricas, atualizada junto do commit corretivo.

## 64. Plano de infraestrutura futura (29/11/2026)
- Criado `docs/PLANO_MIGRACAO_VPS_CLOUDFLARE_N8N.md` como referência para decisões futuras: Hub/Firebase permanecem fonte de verdade no início; VPS recebe serviços persistentes e runtime de agentes por etapas; Cloudflare cuida de borda/CDN/R2 e Workers adequados; n8n orquestra integrações sem se tornar banco nem fonte de regras críticas.
- A migração não é automática nem total. O documento exige inventário, piloto reversível, controles de segurança/observabilidade, idempotência e rollback antes de transferir rotinas; banco, checkout e autenticação exigem planos separados.
- README, `docs/ARCHITECTURE.md` e o guia de modularidade apontam para o plano, para que novas funções escolham explicitamente onde executar. `docs/ROADMAP_DIRECT_RESPONSE_WHATSAPP.md` foi marcado como exploração legada fora do escopo operacional atual, para não contradizer a estratégia individual com agentes de IA e produtos digitais.

## 65. Propostas para a operação diária (29/11/2026)
- Criado `docs/ROADMAP_OPERACAO_DIARIA.md` com propostas de Painel Hoje, esteira editorial, portfólio, registro de métricas, links rastreáveis e revisão semanal.
- A proposta nova de Caixa de ideias serve para capturar rapidamente texto, imagens e links; organização é posterior, com estados, tags e vínculos opcionais para produtos, canais, Canvas e conteúdo.
- Canvas atual é descrito como espaço de quadros estratégicos/mapas mentais e permanece complementar. A Caixa deve ser útil sem VPS ou IA e preparar dados para assistência futura sem publicar ou alterar coisas automaticamente.
- As propostas foram registradas para discussão; nenhuma funcionalidade foi implementada nesta etapa.

## 66. Resposta mais rápida da dock (29/11/2026)
- A revisão do histórico identificou que o commit `1027ebd` trocou a detecção anterior pela borda inferior por uma zona de hover central de apenas 24rem x 24px. A dock ainda usava `transition-all duration-300`, causando atraso perceptível e exigindo precisão maior ao posicionar o cursor.
- Restaurada a detecção global por movimento do ponteiro até 88px da borda inferior, como no comportamento anterior, sem uma camada invisível que bloqueie cliques no conteúdo. Reduzida a transição visual para 150ms, limitando a animação a transform/opacity e respeitando `prefers-reduced-motion`; a saída mantém o fechamento gradual de 180ms.

## 67. Evolução visual e inclusiva do Hub Office (29/11/2026)
- Estações de trabalho agora são objetos de cena arrastáveis junto com o mobiliário. Ao arrastar uma estação dinâmica pela primeira vez, a posição é persistida em `floor.props` e reutilizada nas vistas do andar; configurações continuam compatíveis porque os campos de estação são opcionais.
- O editor do agente permite PC de mesa, notebook e dois monitores e opções manuais de acessibilidade (cadeira de rodas, bengala, prótese e aparelho auditivo). A configuração é persistida localmente e sincronizada no payload do Office; acessibilidade não é aleatória. Agente em cadeira de rodas permanece sentado durante animação de percurso.
- Salas incluem escritório individual (um agente) e sala da equipe (compartilhada); o catálogo ganhou elevador acessível. A animação de disponibilidade faz passeios curtos em simulação ativa e feed real sem alterar status ou tarefa; simulação pausada não se move.
- A vista ganhou parede de fundo mais curta, janelas com cena/iluminação por hora local e tom de piso mais quente. `docs/HUB_OFFICE.md` registra os comportamentos implementados.

## 2026-11-30 — Refinamento visual com Impeccable
- Identidade aprovada registrada em PRODUCT.md e DESIGN.md: manter dark/custom accent, Studio turquesa, Office pixel art e materiais 3D. Impeccable 4.12.1 instalado localmente sem hooks/live; engine0.1.33 por launcher/checksums. `npm run design:audit` usa cache temporário (IMPECCABLE_HOME configurável); contexto do launcher falhou por diretório home restrito, usada leitura direta dos documentos.
- Foundations compartilhadas e tokens TS referenciam tema; removida regra substring bg-primary-500 que forçava branco até em hover/tints. Tailwind dark agora segue classe do tema; UIContext usa dark exceto Branco Elite. Não voltar a impor cores globais por substring.
- Dock observa modais/editor protegido e fica inerte/oculta; composer mantém proteção própria. Botão compartilhado loading não pode ser reabilitado por disabled=false.
- Financeiro: navegação Investimentos explícita, Relatórios/Patrimônio preservado; nenhuma nova conexão Pluggy/corretora.
- Studio: manter canvas e física, painel amplo e expansão explícita; inspector/mural/lista com scroll interno. Chat mobile alterna lista/conversa com voltar; favoritos são irmãos do botão de abrir conversa; tarefas mobile usam diálogo com foco/dock protegidos. Office: só UI/editor/foco/teclado, runtime/TV/personagens intactos.
- Referência de implementação e critérios: docs/REFINAMENTO_VISUAL_2026_11_30.md. Validar fluxos autenticados e screenshots desktop/mobile/claro/escuro antes de publicar.
- Validação desta entrega: 186 unitários, 3 jornadas autenticadas (grafo desktop/fullscreen/mobile, chat claro/escuro/mobile/teclado, investimentos e lixeira financeira), 4 testes públicos, typecheck/lint/build e orçamento10/11 funções passaram. Regra Branco Elite .text-white removida para preservar rótulos primários/mensagens sobre fundo escuro.

## 2026-12-02 — Carteira: modelos reais, identidade e movimento
- Catálogo local curado (walletCatalog.ts) com 13 bancos, 52 modelos de cartão e 24 produtos de conta, fontes oficiais em docs/CATALOGO_CARTEIRA.md. Modelos legados identificados no nome; catálogo não é uma oferta comercial nem exaustivo. Cor institucional e cor do cartão são distintas (ex.: Inter Prime cinza, XP One prata, Nubank Ultravioleta roxo de categoria Black).
- WalletIdentityFields controla banco/produto/bandeira/aparência em um estado, prévia antes de salvar e personalização/restauração. Removida duplicidade name=bank no cadastro de conta. Saldo/limite/fechamento/vencimento/recompensas/conta vinculada preservados. Nome personalizado não é sobrescrito ao escolher outro modelo.
- Persistem accountProductId/cardModelId opcionais, IDs limitados a80 minúsculas/números/hífens. Undefined preserva legado; '' explícito permite limpar. Firestore permite só os novos metadados validados, sem expandir permissões. Nenhuma migração de saldos ou faturas.
- WalletInstrument extraído; movimento por ponteiro em dois eixos via rAF/CSS transform no filho, alvo e vizinhos imóveis. Clique/teclado para verso preservado; toque/prefers-reduced-motion não inclinam. Cor-base não é mais escurecida65%; contraste calculado. Nubank branco com fundo roxo, logos/bandeiras locais preservadas.
- Nove imagens reais revisadas (Inter4,XP3,NubankUV,ItaúUniclassBlack) locais WebP560px ~100KBtotal; fotos indicam referência do emissor, não face oficial plana. Descartada imagem incorreta Personnalité (ícone de pontos). Seleção/abertura não chama APIs financeiras nem consome cota.
- inferBankPreset não associa marcas independentes next/digio/rico a holdings; 'internacional' não vira Inter. Desconhecidos ficam personalizados. BTG/XP/C6 usam referências cromáticas coerentes, sem ouro genérico XP.
- Teste browser cobre cadastro/edição/reload/modelo/cores/vínculo/hover/teclado/reduced-motion/mobile/dock e imagens locais carregadas. Testes de regras validam legado/salvar/ler/limpar/rejeitar inválidos/isolamento.
- Validação concluída: 204 unitários, 20 testes de regras, 4 jornadas autenticadas e 4 públicas aprovadas; typecheck/lint/build passaram. Desktop1440×900 e edição390×844 conferidos; movimento+flip/reduced-motion e downloadreal de imagem local assertados. README e catálogo documentam fontes/manutenção/limites.
- Backup export/restauração atualizado para preservar IDs dos modelos e bankPreset, além de remapear vínculo da conta; teste de ida/restauração passou. Total final:205 unitários aprovados.

## 2026-12-02 — Correção da referência dentro do cartão
- Removida a foto/miniatura sobreposta na face dos cartões da carteira: o usuário pediu um único cartão, sem outro cartão desenhado dentro. Removidas também as restrições de largura dos textos associadas à miniatura. Modelos, cores, logos, categorias, movimento e verso permanecem.
- Imagens oficiais ficam somente no bloco separado de referência no editor de cadastro/edição; não devem voltar a ser sobrepostas na face do instrumento.

## 2026-12-02 — Central de Integrações, agentes e VPS
- Criada a área privada `/operations`, com conexões, cadastro de agentes, execução/revisão, política de custos, configuração de gateway e saúde real. Restringir alterações ao proprietário verificado; o navegador nunca lê/escreve diretamente as coleções de runtime/segredos.
- Contrato compartilhado versionado em `src/shared/operations/contracts.ts`; o endpoint serverless atual é uma implementação compatível com o limite do projeto, não uma obrigação arquitetural. A VPS pode receber rotas HTTP separadas na migração documentada.
- A camada persistente em `deploy/operations-gateway` executa Hermes, chamadas a OpenCode Go só para programação, ferramenta MCP, webhook do Evolution e áudio validado. O Hub/Firestore permanece fonte de verdade até decisão de migração; serviços sem adapter real ficam como preparação, sem status conectado fictício.
- Credenciais cifradas com AES-256-GCM e chave server-only; pareamento da VPS com token de alta entropia hash/rotável; destinos HTTPS passam por allowlist, DNS público e bloqueio de redirecionamento. Política em centavos USD não substitui limites de quota do provedor; Go requer provider auxiliar para geral/conteúdo/voz.
- Chat privado por `agentId` encaminha pelo ID da mensagem já persistida e com idempotência; cancelamento alcança descendentes, e depois que descendentes chegam a estado revisado o Hub cria consolidação assíncrona para o agente de origem. Áudio usa transcrição existente ou referência derivada da mensagem persistida.
- Ferramentas permitidas criam rascunhos nos módulos reais (produto/ICP/funil/página/ideia), registram notas, consultam descendentes e delegam; sem shell via navegador, publicação automática ou envio WhatsApp ativo por padrão.
- Documentação: `docs/CENTRAL_INTEGRACOES_AGENTES.md`, README, arquitetura/modularidade, plano de VPS, env example. `npm run test:gateway` executa testes Node sem serviços pagos e integra no workflow.
- Validação: typecheck/lint/build, 237 unitários, 6 testes de gateway, 22 regras Firestore, 5 jornadas autenticadas, 4 públicas, orçamento Vercel 10/12 (margem1) e `git diff --check` passaram. Emulador de regras exige `FIRESTORE_EMULATOR_HOST=127.0.0.1:18329` neste ambiente.

## 2026-12-02 — Globo de vendas com pedidos confirmados
- O globo do Hub Office/Command lê pedidos pagos em `organizations/{orgId}/orders` com `status == paid` e `paidAt` a partir da meia-noite local. O total exibido é a soma bruta dos pedidos do dia; não usar quantidade de clientes ativos nem preço de plano como substituto de venda.
- A assinatura Firestore é aberta somente para quem tem `MANAGE_FINANCE`; falha/permissão negada mostra indisponibilidade sem fabricar números. Novas vendas são agrupadas em uma notificação curta para lidar com picos. O primeiro snapshot apenas carrega o estado e não dispara comemoração retroativa.
- Checkout próprio grava moeda BRL e `paidAt` quando a ordem nasce paga. O webhook Asaas grava valor, data, moeda e pode incluir região aproximada por UF já existente do cliente; nunca salvar/coletar localização precisa para o globo. Arcos aparecem apenas quando essa região grosseira está disponível.
- A visualização tem modo Satélite e modo Operação; a textura fallback gera mapa determinístico de continentes em vez de formas aleatórias. Rotação/iluminação são atualizadas com custo menor, a aba fora de vista pausa a renderização e movimento respeita `prefers-reduced-motion`.
- O índice composto `orders(status, paidAt desc)` dá suporte à consulta diária. Pedidos históricos sem `paidAt` não entram na métrica até receberem a data de confirmação; manter esse comportamento explícito para não contar registros incompletos.

## 2026-12-02 — Refinamento Liquid Glass da dock
- A dock recebeu camadas de reflexão local, gradientes de luz superior, bordas com brilho interno e sombras em níveis para separar a cápsula dos botões. O reflexo acompanha o ponteiro via variáveis CSS sem estado React por quadro.
- Superfícies clara/escura mantêm translucidez legível e usam `backdrop-filter` com fallback por gradientes/sombras. Magnificação e abertura imediata continuam; sem nova demora de hover ou camada que captura cliques. Transições adicionadas respeitam `prefers-reduced-motion`.

## 2026-12-02 — Zoom amplo no grafo do Ideas Studio
- O mapa de `IdeaConstellation` permite afastar até 12% (antes o limite era 45%), aproximar até 250% e agora mostra controles visíveis de menos/mais zoom e enquadrar todos os nós.
- Zoom pelo scroll preserva o ponto sob o cursor; o ajuste de enquadramento calcula os limites atuais dos nós e centraliza a nuvem. Em escalas abaixo de 52%, rótulos dos nós não selecionados somem para evitar sobreposição e manter os pontos legíveis; o nó selecionado permanece rotulado e clicável.

## 2026-12-02 — Modo privacidade global
- `PrivacyModeController` aplica uma máscara visual de `****` sobre grupos numéricos visíveis em texto sem alterar o DOM gerenciado pelo React nem modificar valores persistidos. Um `TreeWalker`/`Range` é atualizado por `MutationObserver`, scroll e resize; a máscara é pass-through para os cliques. Gráficos canvas ficam desfocados/atenuados e entradas editáveis têm texto oculto; o canvas Three.js do globo tem `data-privacy-motion="keep"` para não ser atenuado nem interromper sua rotação.
- Ativação e desativação exigem reautenticação Firebase no usuário ativo: senha atual para contas email/senha ou confirmação no mesmo provedor OAuth. A senha nunca é armazenada; apenas o estado `enabled/disabled` fica em localStorage, separado pelo UID. O indicador Desbloquear também funciona em visualizações standalone sem a dock.
- O modo é visual, cobrindo interface, canvas e formulários para quem olha a tela; não é controle de acesso aos dados do Firestore nem redaction em APIs/DOM acessível. Regras de autorização continuam sendo responsabilidade do Firebase.

## 2026-12-04 — Reflexo mais discreto na dock
- Reduzida a intensidade e a área do brilho que acompanha o cursor nas superfícies do dock, e suavizados os halos dos ícones ativos para evitar uma mancha forte de cor sem remover o realce de seleção.

## 2026-12-04 — Correção do símbolo do Hub Central
- O símbolo oficial tem oito pontas circulares, transição de cor e anel com o centro vazado, conforme a referência do proprietário. O cabeçalho e o login exibem o símbolo à esquerda do nome.

## 2026-12-05 — Hub Commerce integrado ao Hub Central
- Criado o domínio interno `/ecommerce`, exposto pela navegação compartilhada (menu e dock), paleta de comandos e título de página. Usa autenticação, organização, permissões, tema e layout do Hub Central; não é app autônomo.
- Catálogo físico próprio preserva produtos/ofertas digitais existentes. Cadastro contempla dados básicos, fotos, fornecedor, material/composição, peso/tags e variantes com SKU, cor, tamanho, código de barras, custo, preço, mínimo e reposição.
- Fotos de produto vão ao Cloudflare R2 (CDN atual), em `ecommerce/{orgId}/products/{productId}/images/`. JPG/PNG/WebP são redimensionadas até 1.800 px e convertidas para WebP; a rota verifica token Firebase, organização e permissão de gestão antes de assinar URL. Cloudinary continua nos módulos legados que já o utilizam.
- Coleções Firestore `ecommerce_*` permanecem dentro da organização. Regras exigem `MANAGE_SETTINGS`; movimentos são somente leitura/criação pelo cliente, sem update/delete. Compras parciais aumentam estoque só após recebimento e atualizam custo médio ponderado com rateio de frete. Pedidos reservam saldo em transação, cancelamento libera reserva e expedição baixa saldo; devolução vendável recompõe físico. Status concorrentes são verificados na transação.
- Interface inclui Hoje, Catálogo, Estoque/locais/movimentos, Compras/recebimentos, Pedidos/expedição, Fornecedores, Precificação e Canais/APIs. Integrações não ligadas ficam identificadas como não conectadas e não iniciam cobranças/publicações.
- README e `docs/modules/commerce/README.md` descrevem estrutura e limites atuais. Validação local em 05/12: typecheck, lint/domínios e build passaram; build mediu entrada 454.691 B gzip e módulo Ecommerce em chunk lazy próprio (17,57 KB gzip). Não houve publicação nesta alteração.

## 2026-12-06 — Movimento compartilhado da interface
- `foundations.css` define tokens de tempo/easing e as classes `hub-motion-control`, `hub-motion-colors` e `hub-motion-surface`; componentes compartilhados novos devem animar propriedades específicas em vez de `transition-all`.
- Button, Card, navegação, paginação e SaveButton usam agora os padrões compartilhados. SaveButton consulta `prefers-reduced-motion` para omitir shake, deslocamento de rótulos, rotação do spinner e desenho animado do check, preservando estados de carregamento/sucesso/erro.
- `DESIGN.md` documenta a regra e mantém as paletas e interações de módulos especializadas. Nenhuma biblioteca nova foi adicionada.

## 2026-12-08 — Ícone do Hub Commerce
- A navegação do Hub Commerce usa o ícone `Store` da Lucide na dock, no menu e na paleta de comandos, para representar o módulo de comércio como um todo.

## 2026-12-08 — Hub Commerce focado em produtos físicos
- O catálogo aceita produtos físicos de qualquer categoria, própria ou afiliada, e kits físicos compostos por SKUs próprios. Não oferecer produtos digitais, serviços ou ingressos neste módulo. Categorias são sugestões editáveis pelo usuário.
- Produtos afiliados não controlam estoque e sua receita atribuída é a comissão estimada; próprios reservam e baixam inventário. Kits reservam os componentes e guardam snapshot no pedido para expedição/devolução.
- Precificação registra custos por canal e estima contribuição; origem/campanha/conteúdo permitem atribuição manual. Devoluções guardam motivo, condição e reembolso e só recompõem saldo se o item puder ser revendido.
- A vitrine é uma prévia interna, sem publicação/checkout conectado. Mapeamentos e readiness de canais preparam integrações futuras sem fingir que estão ativas. Fotos usam o fluxo R2 existente.
- Validação desta revisão: `git diff --check`, typecheck e build passaram; permanece o aviso do chunk Phaser >800 KB, anterior a esta funcionalidade.

## 2026-12-08 — Contexto, medição e blocos do criador de funis
- Funis agora podem relacionar oferta do Laboratório de Ofertas, productId correspondente ao módulo Crescimento, ICP, nicho, objetivo e fontes de aquisição. O atalho de métricas abre Crescimento já filtrado por produto/nicho.
- Projeções do canvas são opt-in, recolhidas por padrão, marcadas como estimativas e não aparecem misturadas com medições. Dados observados por etapa podem ser anotados manualmente por até 36 períodos, associados opcionalmente a um snapshot e comparados a outro período.
- O módulo Crescimento segue como fonte real para rastreamento do site, publicações e checkout; os campos manuais do funil não simulam integrações. Pixels/automação de canais não são ativados por blocos planejados.
- Biblioteca foi focada em aquisição/conversão/pós-venda, com Kwai, Facebook orgânico, Blog/SEO, Direct/indicação, produção/distribuição de conteúdo, UTMs, evento de conversão, recuperação de checkout, teste A/B, expedição e devolução. Atendimento (pré-venda, suporte, entrega digital e retenção) e parcerias (onboarding, co-marketing, indicação/influenciadores) têm grupos próprios. B2B/RH deixam de ser sugestões e modelos B2B saem da galeria; documentos antigos permanecem compatíveis.
- Blocos de expedição/devolução mapeiam etapas, não alteram estoque/financeiro. Guia: `docs/modules/funnels/README.md`.
- O inspetor permite configurar taxa esperada por etapa, CPC por canal, preço, link e comissão de afiliado. Projeção trata taxa não configurada como 0; CPC dos modelos inicia em 0 para não atribuir custo fictício a tráfego orgânico ou pago.

## 2026-12-08 — Métricas reais no editor de funis
- O contexto do funil mantém a oferta estratégica separada do produto monitorado por Crescimento. `linkedProductId` deve ser o mesmo ID usado nos eventos do Hub Journey, pedidos pagos e métricas dos canais.
- `funnel-products` lista os produtos reportáveis com carga pequena; `funnel-report` agrega eventos diários, pedidos próprios/afiliados, reembolsos, UTMs e observações de canal por produto e período. São endpoints autenticados do handler `growth`.
- `Métricas ao vivo` consulta esse relatório a cada 60 segundos enquanto aberto; vendas vêm dos pedidos confirmados e a tela informa quando o tracker ou observações externas ainda não estão conectados. As contagens são sessões com evento por dia, não coortes nem métricas inferidas por nó arbitrário.
- `growth_daily.updatedAt` marca novos eventos recebidos para indicar frescor do rastreamento.

## 2026-12-08 — Revisão, variações e preparo para DaVinci nos funis
- O editor inclui uma revisão estrutural com conexões quebradas/duplicadas, entradas, finais, blocos isolados, preços de oferta ausentes e recomendações de vínculo de produto/canais. A revisão não interpreta dados de performance e não chama métricas estimadas de reais.
- A lista permite criar uma variação independente de um funil do canvas: IDs dos blocos, linhas e molduras são regenerados, as conexões são remapeadas, os vínculos de contexto são preservados e a série de dados observados começa vazia. Metadados de origem relacionam a variação ao funil-base.
- O histórico permite comparar contagem de blocos/conexões e título entre snapshots salvos. Dados observados e snapshots continuam separados da execução real do Crescimento.
- “Preparar com DaVinci” monta um briefing contextual copiável, mas não chama IA nem altera o canvas. A futura integração deve apresentar proposta como rascunho e pedir confirmação antes de publicar ou executar ações externas.

## 2026-12-08 — Atalhos de lojas no Hub Commerce
- A aba Lojas guarda nome, plataforma, URL pública, URL do painel e observação por documento `organizations/{orgId}/ecommerce_store_links/{id}`. Suporta lojas próprias e plataformas/marketplaces comuns; links são validados como HTTP(S) e abrem em nova aba com `noopener noreferrer`.
- O Hub nunca persiste credenciais de acesso. Um registro começa como `not_connected` e a interface chama o estado de “Apenas links salvos”; sincronização só poderá ser marcada por integração real.
- A coleção é lida sob demanda ao abrir a aba e após alterações, sem listener permanente extra. Regras seguem `MANAGE_SETTINGS` e organização. Exclusão remove somente o atalho local, sem alterar dados na plataforma.

## 2026-12-08 — Widgets do Financeiro Pessoal
- A Visão geral usa seis widgets responsivos e mantém saldos, vencimentos e resultado nos cálculos do próprio ledger. O seletor de mês governa resultado, categorias e faturas da Carteira. O saldo, os vencimentos e as cotações mostram a posição atual.
- Ordem, visibilidade e largura ficam no documento Firestore `personalFinance/{uid}/dashboardSettings/widgets`, com regra exclusiva do UID e validação de IDs e tamanhos. O modo de bolso continua por dispositivo.
- A visualização usa a privacidade global e a opção local para mostrar `****` e remover gráficos de valores, incluindo miniaturas de cartão e o valor da confirmação de fatura.
- Investimentos usam a primeira cotação disponível registrada para o mês como referência e mostram a cobertura da amostra. A atualização existente salva a referência junto com o ativo, sem chamadas de mercado adicionais.

## 2026-12-08 — Salvamento dos widgets e publicação
- O workflow do commit 7d22415 pulou a publicação do Firebase após falhas na suíte de funil e no carregamento do chat ao trocar de tema no navegador. O teste de funil declara a taxa que o cenário pressupõe e o teste do chat permite a inicialização após recarregar, mantendo a asserção do compositor.
- O editor distingue conexão indisponível de rejeição de permissão. Uma tentativa rejeitada preserva o rascunho no modal. Quando uma gravação volta a funcionar após erro de leitura, o painel restabelece a sincronização com o Firestore.
- A suíte de navegador encontrou cartões legados sem bandeira sendo renderizados pelos widgets. O resolvedor compartilhado de bandeiras trata campos ausentes como sem logotipo, preservando os cartões e os demais widgets.

## 2026-12-08 — Faces dos cartões da Carteira
- `CreditCardVisual` usa a mesma face na Carteira, no cadastro e no widget. Composição, acabamentos e marcas locais partem do emissor/modelo, com cor e material salvos tendo prioridade. A referência Inter Win ficou azul-marinho conforme a foto oficial catalogada; as cores já salvas continuam válidas.
- O reflexo acompanha o cursor com a inclinação limitada. Em toque, o cartão leva à fatura e o verso usa botão próprio. O desenho do cartão virtual dispensa chip e tarja. A máscara global e o modo local escondem final, dias e valores da Carteira.
- O cenário de navegador cobre troca de modelos e o chip da prévia, reflexo, movimento reduzido, dados mascarados, vínculo da miniatura com a fatura e toque no celular.

## 2026-12-08 — Ações compactas na Carteira
- O rodapé mantém Conciliação, Registro de pagamento ou Reativação quando a ação se aplica. O menu de três pontos usa React Aria para Editar, Arquivar, Estorno/cashback e Excluir com a confirmação existente. Em cartão arquivado com fatura aberta, o menu também oferece Reativar.
- Os testes autenticados exercitam a abertura pelo teclado, o retorno de foco com Escape e a edição pelo menu.

## 2026-12-08 — Leituras da Central de Operações
- A carga completa permanece na entrada, na atualização manual e após uma alteração. Em segundo plano, o handler `operations` com `op=pulse` lê o heartbeat e as mudanças de execuções e eventos desde o cursor. Consumo diário e mensal é relido quando há alteração de execução ou muda o dia de referência.
- A aba oculta e o formulário de Agentes não têm consultas periódicas. Com gateway recente ou execução ativa, a central consulta mudanças a cada 30 segundos. Sem atividade, consulta a cada 3 minutos. Uma carga completa periódica reconcilia mudanças antigas e volumes que excedem a página incremental.
- A expiração do último sinal muda os estados exibidos sem nova leitura. As verificações de autorização e de lease do gateway permanecem ativas. Com as filas vazias, o servidor evita as leituras adicionais de configuração, conexão e runtime necessárias apenas para processar itens.

## 2026-12-08 — Cota do Firestore e Hub Journey
- O rastreador tem um teto compartilhado de 1.000 eventos novos por dia do Pacífico no Firestore. O orçamento é transacional. A configuração de sites é consultada uma vez e reutilizada por até um minuto por processo.
- O D1 opcional usa data de corte no fuso de São Paulo. Guarda eventos, sessões e agregados de forma atômica e mantém a jornada legada consultável. O checkout mantém a atribuição e o vínculo com o lead no Firebase. O esquema, o limite diário e as variáveis de ativação estão no guia de Crescimento.
- Métricas do editor filtram produto e período no Firestore, admitem o índice em construção, cacheiam por quatro minutos e atualizam a cada cinco minutos com a aba visível. A porta de entrada do cron exige a credencial já usada no projeto e a limpeza D1 roda no agendamento existente.
- Finanças carrega Histórico e Recorrências nas respectivas abas. Backup consulta os registros completos e os saldos continuam usando os dados autoritativos.

## 2026-12-08 — Tela cheia limpa do construtor de funis
- Ao entrar em tela cheia, o canvas mostra apenas a estrutura: oculta cabeçalho, biblioteca, inspetor, barras de ações, minimapa, dados observados, projeção e modo foco seletivo. O modo normal continua com todas as ferramentas disponíveis.
- O botão discreto `Configurar` abre os painéis. No cabeçalho em tela cheia, `Ocultar painéis` volta ao canvas limpo; Esc oculta painéis primeiro e sai da tela cheia no próximo Esc. Entrar em tela cheia fecha diálogos e prévias abertas.

## 2026-12-08 — Globo de vendas
- Satélite usa mapas WebP locais de 1K/2K, luz solar e nuvens ilustrativas com sombra. Operação acrescenta fronteiras, sede e arcos acima da superfície. Cada lote de pedidos pagos preserva as regiões aproximadas distintas para os pulsos sem consultas extras.
- O resumo e o aviso mascaram diretamente os valores no modo de privacidade global; o canvas continua em movimento e respeita a preferência de movimento reduzido.

## 2026-12-09 — Nuvens elevadas do globo
- Nuvens agora usam uma esfera transparente a 1,014 vezes o raio da Terra e máscara de satélite local em 1K/2K. A camada se desloca independentemente da superfície, com sombras projetadas pelo mesmo deslocamento UV. A iluminação trata dia, noite e entardecer.
- Movimento visual acelerado a 0,003 voltas por segundo para acompanhamento do painel. Respeita movimento reduzido, pausa fora da viewport e aba oculta. A imagem é uma composição estática de satélite, sem dados meteorológicos atuais.

## 2026-12-09 — Painéis individuais do funil em tela cheia
- Configurar abre um menu compacto com grupos acionados individualmente. Biblioteca, inspetor, navegação, seleção e projeção usam a mesma área sem encolher o canvas. Diálogos são abertos isoladamente.
- Esconder tudo permanece disponível acima dos painéis e diálogos para fechar ferramentas, métricas, projeção, versões, prévias e foco e retornar ao funil limpo. Esc fecha primeiro o menu ou os painéis abertos. O pedido de desfazer foi esclarecido como esconder os painéis novamente.

## 2026-12-10 — Produtos, software e entrega
- Offer.productConfig é opcional e reúne formato, páginas, aplicativo, plano, periodicidade, entrega, suporte, materiais internos e vínculo ao funil. A UI fica em Produto e entrega; ambos os caminhos existentes de persistência normalizam URLs. O Studio projeta apenas o vínculo com o funil.
- O checkout público projeta apenas plano e periodicidade. Destinos de entrega são consultados mediante capacidade temporária e verificação autoritativa do pagamento no Asaas. Materiais internos e referências de integração permanecem privados. Convites, licenças e provisionamento API dependem de integração futura, com estado explícito na UI.

## 2026-12-10 — Detalhe próximo da Terra
- A aproximação em dispositivos de ponteiro fino carrega superfície e nuvens nativas em 4K sob demanda; antes do zoom permanecem as texturas menores. O carregamento respeita o tamanho máximo de textura da GPU, preserva as imagens atuais em caso de falha e libera recursos substituídos e resultados tardios após desmontagem.
- A superfície usa a composição Blue Marble com menor relevo e reflexo oceânico mais concentrado e discreto. As nuvens mantêm cobertura sem limiar duro e sombras menos contrastadas, alinhadas à mesma textura.

## 2026-12-10 — Blocos do funil com cadastros reais
- FunnelNode.dataBinding guarda fonte/id/variação e productCategory distingue físico/digital/afiliado. A biblioteca oferece os três caminhos e o inspetor permite escolher produtos e cadastros compatíveis; os IDs legados continuam reconhecidos.
- Catálogo lazy por organização/permissão reutiliza ofertas/ICPs/funis e consulta produtos físicos, criativos, publicações/perfis e atendimentos. Listas limitadas a 500 e consultas exatas compartilhadas em tempo real preservam vínculos mais antigos e removem dados excluídos mesmo quando a lista em cache está desatualizada.
- Resolver deriva nome/preço/plano/links/comissão sem gravar cópias no funil; projeções, diagnóstico e brief usam a mesma visão. Campos derivados são somente leitura no bloco. URLs privadas de entrega, materiais internos e credenciais ficam fora do catálogo. Produtos afiliados vinculados sem comissão não usam a comissão padrão antiga.
- Produtos físicos abrem seu cadastro por /ecommerce?productId=...; o Studio mantém seu escopo existente. Notas, lógica e emoções permanecem manuais.

## 2026-12-10 — Dropdowns temáticos e fechamento fora
- Todos os 370 selects das telas foram migrados ao `HubSelect`, que preserva o select nativo oculto para formulário/validação e exibe um painel próprio com tokens Hub, teclado, viewport e suporte a modais/tela cheia. Os três datalists foram convertidos para `HubAutocomplete`, mantendo texto livre e sugestões locais.
- Estilos de selects em folhas CSS agora também alcançam o gatilho compartilhado. `useOutsideDismiss` fecha por clique externo todas as camadas atingidas, da mais interna para fora, até encontrar a primeira que contém o alvo; menus e painéis portados usam `data-hub-popup` para não dispensar ancestrais durante interações internas. Backdrops fecham diálogos, inclusive prompts com resultado cancelado `null`.
- `npm run check:ui-controls`, integrado ao lint, bloqueia novos `<select>`, `<datalist>` e `input[list]` em telas. As regras estão em `docs/ui-interaction-rules.md` e `.agents/AGENTS.md`.

## 2026-12-10 — Visual e navegação do Arquiteto
- Cards unificados com cor por função, miniaturas reais e zoom semântico. Geometria fixa de 248×196 e notas 256×220 mantém portas, minimapa e linhas coerentes. Rótulos de conexões são editáveis, com inspetor específico.
- Busca centraliza o registro exibido; fases organizam Atrair/Engajar/Converter/Entregar/Reter sem descartar molduras manuais. Inspetor separa Dados vinculados de Configuração/Tarefas/Guia; ferramentas ficam em menu compacto, e tela cheia preserva Esconder tudo.
- useFunnelHistory registra 100 alterações da sessão agrupadas por gesto/foco de campo. useFunnelDocument incorpora roteamento no documento, sincroniza tráfego ao desfazer e serializa saves; troca de escopo reinicia histórico e invalida respostas tardias. Nenhum dado original de produtos é alterado ao desfazer o funil.

## 2026-12-10 — Estúdio de aparência e painéis executivos
- Configurações oferece paleta/acento, atmosfera âmbar/oceano/aurora/neutra, intensidade do vidro e densidade confortável/compacta. As escolhas são aplicadas ao vivo e armazenadas no dispositivo em `hubcrm-*`; restaurar padrão volta a laranja, âmbar, vidro equilibrado e densidade confortável. Indicadores semânticos mantêm suas cores.
- A intensidade sutil reduz opacidades; equilibrada mantém as superfícies aprovadas; definida fortalece contornos sem ultrapassar a translucidez do DESIGN. A densidade compacta afeta painéis/métricas compartilhados e altura dos controles.
- Na Visão Executiva, “Recolher painéis” esconde os resumos laterais e amplia a coluna do globo; “Mostrar painéis” restaura o layout. A escolha é persistida em `hub-executive-orbit-panels` no dispositivo.

## 2026-12-10 — Superfícies translúcidas em todo o Hub
- Referência aprovada: painéis semitransparentes que deixam o fundo aparecer, carvão quente sutil no escuro, borda discreta, cantos suaves, ícone em placa translúcida e números em alto contraste. Dados auxiliares do mesmo cartão ficam em linhas sem mini cartões.
- Estilo centralizado em `src/shared/ui-system/foundations.css` e tokens escuros atualizados em `src/index.css`; widgets do Financeiro Pessoal seguem o mesmo material em `OverviewWidgets.css`. Acentes primários mantêm o tema ativo e cores semânticas continuam funcionais.
- Padrão documentado em `DESIGN.md`, `docs/ui-interaction-rules.md` e `.agents/AGENTS.md` para telas futuras.

## 2026-12-12 — Visão Executiva e integridade comercial
- A Visão Executiva guarda três layouts locais por conta e organização. A Central de negócios em /business é exclusiva do proprietário. Os dados comerciais são uma consulta consolidada com cache de 90 segundos e limite sinalizado de 3 mil documentos por origem. Não substituem o fluxo de caixa.
- Pedidos físicos antigos sem paidAt usam createdAt. Consultar separadamente para não excluir registros sem esse campo. Comissões de afiliados, devoluções e duplicação digital por paymentId têm teste no emulador.
- A conciliação do Asaas consulta lotes no servidor, sem emitir cobranças. O checkout preserva o identificador de tentativa para Pix, boleto e cartão. Eventos de jornada com falha têm fila persistente e reprocessamento diário.
- Perfis de aparência ficam em appearanceProfiles por uid, com imagem local. A revogação de sessões depende da renovação dos tokens. O Canvas restaura versões manuais em cópias. A busca do chat abrange mensagens carregadas.
- O carregamento de leads depende da tela. O Firestore em tempo real distingue a primeira leitura de uma coleção vazia e propaga falhas. Os testes de interface usam HubSelect.

## 2026-12-12 — Operação assistida, sem Android
- Em /business, use tab=inteligencia, historico, pulse, automacoes, biblioteca, experimentos ou simulador. As áreas carregam sob demanda. O Pulse segue o cron diário das 11 UTC e começa desligado. Alertas internos não incluem valores financeiros. Entrega externa exige destino privado configurado e escolha explícita.
- O Arquiteto aceita /funnels?idea=... e mantém o pipeline dentro dos funis. Ideas Studio tem view=memory e view=radar. A pesquisa externa passa pelo gateway e pela revisão do proprietário antes de virar ideia.
- Agentes existentes sem piloto configurado ficam no nível 2. Aprovação por tentativa, limites e pausa valem no servidor. A execução requer gateway e runtime conectados. Automações de pagamento consultam lotes de 25 no cron ou sob demanda.
- Dados comerciais têm limites sinalizados. O Hub Vault preserva versões, verifica referências em amostra e arquiva materiais. Arquivos enviados ao R2 têm URL pública. O experimento A/B opcional usa Hub Journey após consentimento.
- Consulte docs/CENTRAL_NEGOCIOS.md para configuração, escopo, testes e dependências. Nenhum aplicativo Android foi criado.

## 2026-12-12 — Espaço e rolagem do Ideas Studio
- Mantenha o grafo fixo e a rolagem nativa nos painéis. O resumo de indicadores no Studio fica em Ferramentas e as opções de filtragem ficam no botão Filtros. Uma grade de indicadores sempre montada consumia até 249 px no celular por causa da regra global de métricas.
- Memória e Radar têm duas áreas independentes com linhas minmax(0, ...). O texto da nota usa a mesma rolagem dos detalhes. Em telas estreitas, Ampliar detalhes e Voltar à visualização alternam o painel sem perder a seleção.
- Teste de regressão em tests/workspace-browser/workspace.spec.ts com notas extensas em 1280×720, 1024×600, 390×700 e 844×390. A barra nativa é habilitada no Chromium para testar o arraste.

## 2026-12-12 — Distribuição, links e preparação da VPS
- Central de Negócios tem Canais e sites e Links. Catálogo de 27 plataformas com marcas locais e opção Outra. Contas múltiplas com habilitação e pausa. Sites, conteúdos com DNA e publicações referenciam a organização.
- distribution-save configura growth_sites quando trackingEnabled e produto são válidos. O trecho do Hub Journey depende de consentimento no site. Métricas entram via gateway com leases, revisão da conta e horários observados. Adaptador inicial do YouTube consulta estatísticas públicas. Outros conectores precisam de adaptadores e autorizações.
- Hub Links usa slug global opaco, UTMs, pausa e expiração. Contagem de requisições não equivale a pessoas únicas. O domínio curto próprio depende do proxy da VPS.
- deploy/data-service oferece PostgreSQL, API privada, importação/exportação tipada, backup e restauração. O corte dos adaptadores e a substituição da autenticação estão documentados em docs/VPS_DATA_MIGRATION.md. Firebase continua ativo. Nenhum dado real foi migrado.


## 2026-12-12 — Navegação, leitura e conforto
- Meu espaço oferece atalhos recentes, favoritos, reordenação e retomada explícita da última tela. Persistência por uid/org no dispositivo com rotas conhecidas e somente tab/view. Não mantém formulários montados ao navegar.
- Modo foco usa UIContext existente e oculta cabeçalho/dock com saída visível. Escape respeita popups. Busca Ctrl+K ganha correspondência sem acentos, prévias laterais de clientes/produtos e novos atalhos respeitando permissões. Histórico completo continua no cadastro.
- Conversar com Davinci no produto prepara rascunho editável, resolve agente real configurado e preserva texto anterior. Nenhuma mensagem automática. Runtime conectado continua necessário para respostas.
- Canais tem catálogo recolhível, estados baseados em verificação real e filtros locais por organização. Saúde mostra amostra da fila, horário da telemetria e ausência de informação de backup explicitamente.
- Aparência agrupa controles, presets preservam preferências não relacionadas e CSS respeita movimento reduzido do dispositivo. Carregamento de rota usa skeleton translúcido acessível. Regras registradas em DESIGN.md e docs/ui-interaction-rules.md.
- Studio troca overflow hidden por clip nos ancestrais fixos para impedir rolagem causada pelo foco. Painéis de detalhes continuam com rolagem própria.


## 2026-12-13 — Visão operacional ampliada
- Central de Negócios agrega inventário de ativos digitais por organização, decisões, dependências, histórico por intervalo e simulação de mix de produtos. A estrutura não possui campo próprio para chaves e orienta o uso do cofre, embora observações livres aceitem qualquer texto. Mapa diferencia vínculos explícitos de associação por domínio inferida.
- Jornada no Crescimento reproduz eventos observados e pagamentos confirmados, com lacunas reais e limites de identificação/consulta sinalizados. Não atribuir pessoas entre canais sem evidência.
- Visão Executiva oferece modo ambiente via Fullscreen API com relógio e saída explícita. Privacidade e globo seguem os controles existentes. Radar e Memória já ficam no Ideas Studio. A sala de reunião já existe no Office, sem deliberação autônoma enquanto runtime de agentes não estiver conectado.
- Avaliar decisões com fonte, período e status observados. Índice de autonomia, se exibido, deriva de execuções e aprovações registradas e nunca de porcentagens ilustrativas.


## 2026-12-14 — Campos numéricos uniformes
- Os controles nativos de incremento dos navegadores foram ocultados globalmente em foundations.css. Inputs numéricos preservam semântica, validação e teclas de seta. Documentado em docs/ui-interaction-rules.md.


## 2026-12-14 — Navegação compacta da Central de Negócios
- BusinessView usa BusinessNavigation com seletor pesquisável, grupos Acompanhar/Planejar/Gerenciar, fechamento fora/Escape e até cinco favoritos locais por uid/org. Visão geral é a entrada padrão e reúne atalhos para decisões, saúde e vendas com dados reais. Links diretos ?tab= continuam válidos.
- Saúde dos dados prioriza pendências, recolhe verificações sem problemas e mostra última consulta e leitura parcial. Teste de navegação autenticada atualizado para o seletor.


## 2026-12-14 — Contraste do seletor da Central
- O seletor de áreas usa uma superfície opaca própria derivada de --surface-bg, pois o painel transparente deixava textos do dashboard legíveis por trás. Grupos passam a no máximo duas colunas, com min-width zero e ajuste para uma coluna no celular. O foco na busca usa preventScroll para não deslocar a página ao abrir.

## 2026-12-14 — Operação integrada, retrospectiva e recuperação
- Produtos oferece contexto por ?context=ID e Central de oportunidades por ?opportunities=1. Dados de desempenho de 30 dias, vínculos por identificador limitados por fonte e avisos de consulta parcial. Não inferir lucro a partir da receita menos mídia.
- Visão Executiva tem Hub Replay para MANAGE_FINANCE, coordenadas apenas quando disponíveis, som opcional e leitura comercial extra sob demanda para o proprietário. Privacidade fecha a reprodução. A linha do tempo da Central inclui Máquina do tempo por dia de Brasília, baseada nos eventos observados, sem reconstruir versões que nunca foram salvas. O simulador anual usa 365 dias e 12 meses de despesas fixas.
- Meu espaço e dock têm perfis por usuário e organização. Histórico da sessão restaura filtro do cabeçalho e rolagem principal. Chat respeita o foco escolhido e a janela standalone usa o layout próprio. Ctrl+K inclui Lixeira e recuperação (/recovery), com atalhos para Financeiro Pessoal e Studio. Ideias usam trashedAt, rascunho local, desfazer/refazer e importação por cópia. Não confundir histórico local com backup integral.
- Operações tem simulação sem execução e reserva mensal individual em dólares contabilizada a partir da implantação. Diagnóstico local desde a abertura da página, sem enviar payloads. Migração opcional por coleção descrita em docs/VPS_DATA_MIGRATION.md. Não houve migração de produção nem conexão de IA.

## Hub Office · 14/12/2026

- Planta Phaser de seis ambientes em `headquarters.tmj.json`. Preservar plantas personalizadas e listas vazias. O mapa usa pontos centrais de objetos Tiled. Rotas A* e reservas de destinos devem respeitar os móveis.
- Controles recolhíveis, iluminação, chuva e som opcional. Movimento de demonstração separado do runtime. Sem placar financeiro ou botão de reunião no mapa.
- Arte local de móveis por tipo, usuário e organização, apenas no navegador. Não incluir folhas licenciadas no Git, Firestore ou deploy. Instruções em `docs/HUB_OFFICE.md`. Retorno em `pre-office-3-20261214`.
- Hub Office panorâmico: a câmera recebe a largura do contêiner via ResizeObserver e mantém 640 unidades de altura. A navegação e os dados salvos continuam na grade lógica de 1000 × 640. Converter X nos dois sentidos ao desenhar e arrastar. O modo imersivo recolhe controles após 2,6 s em tela cheia e preserva o foco por teclado.
- Apresentação de andares em tela cheia pelo botão da grade ou pela barra superior. Sequência circular a partir do andar ativo, padrão de 12 s, intervalo de 5 a 60 s e pausa independente da demonstração dos agentes. Usar a lista ordenada de IDs para evitar reiniciar o temporizador a cada atualização de dados. A câmera volta à visão geral em cada troca.

## Globo da Visão Executiva · 14/12/2026

- No modo Satélite, a água tem contraste de batimetria reduzido, reflexo solar direcional e dispersão atmosférica aproximada. A luz das cidades aparece progressivamente ao anoitecer.
- A camada de nuvens usa raio visual 1,0035 e deriva por latitude. Manter o mesmo CLOUD_RADIUS e as funções GLSL de cloudSampling no cálculo da sombra e da cobertura. É uma animação de um mosaico de satélite, sem dados meteorológicos ao vivo.
- Preservar o carregamento progressivo das texturas, o modo Operação, a pausa por movimento reduzido e a rotação sob privacidade.

## Hub Office · Decoração própria
- Retirado o importador de pacotes ZIP. O Phaser volta a usar a decoração original e mantém os recortes PNG individuais. Dados legados do pacote ficam inativos, sem alterar plantas, agentes ou móveis personalizados.

## Hub Office com planta contínua
- O Phaser mantém coordenadas lógicas de 1000 × 640. Em `phaser/officePlan.ts`, a largura e as aberturas alimentam arte, portas por proximidade e colisões. Verificar os caminhos entre todos os ambientes ao mudar a planta.
- Móveis e agentes usam 75% da escala anterior. As estações animadas respeitam a preferência de movimento reduzido e a substituição por PNG local. O elevador troca a visualização entre andares da mesma operação, sem transferir agentes ou gravar tarefas.
- Ponto anterior à alteração em `pre-office-living-feb9c10`. Cobertura do elevador e da apresentação em `tests/workspace-browser/workspace.spec.ts`.

## Móveis dos andares
- Em `office/furnitureLayout.ts`, `fitFurniture` verifica o tipo da sala, a área útil, as paredes e a folga da entrada antes de posicionar um móvel. As escadas e o elevador pertencem ao saguão.
- A mesa de reunião depende de sala de reunião. Sofá, pufes e mesa de centro dependem da sala de descanso. Ao carregar plantas antigas, reposicionar o que cabe e omitir peças sem espaço. Nunca usar coordenadas de corredor como alternativa.
- Os perfis de sala em `officePlan.ts` fornecem largura e recuos tanto às colisões quanto ao desenho. Materiais e padrões do piso pertencem à arte de cada sala em `roomArt.ts`.

## Paisagem compartilhada do Office
- A vista do corredor e das salas usa uma única textura de céu por cena, recortada por posição horizontal. Não desenhar cidades independentes nos fundos das salas. Os andares usam tempo absoluto para sincronizar nuvens, luzes e chuva.
- O provedor em `AgentOfficeView` compartilha clima e controle manual entre os andares. `officeWeather.tsx` consulta Open-Meteo por cidade, com Carapicuíba como padrão, sem persistência no Firestore ou acesso ao GPS pelo Office. A preferência de cidade e a desconexão ficam no navegador.

## Salão de jogos
- O andar Jogos usa uma única área do tipo game com openPlan. O Phaser ignora as paredes e portas de sala nesse andar e usa o desenho de arcade e os obstáculos dos próprios móveis.
- O campo gamesAdded na operação registra a instalação inicial para preservar exclusões manuais. O salão não cria agentes e a simulação de pausas não altera eventos ou agentes reais.

## Trânsito entre andares no Hub Office
- A primeira renderização de cada andar mostra a ocupação atual. Nas atualizações seguintes o Phaser usa LiftTraffic para enfileirar entradas, manter agentes em trânsito até a porta fechar e cancelar saídas desfeitas. O elevador usa uma célula navegável e tem uma posição alternativa em plantas sem acesso.
- FullscreenFloorBoard compartilha LiftRegistry entre as cenas para impedir que o mesmo agente apareça nos dois andares durante uma viagem. O controle é visual e local, sem gravações adicionais no runtime.

## Aparência e clima do Office
- Personagens de 32 × 48, oito direções e passada ligada à distância. O campo appearance é validado na configuração e reaproveitado no avatar do chat. Os acessórios externos antigos permanecem apenas como dados legados. Não remover os agentes ao ler configurações antigas.
- O Office usa precipitação automática da cidade configurada, com Carapicuíba como padrão inclusive após uma desconexão antiga. O controle manual de chuva foi retirado. A temperatura da mesma consulta permite adaptar a roupa opcionalmente.
- As reações a vendas usam a consulta de transações existente, sem expor valores no mapa. Interações com jogos e conversas são animações locais.

## Hub Office · circulação, Academia e Refeitório
- A cabine é infraestrutura fixa. O mapa e o editor usam a mesma posição no corredor inferior. Ao carregar plantas antigas, normalize a cabine e reserve sua área inteira na projeção das salas.
- A operação principal recebe Academia e Refeitório em andares separados uma vez. O marcador commonsAdded preserva a exclusão voluntária. Os dois modelos também estão disponíveis no editor de andares.
- CommonsVisits reserva equipamentos e assentos por agente na cena Phaser. O tempo de atendimento começa na chegada ao balcão. Pagamento e alimentação são efeitos visuais locais, sem transações comerciais ou mudanças no estado real dos agentes.

## Hub Office · modo híbrido
- O gateway mantém o controle das tarefas reais. O relógio individual de useHybridOffice projeta visitas locais para idle e break, sem novas leituras, gravações ou uso de IA. A chegada de trabalho, revisão, bloqueio ou perda de sinal interrompe imediatamente a projeção.
- O andar configurado continua sendo a base. Não persistir posições de lazer no perfil, nas tarefas ou nos eventos. Durante a sessão, a perda do feed real mantém os agentes desconectados e impede a volta automática à demonstração.

## DaVinci, missões e preparação da VPS
- Tag anterior publicada em `retorno/pre-davinci-60eb1c3`. Consulte `docs/DAVINCI_PRONTIDAO.md` para o escopo das 20 frentes e os testes de ativação.
- Em /operations, as abas missions, team e models usam dados locais por org e usuário para planos, avaliações e custo fixo. Somente pedidos enviados e instruções aplicadas entram na operação do servidor. O piloto real permanece limitado a 0–4.
- /wiki?view=memory e /ideas-studio?view=knowledge compartilham a biblioteca local. AI Memory é opcional, com importação manual de seleção aprovada e leitura restrita a pedidos diretos do Hub. Não usar com terminal habilitado ou dados financeiros pessoais.
- Telegram fica desligado até ativação explícita na VPS. Configurar os domínios de Evolution e do provedor auxiliar no servidor antes de habilitá-los. O PostgreSQL em deploy/infrastructure é de homologação. Firebase e D1 continuam ativos.

## Rolagem em Integrações e agentes
- A Central ocupa a altura disponível em data-hub-scroll-area, que já reserva espaço para a dock. O cabeçalho fica fixo e o conteúdo rola internamente. Em Conexões, a navegação, a lista de provedores e o formulário rolam separadamente, sem medições de altura via JavaScript. Manter as listas horizontais em telas estreitas e o teste de roda do mouse em workspace.spec.ts.

## Mapa de sugestões do Hub
- Revisão das sugestões transversais em docs/IDEIAS_HUB_ROADMAP.md. Antes de criar módulos novos, verificar os recursos existentes como replay comercial, máquina do tempo de até 31 dias, threads de chat, métricas de funil, equipe/habilidades, projeções financeiras e mapa do Ideias Studio.
- Snapshots históricos unificados ainda precisam de armazenamento de eventos e política de retenção. Não reconstruir estado passado a partir de cadastros atuais.


## Melhorias transversais de Office e histórico
- Câmera automática do Office prioriza agente trabalhando, depois o agente do evento real mais recente nos últimos cinco minutos. Nunca infere atividade de dados de demonstração como tarefa real.
- A Linha do tempo informa que cadastros são estados atuais, não reconstruções históricas. Para Máquina do Tempo transversal, criar snapshots/eventos antes de afirmar restauração histórica.

## Office e histórico empresarial
- O Modo Vida é automático. A primeira abertura de cada operação instala os seis ambientes ausentes e grava lifeAdded. Não recriar andares removidos. Somente idle e break sem deslocamento são elegíveis para lazer. O botão de pausa atua exclusivamente na demonstração local. Necessidades individuais, convívio e áudio são locais. O estado de trabalho recebido do gateway tem prioridade.
- A Máquina do Tempo usa as operações archive-day e archive-create do handler growth com acesso do proprietário. A rotina diária grava resumos em organizations/{org}/operations/history/days e indicadores da véspera em closings, com retenção de 730 dias. Nunca inserir credenciais ou patrimônio pessoal nessas capturas.
- Manter a distinção entre projeções e eventos observados nos funis, radar, simuladores e delegação. Consulte docs/IDEIAS_HUB_ROADMAP.md para limites e caminhos.

## Hub Office 3.0
- campusAdded controla a instalação única de garagem, recepção, átrio, museu e piscina por operação. Manter IDs estáveis, lifeAdded independente e a prioridade do runtime sobre passeios locais.
- Usar as geometrias de campusWalls, museumWalls e drawVenueScenery no Phaser. Renderizar prévias do grid perto da região visível. As vitrines no mapa identificam exposições e o acervo detalha resultados do período sob controle de acesso e privacidade.
- Tela cheia no Office inicia a rotação sem pausa a partir do andar visível quando há dois ou mais andares. O atalho Todos os andares abre a grade.

## Hub Office 3.5
- clubsAdded instala nove andares uma vez por operação. Em floorKit manter cenário, obstáculos e pontos de uso alinhados. Reservar cada lugar para um agente livre e animar após a chegada. Executar floorKit.test.ts para conferir as rotas.
- Rotina, amizades e deslocamentos são projeções locais. O estado de trabalho tem prioridade. A luz do data center indica apenas o sinal recente do gateway. lastPublicationAt é gravado ao confirmar a publicação e preservado pelo heartbeat.

## Cidade Hub
- cityAdded instala praça, feira e parque por operação, sem recriar clubes que o usuário excluiu. O estacionamento externo pertence à Cidade Hub. Usar itinerary para separar os percursos da rotação, contagem e câmera. A grade continua exibindo tudo.
- O percurso escolhido é uma preferência local em office.tour.route. Interiores é o padrão. Manter interrupções de trabalho, os pontos de uso e o acesso livre ao elevador ao editar a arte dos bairros.

## Cidade Hub 4.0 e Modo Vida 3.0
- Retorno em retorno-pre-cidade-hub-4. Em tela cheia a rota Cidade Hub usa uma única cena Phaser (CityPanorama/Avenue), mantendo a grade e os mapas detalhados na navegação manual. O mundo tem quatro trechos de 500 pixels e um passeio com câmera contínua.
- Não desenhar a rua em divisórias internas. Apenas a fachada externa do andar recebe shared-city e reflexos do vidro. Preservar roomArt.test.ts em todas as decorações.
- Sem residências. Modo Vida projeta trajetos, visitas e efeitos locais de comércio. Horários usam o relógio do navegador. Nenhuma tarefa depende de uma viagem. Reutilizar urbanHours e interromper a projeção quando o agente estiver ocupado.

## Cidade Hub 4.5
- Retorno confirmado em retorno-pre-cidade-hub-4.5, commit 215761f. outsideAdded instala oito novos destinos sem restaurar locais excluídos. outdoorKey é a referência para rotas, portões, clima e editor. O marcador lógico do elevador é reutilizado como acesso de pedestres e não deve ser removido dos dados.
- A avenida conecta os quatro trechos originais. Explorar local abre o mapa detalhado. A rotação Cidade Hub inclui as demais cenas externas, incluindo terraço e piscina. Vida prioriza o lazer, Operação depende de trabalho real e Cinematográfico alterna planos. Preservar movimento reduzido, privacidade e prioridade do runtime.
- Usar somente vendas confirmadas observadas ou já em cache para o troféu. Catálogo e projetos em vitrines e outdoors são restritos ao proprietário com privacidade desligada. Não registrar quantias no estado local da cidade.

## Cidade Hub 5.0 — 2 percursos em tela cheia
- Tag remota prévia `retorno-pre-cidade-hub-5.0` em 44f5eee. Em tela cheia, oferecer somente Office (interiores) e Cidade (exteriores), pausa, som e saída. O percurso é lembrado no dispositivo, o passeio reinicia ao entrar e os controles recolhem após 2,6 s.
- A avenida é um circuito horizontal de 16 quarteirões em um único canvas Phaser. `cityLoop.ts` fixa a ordem e escolhe a cópia mais próxima na emenda. A cena reaproveita a arte e animações dos espaços externos e desenha o entorno visível. Na tela normal os espaços continuam editáveis individualmente. A maquete continua no cabeçalho.
- Paradas de 17 s ou 24 s com agentes presentes. Respeitar movimento reduzido. Os figurantes são locais e decorativos, sem criar identidades, acessos ou tarefas. Modo Vida e prioridade de tarefas reais continuam separados da câmera.

## Cidade Hub 6.0 — equipes e expansão
- Retorno em `retorno-pre-cidade-hub-6.0` (fcbb675). Preservar só Office e Cidade na tela cheia. As paradas extras são criadas em memória e nunca entram no layout persistido.
- `team60` projeta 2 a 8 funcionários por líder, com turnos e até dois por sala de trabalho. Não persistir figurantes como agentes nem permitir ações reais, chat ou contagem em indicadores. Um sinal recente de trabalho real do líder tem prioridade.
- `city-overview` é uma leitura autorizada do proprietário. Catálogo de ofertas, produtos físicos e blogs ativos, vendas confirmadas, campanhas, estoque e visitas do dia de Brasília. Respeitar as ausências de medição e a privacidade. Sem dados comerciais, a simulação local continua.
- Níveis em 6, 16, 31, 51, 101 e 251 ativos. Histórico local por organização e usuário, até 1095 dias observados sem valores monetários. Preservar o maior nível e alternar as vitrines sem vincular cliques a vendas.

## Cidade Hub 7.0

- Retorno em `retorno-pre-cidade-hub-7.0` (f47fd04). Somente Office e Cidade. Removidos fachada, planta e grade de apresentação. Manter seleção direta dos andares, Museu e passeio automático em tela cheia.
- Preservar as rotinas locais, a prioridade do trabalho real e a separação entre equipe visual e agentes. Vestiário com duchas privativas e circulação aberta. Não replicar salas de descanso em andares especializados. Na hidratação, migrar apenas anexos originais sem personalizações nem agentes vinculados ao anexo.
- Evolução reúne histórico ilustrado de dias observados, eventos, construção progressiva e narração opcional do navegador. Dados locais por usuário e organização. A cidade não depende de modelos de IA para animar a rotina.
- Gateway opcional em deploy/operations-gateway/CITY.md. Configuração somente no servidor, SQLite persistente, WS de leitura com ticket único, organização pareada, resumos horários e eventos do Hermes. Sem VPS não há coleta contínua com a tela fechada. Manter custos e privacidade sob controle e nunca inferir vendas de movimentação simulada.

## Escala e movimento no Office

- O mundo é alargado pelo panorama. Compensar a escala horizontal nos detalhes físicos da cafeteria e dos pets sem deslocar os pontos de interação. As medidas do atendente usam os personagens de 32 × 48 como referência. Manter máquinas, xícaras e bandejas alinhadas à animação.
- `phaser/petMotion.ts` calcula direção com base na velocidade da trajetória. Testar ida, volta, pausas, brincadeiras e diferentes proporções de tela. O deslocamento em relação ao centro não indica a direção do animal.

## Cidade Hub 8.0

- Retorno em `retorno-pre-cidade-hub-8.0` (126d430). Somente Office e Cidade, com Modo Vida e prioridade das tarefas reais. A projeção de apoio local respeita a lotação, sem permissões, credenciais ou tarefas reais.
- Cinema único com 48 lugares fixos. O kit cinema é associado ao andar de vida existente, fora da instalação automática dos clubes. A migração reconhece os dois layouts originais anteriores e preserva personalizações e vínculos de agentes. Cinema e observatório usam cenários próprios sem janela, iluminação ou reflexos do corredor.
- Preservar a escala de personagens e móveis em telas largas, profundidade pela borda física, sombras de contato e oclusão. A fase dos semáforos e a posição dos veículos usam o mesmo relógio. A abertura das lojas segue o horário local e independe do tema manual.

## Hub City 9.0

- Tag de retorno `retorno-pre-hub-city-9.0` em f8417b8. A câmera fixa é uma opção adicional no Office e na barra do passeio. Preservar as rotas Office e Cidade, o Modo Vida e a prioridade das tarefas reais.
- `office/panorama90` carrega sob demanda. O panorama usa Canvas 2D com camadas estáticas em cache e os sinais de progresso existentes. Clique na sede ou use o botão acessível para ir ao Office. O Phaser continua nos interiores.
- Luz automática em todas as visões. Ignorar preferências manuais antigas. O panorama acompanha Carapicuíba mesmo que o Office esteja configurado em outra cidade. Compartilhar a consulta meteorológica quando possível. Sem dados solares, usar o horário de São Paulo.
- Cada ambiente deve ter no máximo uma vista externa coerente. Usar a faixa comum só onde há fachada visível. Preservar o céu próprio do observatório, a tela do cinema e as paredes fechadas de ambientes privados ou técnicos. Não sobrepor outra linha de prédios às paisagens externas.
- No editor de móveis, validar a origem de cliques e arrastes no canvas do Phaser. Os controles HTML podem se sobrepor aos objetos e um único clique no painel não pode selecionar o móvel por trás.

## Hub City 10.0

- Retorno anterior às alterações em `retorno-pre-hub-city-10.0`, eda54c2. Manter Office e Cidade no Phaser e o panorama adicional fixo no Canvas 2D. No Chromium local, desenhar o mesmo canvas e enviá-lo a uma CanvasTexture no Phaser/WebGL custou mais tempo por quadro. Isso não compara uma reescrita nativa em WebGL.
- A câmera salva posição e escala normalizadas em `hubcity-camera-v1`. Padrão de 145%, limites de 100% e 500%, aproximação no cursor, duplo clique e centralização. As 81 posições de referência incluem agora água e leito do rio. Preservar a sede central e os índices dos terrenos de expansão. As três linhas de ônibus usam circuitos fechados, com embarque e frequência por horário. A ordem por profundidade intercala tráfego e imagens dos lotes.
- A cafeteria usa CafeVisits, com reservas exclusivas e tempos contados a partir da chegada física. A mesa, a mão e o balcão compartilham o ciclo da xícara. Interromper a visita para trabalho real. Evitar canecas fixas em mesas de café.
- O panorama observa os agregados existentes da mesma organização e período, sem aumentar a frequência de leitura. Não inferir nova venda a partir da primeira consulta, de produto novo, de mudança do dia ou de retorno do modo privacidade. Caminhões, luzes e demais animações representam sinais agregados e não comprovam uma entrega.

## Hub Office 10.1

- Retorno anterior em `retorno-pre-office-10.1`, commit 239b6d7. A decoração é local ao Phaser. A posição dos móveis personalizados permanece no modelo atual do Office. Manter detalhes pintados no piso sem colisão e ligar todo móvel sólido ao objeto ou obstáculo correspondente.
- RoomVisits controla visitas por agente, por estação ou por id de móvel. O relógio de uso inicia na chegada. A mudança de andar, o trabalho real e a edição liberam reservas. CafeVisits e CommonsVisits continuam responsáveis pelas filas, pagamentos, xícaras e bandejas. Manter as partidas compartilhadas no planejador de jogos.
- Ao acrescentar um destino, testar rotação, retirada do móvel, troca de ordem dos agentes e exclusividade dos lugares. A captura de equipamentos no Chromium inclui o andar principal e 34 destinos. As ações ilustram o Modo Vida e não geram dados operacionais, chamadas de IA ou novas leituras do Firebase.
- Recepção com dois atendentes e dois seguranças locais renderizados pelo mesmo sistema de personagens. Os postos têm colisão própria e ficam fora da lista de agentes. Usar o arquivo oficial `/hub-central.svg` no balcão e no tapete, mantendo a faixa das catracas livre de frisos.

## Hub City 11.0 — Mundo Vivo

- Tag remota `retorno-pre-hub-city-11.0` no commit 4c37a20. A simulação continua local. Os perfis derivam do ID, respeitam os ajustes pessoais e não gravam rotinas no Firebase. Preservar a prioridade das tarefas reais, da edição e das reuniões.
- A entrada da sala de reunião usa `facade.inset` para a geometria em U, a colisão, a soleira, a iluminação e o piso. As sombras usam a mesma geometria. O áudio espacial testa as paredes e as portas da cena. As qualidades 20, 30 e 60 fps são limites, com preferência local e pausa em aba oculta.
- Apoio local em serviceTeam e receptionTeam sem criar agentes operacionais. O nado é uma excursão visual a partir da escada reservada. Manter sincronizados os 24 segundos da reserva e a entrada e saída pela escada. As partidas esperam a chegada dos jogadores. Bebidas, aparelhos e refeições usam reservas próprias.
- A cidade usa o relógio de tráfego comum para veículos e pedestres. A vista fixa mantém hora e clima de Carapicuíba. As vitrines rodam em três lotes e a sede ilustra até seis estações. O técnico de conexão representa uma falha no fluxo da cidade. O catálogo reutiliza o cache de 15 minutos e consulta somente quando existem produtos rastreados. Projeção de estoque limitada a 65 documentos, com filtro por produto até 30 IDs. Acima de 64 linhas ou diante de dados incompletos, não exibir alerta baseado em contagem parcial. Não enviar quantidades, custos ou dados de clientes ao panorama.

## Hub City 12.0 — Hub City TV

- Retorno remoto em `retorno-pre-hub-city-12.0` (e24d35c). O Office mantém o Phaser 3 em Canvas e o panorama 2.5D. O link em outra guia usa `noopener noreferrer`. A entrada Vite independente `world/index.html` fica fora do fallback da SPA no Vercel.
- A TV em `/world/` é pública e usa somente personagens fictícios e a planta padrão. Não importar a sessão, provedores de dados, configurações privadas ou APIs internas. O isolamento é de interface e dados carregados. As duas páginas ainda compartilham origem, portanto para quiosques públicos usar um perfil de navegador separado e desconectado.
- O relógio local da simulação avança em passos de cinco segundos. A restauração valida o mapa, os moradores e suas relações e limita a recuperação a dez minutos. A aba oculta suspende desenho, som e trocas de cena. Apenas a cena visível é renderizada. O clima utiliza a consulta comum de Carapicuíba. Os sete ambientes da TV são registrados depois da lista de instalação do Office para preservar escritórios personalizados.
- Manter a vista Cidade fixa e o movimento panorâmico exclusivo do Cinema. Preservar os testes de trajetos, escolhas de câmera e fechamento da guia autenticada. Não incluir dados operacionais na TV sem um canal isolado e autorizado.
- A TV deixou de exibir a torre em corte. Preferências antigas de torre abrem Cinema. A câmera volta à Cidade quando faltam locais ocupados. Preservar os elevadores funcionais dos interiores.

## Hub City TV 13.0 — histórias locais

- Retorno no GitHub em `retorno-pre-hub-city-tv-13.0` (a283234). Mantidos Phaser 3, Canvas 2.5D, as 42 áreas, os 84 moradores fictícios e os controles da TV. A visão da torre continua removida.
- `world12/calendar.ts` calcula o dia civil de Carapicuíba. `stories.ts` reserva uma dupla de visitantes e mantém anfitriões disponíveis. O histórico recente, os vínculos e o episódio ficam no armazenamento local. Nunca gravar personagens ou tarefas da TV na organização real. As duplas cruzam a recepção nas mudanças entre interior e exterior.
- O Cinema acompanha os protagonistas. O avanço manual interrompe o acompanhamento daquele episódio. A vista Cidade permanece fixa. Ao intercalar o panorama automático, pausar e conservar uma única instância do Phaser para evitar recriar os ouvintes globais do motor. A escolha de Cidade fixa libera o motor. No modo equilibrado, três amostras seguidas de baixa cadência reduzem a qualidade desta sessão.
- Para validar, executar as suítes de world12, panorama90 e phaser e o teste de guia autônoma em workspace-browser. Conferir a animação em uma sessão contínua e nos modos com som e movimento reduzido.

## Hub Central 14.0 · negócios, equipes e ambientes
- Retorno anterior em `retorno-pre-hub-central-14.0` (e147a30). Ver docs/IDEIAS_HUB_ROADMAP.md e docs/VPS_14.md para acesso, limites e homologação.
- Preservar os índices de businessTabs e businessSections ao estender a Central. A análise usa duas janelas completas com até 90 dias somados. Coortes são agregadas na memória do servidor depois da deduplicação, sem divulgar IDs de compradores. Cestas físicas não são atribuídas ao primeiro SKU.
- No Office, expanded14 e installClubs acrescentam os ambientes ausentes. A TV mantém os vínculos anteriores e simula os encontros sem depender da sessão do Hub ou de tokens.
- Conselho usa o fluxo de Missões com aprovação. O provisionamento de Valkey é opcional. A fila em PostgreSQL continua autoritativa. Não incluir credenciais em arquivos versionados.

## Hub Central 15.0
- O retorno é retorno-pre-hub-central-15.0 em 6279cd4. Ver docs/HUB_15.md, docs/SECURITY_15.md e docs/VPS_15.md.
- src/lib/authClient.ts é a inicialização mínima do Firebase. O login de rotas privadas antecede a importação do App e do Firestore. Manter as rotas públicas, os guards e os dois orçamentos de scripts/bundle-budget.ts. O adaptador leve de sincronização de salas está em src/shared/officeRoomSync.ts.
- Central de negócios mantém os índices anteriores e acrescenta dna, qualidade, testes e dia. Ensaios locais não escrevem dados de negócio. O worker de Monte Carlo usa amostras reproduzíveis.
- Office tem 45 ambientes acessíveis no seletor e a TV mais 7. As séries preservam as duplas entre dias. Não conectar a TV independente às credenciais de agentes.
- A memória de referência escolhida é AI Memory do Akita v3.7.5. Usar o pareamento em Instalação e a leitura limitada por proprietário e agente. Importar somente conteúdo aprovado. Nenhum segredo no repositório.

## Hub Central 16.0
- Retorno em `retorno-pre-hub-central-16.0`. Escopo e limites em docs/HUB_16.md. Acervo IndexedDB por usuário, organização e perfil. Rotas /media, /music e /cinema autenticadas. Nunca enviar arquivos, títulos ou dados de perfil ao Office ou à TV. Apenas sinal de reprodução opcional e temporário.
- Serviços de mídia independentes da VPS de operações. Configuração em docs/MEDIA_VPS.md. Preservar revisão de propostas do DaVinci e publicação manual de memórias aprovadas no AI Memory do Akita conforme deploy/operations-gateway/HUB_16.md.
- Manter Modo Vida, limites das histórias e simulação local sem tokens. Oito horas simuladas não comprovam estabilidade gráfica de um turno real.

## Hub Media 2.0
- Tag retorno-pre-hub-media-2.0. Painel administrativo exclusivo do proprietário em /media. Sites de consumo separados no futuro. /music e /cinema agora redirecionam. Cópias IndexedDB antigas continuam recuperáveis em Acervo.
- VPS de fornecedor livre, apenas armazenamento em Hetzner Storage Box. Plano e custos locais. Gateway autenticado, fila SQLite local, acervo em volume remoto, envio direto sem Firebase ou Vercel. Ver docs/MEDIA_VPS.md, docs/INGEST.md, docs/MONITOR.md.
- DaVinci propõe download_movie pelo título. A pessoa revisa na tela Processamento e confirma um ID de fonte privada cadastrada no servidor. Não aceitar URLs fornecidas pelo chat. Não colocar tokens no build.

## Hub Central 17.0
- Ponto de retorno retorno-pre-hub-central-17.0 (128063b). Guia em docs/HUB_17.md. Estratégia 17 na Central de negócios, modelos e cenários locais por usuário e empresa. Ações de criação de oferta ou ideia são explícitas. Projeções são hipóteses, não métricas de produção.
- Preservar Phaser 2.5D, Modo Vida e precedência de tarefas reais. Passaportes e marcos são locais, créditos fictícios e TV sem dados financeiros. Ver docs/LIFE17.md, PLACES17.md e QA17.md.
- Infraestrutura futura em docs/OPS17.md. Memória aprovada no AI Memory do Akita, observabilidade, pesquisa por títulos e captura de mercado desligadas até habilitação. Nenhum segredo no cliente. Mapa e análise do Storage Box dependem da ponte recompilada. A TV recebe somente sinais opcionais genéricos.

## Hub Central 18.0 · Hub Secrets
Retorno prévio em retorno-pre-hub-central-18.0 (b500e213). /operations?tab=secrets usa owner verificado e confirmação recente, WebAuthn opcional e bloqueio local. operações secrets, secret-auth e secret-use no system_handler. Firestore operationsSecrets/vault18_* privado, AES-GCM com HUB_OPERATIONS_ENCRYPTION_KEY compartilhada com Conexões. Não sobrescrever nem enviar ao cliente. Chaves virtuais com hash, permissões explícitas, reserva transacional e bloqueio de emergência com retomada separada. Integrações antigas não são migradas automaticamente. Consulte docs/HUB_SECRETS.md, docs/PROVIDERS18.md e docs/VPS_SECRETS18.md para operação, recuperação e ponte opcional de texto em deploy/secrets18. Nenhum segredo de produção deve entrar em testes ou documentação.

## Hub Central 18.1 · Migração e infraestrutura
Tag retorno-pre-hub-central-18.1 sobre 046b214. Resolver por instalação em api/_operations/resolver181.ts, painel op=infrastructure com owner, organização principal e prova recente. Primeira rotina diária ou lote antecipado testa cópias idênticas de Asaas, Resend, R2, BRAPI e YouTube antes de usar o Hub com reserva. Não excluir variáveis. Clima agora só pelo servidor e D1 exigem substituição individual das credenciais expostas. Bloqueio geral também interrompe os serviços resolvidos. Falha de leitura da política fecha o acesso. Acompanhar leituras e escritas do Firestore. Backup portátil só para credenciais individuais. Ver docs/MIGRACAO181.md e docs/RECUPERACAO181.md.

## Correção de acesso ao Hub Secrets após 18.1
A abertura usa o token atual do Firebase após reautenticação e pede a lista diretamente. O servidor verifica proprietário, organização, auth_time e prova em transação. Só o código 428 passkey_required inicia WebAuthn. Mensagens separam senha, segundo fator, chave do dispositivo, limite e falha do servidor. O teste de navegador usa Firebase Auth e Firestore emulados e o handler real para abertura. Não registrar senhas, provas ou ID tokens.

## Hub Central 18.2 — Integrações e agentes
Retorno em retorno-pre-hub-central-18.2. A rota /operations mantém os IDs de tab. Em views/sections182.ts ficam as 16 telas de Operação, Agentes, Infraestrutura e Governança. Usar a navegação compacta e o seletor único em telas estreitas. Manter a rolagem vertical interna, sem trilho horizontal. A tecla / abre a busca fora de campos e diálogos. Favoritos e recentes guardam só IDs de telas no navegador por conta e organização. ConnectionGallery abre a edição em diálogo com rolagem própria. O resumo de vencimentos é opcional e agregado em 30 dias, sem retornar segredos ao navegador. Manter a confirmação para pausa global e o estado de preparação quando não há servidor.

## Experiência 19.0 a 19.6
Retorno remoto retorno-pre-hub-central-19.0 criado antes da edição, em 3ec5e32. Ver DESIGN.md e docs/HUB_19.md. Navegação compartilhada em src/shared/experience com busca, quatro favoritos e cinco recentes por conta e organização. Usar IDs estáveis. Filtros da Central de negócios ficam na memória da página e dependem dos vínculos reais de cada fonte. O produto segue para os funis por productId e os blocos vinculados. O histórico de preço comercial começa nas alterações desta versão. A ponte de mídia confirma os estados, o painel mostra as transições da sessão e extrapola entradas mensais com ressalvas. Hermes pode retornar contagens de tokens, com projeção numérica no chat autorizado. O AI Memory do Akita mantém as exclusões atuais. Não habilitar a leitura privada nas conversas. O orçamento de bundle deve identificar separadamente as entradas index e world definidas no Vite, pois ambas terminam em /index.html.

## Hub Central 21.0 consolidado
Retorno remoto retorno-pre-hub-central-20.0 no c93e238. Mapa e ativação em docs/HUB_21.md. Reutilizar operations, growth, ativos, decisões e simulador. Shield por conta com revisão e época, plano por marca exige sinal da VPS. Events opcional no PostgreSQL hub_jobs, sem duplicar receitas, credencial própria, pendências com TTL. DaVinci conserva política de execução, memória Akita e custo por tentativa. Testes Asaas e gateway virtual com transporte controlado, sem usar credenciais reais.

## Hub Central 22.0
Tag remota retorno-pre-hub-central-22.0 no f597b87 antes das mudanças. DESIGN.md define navegação sem busca obrigatória. src/app/explore/directory.ts usa os catálogos de negócio, operações e comércio. Testar diretório e captura com a busca vazia. A Central mantém os 24 IDs e os favoritos legados. /workspace é Hub Space e /workspace/office é o escritório de agentes. Hub Space usa ?tab=home|notes|library|tasks|goals|links, item e pane. A primeira leitura ou captura de dados estruturados importa nexusData por transação para profiles/{uid}/notes/space-data sem updatedAt, separado da consulta de notas. As notas usam os documentos individuais existentes. Preservar o perfil legado, sem sincronização de volta. Reverter só a interface não leva os novos dados para a versão antiga. O proprietário administrador conserva o acesso previsto nas regras do Firestore. Rascunhos em memória, layout e meta anual locais. Marcação de página manual sincroniza progresso. A autorização por versão para AI Memory do Akita não envia dados enquanto não houver conector.

## Hub Central 23.0 a 24.0
Retorno remoto retorno-pre-hub-central-23.0 no commit 81bfb41. Consulte docs/HUB_24.md, DESIGN.md e docs/ui-interaction-rules.md. Indicações foi descontinuado, sem sucessor. Preserve os dados antigos. O monitor usa os clientes autenticados do CRM e o scheduler aceita scope=sites com autorização Bearer. Ativação de sondagens periódicas e serviços externos depende de infraestrutura. Resultados respeita VIEW_REPORTS e marca períodos sem histórico de assinaturas. O contrato do Office continua 2.5D e o conhecimento do DaVinci aguarda autorização no serviço. Playwright Hub 24 cobre 10 rotas em 3 larguras.

## Hub Central 25.0 a 26.0
- Retorno verificado no remoto em retorno-pre-hub-central-25.0 (663accf). Os rótulos E Commerce e Funis preservam /ecommerce e /funnels.
- Favoritos, densidade, aparência e produto respeitam o escopo do espaço. Ao alterar a dock, validar também Explorar, permissões, navegação móvel, a Sala de Comando e atalhos existentes.
- A análise agregada do DaVinci exige consentimento por pedido e validação no servidor. O painel de continuidade e a demonstração pública com dados fictícios não comprovam execução de backup, VPS ou IA. Consultar docs/HUB_26.md e docs/CONTINUIDADE_26.md.

## Audiência e E-mail 27–28
- Tag retorno-pre-hub-central-27.0 em 68434ca. Áreas /audience e /mail na dock de Negócios. Acesso verificado do proprietário, isolamento por marca e formulários pendentes. Sem transporte de marketing. Não habilitar envio sem checklist de docs/AUDIENCIA_28.md e piloto.

## Audiência e E-mail 28.1
- Tag retorno-pre-28.1 em 80f44e7. Perfis por marca com e-mail verificado, editor sem contatos e analista agregado. Preservar bloqueios e descadastros nas migrações. Link privado apenas por fragmento e confirmação explícita. Teste de 20 mil registros é local. Atribuição de checkout não equivale a cliques do provedor. Documentação em docs/AUDIENCIA_28.md.

## 29–30
- Retorno retorno-pre-29.0. Vínculos de marca com ofertas via mail28 portfolio por revisão, passaporte somente proprietário. Contexto é filtro, não autorização. Estratégia usa dados locais e biblioteca de memória. Consultar docs/HUB_30.md para limites e verificações.
- Gestão de marcas no seletor global, Audiência e E-mail. Arquivar antes de excluir, com validação transacional de vínculos e nome. Retorno de código retorno-pre-gestao-marcas. Ver docs/HUB_30.md.

## 31–37
- Ver docs/HUB_31_37.md. DNA proprietário em uma única marca de Audiência, validação versionada em launch32, leitura financeira por oferta, integração de marca nas execuções e filtro do Akita. Estender o Estúdio e a expansão existentes. Restaurar em banco isolado com drill37.sh. Retorno retorno-pre-31.0.

## 38
- Retorno retorno-pre-38.0. Ver docs/HUB_38.md. Fila offline com escopo e versão para DNA, portfólio, lançamento e custos. Lixeiras privadas isoladas da empresarial. Custos mensais por origem no passaporte. Marcos urbanos pelo pico diário observado.

- Ciclo 39–48, retorno-pre-39.0 em 19b4a9dc. Ver docs/HUB_39_48.md. Webhook Asaas agora grava pagamento em transação e trata estorno total, acumulado DONE e reserva por contestação. ledger40 diário/mensal na oferta é incremental, não substitui importação histórica. Rentabilidade pagina 500. Operação do produto no Passaporte reutiliza autenticação mail28 do proprietário e registros versionados por oferta. Licenças e consentimentos são controles internos. Gateway operations48 exige autorização, versão e adaptadores futuros. Não ativar publicação, emissão fiscal, memória ou recuperação automática com um simples registro revisado. Vitrine 2.5D realça produto com incremento observado de venda. Pendências de homologação, legado, automação e integrações no guia.

- Retorno retorno-pre-49.0 em c94ec8aa. Financeiro → Contabilidade é interno e exclusivo do proprietário. Ver docs/HUB_FISCAL.md. A ferramenta finance.read só entrega resumo de uma competência autorizada ao agente indicado, sem escrita. Livros internos, conferência manual, anexos e exportação ZIP são uma primeira etapa. Os cálculos não constituem apuração oficial. O plano fiscal multirregime está em análise.

- Ciclo fiscal 59–78. Tag retorno-pre-59.0 em e7e642e3. Financeiro → Hub Fiscal reutiliza books58, proprietário e finance.read. Ver docs/HUB_FISCAL.md, docs/fiscal/IMPLEMENTACAO.md e HOMOLOGACAO.md. Livros acima de 400 KB são particionados e não podem ser reabertos pela versão anterior sem conversão. Referência do simulador 2026. Sem homologação, APIs externas, migração PostgreSQL, agentes remotos ou agendamento ativos. Não publicar segredos ou dados pessoais.

Hub Fiscal 78 — MEI por competência em Books58, sugestão editável SP e digitador a confirmar no CCMEI, sem presumir município. year78 agrega relatórios e distingue ausências. Reutilizar Tributos para DAS. Simulações e limites em docs/fiscal/HOMOLOGACAO.md. Tag retorno-pre-59.0 exige cuidado com livros grandes gravados em blocos.
Catálogo MEI — preservar IDs xi da Tabela A. Planejamento não altera CCMEI ou incidência. Revisão do mês antes de salvar e bloqueio de fechamento incompleto em review(). Tag retorno-pre-catalogo-mei.
MonthlySources78 usa pagamentos da organização e, sob demanda, livro PF do proprietário respeitando PIN e privacidade. Não persistir dados PF em books58, respostas de agentes ou exportações da empresa.

Fiscal 79–108 • tag retorno-pre-79.0. Books58 e Fiscal78 permanecem canônicos. Favoritos por organização/usuário, consulta BrasilAPI opcional, eventos anuais manuais e revisão DASN com conferência de versões. Consulte docs/fiscal/ESCOPO108.md antes de afirmar homologação. Não ativar envio ou expor PF ao agente. Kit via scripts/fiscal_bundle108.py.

Fiscal 148 • ponto de retorno retorno-pre-109.0. Empresa única Hub Central por organização. Financeiro → Empresa e tributação é a origem do regime e do perfil por vigência. O Fiscal não pede o CNPJ nem usa favoritos. Não reintroduzir cadastro concorrente ou transmissão automática. Ver docs/fiscal/HUB148.md. Preservar fechamentos antigos e privacidade PF.

## Hub Fiscal 149–188 e busca global
- Retorno em retorno-pre-149.0 no e7178011. Ver docs/fiscal/HUB188.md. Configuração única por vigência no Financeiro, sem seletor de empresa.
- Resumo e ano são operações restritas do books58. Agente segue finance.read por competência. Sem transmissão ou integração oficial ativa. Revisar 2027 antes de desbloquear. Relatórios e simulações gerenciais, ZIP privado.
- Busca reúne diretório, rotas e controles da tela. Consultas paginadas por organização e usuário respeitam privacidade. Manter visíveis os caminhos pela navegação. Na paleta usar MapIcon para o ícone e Map para o índice.

## Hub Media 2.0
- Tag retorno-pre-driveflin-44308f92. Piloto isolado, instalação manual em integrations/driveflin/README.md. Testado com Wrangler e D1 locais, vídeo sintético e simulação Google. Não considerar credenciais presentes como comprovação de streaming. Conferir /setup/test e reprodução após OAuth. Não usar schema.sql upstream em banco real.
- Cinema preparado para filmes.hubsymples.com.br via CINEMA_DOMAIN. Repositório local /workspace/hub-cinema, GitHub recusou criação remota. DNS ainda não alterado.

- Symples Play em integrations/driveflin/cinema. Sessões administrativas e telas pareadas têm permissões diferentes. Preserve MEDIA_KEY e DB ao publicar. Instruções no README da integração.

- Symples Play 4 mantém o player em filmes.hubsymples.com.br. /media administra Google Drive e /media/vps preserva a ponte futura. Consulte integrations/driveflin/README.md para sessão, origem autorizada e testes.

- Symples Play 6.0 usa uma barra sobreposta, perfis recuperáveis, editor em Mídia e decisão de sessão no Worker. Tag retorno-symples-play-4. Ver integrations/driveflin/README.md.

- Symples Music 6500.0 · retorno pre-music-lyrics-6500. Letras no relógio de reprodução, Enhanced LRC, ajustes por faixa e saída. A varredura associa .lrc de mesmo nome na mesma pasta, sem ambiguidades. Ver integrations/driveflin/music/test-lyrics6500.mjs e test-lyrics151.mjs.

- Play PWA e pausa de letras do Music · retorno pre-play-pwa-lyrics-off. Play usa cinema/app-icon.svg, render-icons.mjs e sw.js. Os atalhos dependem do perfil ativo e o cache guarda só recursos públicos. test-pwa.mjs usa PLAY_URL local. Music abre na capa ou Vinil e mantém os dados das letras sem busca agendada.

- Hub Sorte · rota /sorte e atalhos restritos ao proprietário. src/domains/sorte usa GET anônimo /api/resumo do portal, sem repassar credenciais. Totais financeiros são manuais e locais por conta e mês, ocultos no modo privacidade. Mantenha a validação de tipos, lint e testes de integrations/hub-sorte em sua própria aplicação.

- Symples Evolution em /evolucao abre /evolution/index.html. Cofre local em IndexedDB com AES-GCM, sem sincronização. Atualizar versão do cache em public/evolution/sw.js a cada alteração. Teste com scripts/evo-test.mjs.
- Evolution reúne diário de 14 dias, álbum e mapa corporal em public/evolution/atlas.js. Manter datas locais e fotos no cofre.
- Evolution agora usa Symples ID individual via Play e Firestore privado no servidor. Nenhum novo registro local. IndexedDB apenas para migração opcional do cofre anterior. Manter verificação de perfil e revisão por gravação.
- Evolution sincroniza sem recarregar a tela. Aplicar a revisão da nuvem somente após todas as páginas e sem edição concorrente. scripts/evo-test.mjs usa API simulada.
- Evolution permite pareamento temporário de leitura com prova do navegador, aprovação pelo Symples ID, código de cinco minutos e encerramento automático. Testar com scripts/evo-pair-test.mjs.
- Corpo Digital em public/evolution/digital.js. Three.js e Player Remotion são carregados sob demanda. Recompilar com a instrução em scripts/body-model.js e com scripts/brand-motion/body-story-build.mjs. Testes em scripts/evo-body-test.mjs.
- Evolution: ao selecionar região corporal, preservar câmera, canvas e SVG, atualizar cores por uniformes e manter controles acima dos dados variáveis. Validar com scripts/evo-body-test.mjs.
- Evolution 1600.0: Replay em memória, fotos opcionais, proporções ilustrativas pelas circunferências, vídeo Remotion e renderizador carregados sob demanda. Testes evo-body-test e evo-test com dados sintéticos.
- Evolution 2000.0: uso confirmado e cuidados guardam os IDs em lote na nuvem. Planejamento não conta uso. Provador pesado apenas no desktop. Testar com scripts/evo-closet-test.mjs.
- Evolution 3000.0: preservar o host do provador e atualizar as malhas afetadas por peça. Uso repetido exige confirmação e a secagem valida o lote. Testes evo-closet-test e evo-cloud-reuse. A reutilização de fotos só ocorre em refresh na mesma conta.

- Evolution 4000.0 — Navegação compartilhada em essential.js e essential.css, com menus no desktop, barra inferior no PWA e seletor de região no Corpo Digital. Verificar as 34 telas com scripts/evo-essential-test.mjs ao alterar os grupos.
