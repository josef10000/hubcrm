# Symples Music · Design System 1.0

Amostras dentro do app em Perfil → Sua sala → Guia visual. A Biblioteca concentra o gerenciamento em Organizar. A reprodução continua quando um painel abre.

## Componentes

Use btn, row, cover, song, field e modal. Escape texto de catálogo com esc. Dê um nome acessível a todo controle de ícone. Mantenha apenas uma ação principal por contexto. Para uma ação destrutiva, ofereça confirmação ou desfazer. Use toast para retorno breve e mantenha erros de formulário junto à edição.

| Contexto | Variante | Comportamento |
|---|---|---|
| Confirmação ou entrada curta | modal padrão | Até 480 px, folha inferior no celular |
| Opções de uma faixa | actions75 | Identidade da faixa e ações em lista. Créditos e gestão recolhidos |
| Menu de seção | hub75 | Uma ação por linha |
| Fila | queue75 | Lateral no desktop e tela inteira no celular |
| Edição | editor75 | Até 680 px e tela inteira no celular, salvar fixo |
| Coleção | wallPanel75 | Grupos de 30 discos |
| Player | stage | Tela inteira com controles próprios |

## Medidas

Use a escala de 4, 8, 12, 16, 20, 24, 32 e 48 px. Títulos de seção de 20 a 24 px, faixa de 16 px e artista de 14 px. Preserve os controles de 44 px ou maiores. Consulte os tokens de superfície, destaque, texto secundário e divisória em music.css.

## Validação

Execute node test-ui75.mjs com Playwright e Chromium. Verifique também test-mobile-spacing.mjs, test-vinyl60.mjs e test-pwa60.mjs. Os testes de sessão exigem um Worker local na porta 8802 com banco descartável. Restaure os dados de teste entre cenários que modificam títulos ou capas. Nunca aponte esses testes à produção.

Verifique foco, Escape, retorno, teclado virtual, rolagem, recortes de tela e redução de movimento. No modo privado, evite gravar histórico de reprodução ou cápsulas. A fila e as cápsulas são locais por perfil. A estante por cor usa as capas que o navegador consegue ler.

## Versão 95 · páginas e criação

Perfil abre em main. Use profile95 para a página, edit95 para preferências de identidade e custom95 para a visibilidade de seções. A identidade local usa a chave do perfil, sem alterar o cadastro do Play. A restauração de aparência também remove a foto, o nome de exibição e a música escolhida neste aparelho. A exportação inclui dados pessoais e deve ser guardada em local privado.

Criar abre create95. Duas ações em destaque precedem Sessão DJ, Mix em dupla e Importar M3U. Use uma coluna abaixo de 360 px. Os formulários de playlists e regras ficam em build95. A composição da capa é exportada em PNG de 1024 px e a miniatura da playlist em JPEG de 320 px. O rascunho local guarda a seleção, o nome e campos de texto. Fotos e todos os parâmetros dos filtros não são recuperados pelo rascunho.

No desktop a partir de 1100 px, reserve de 188 a 300 px para a barra ou 80 px recolhida. O cabeçalho não pode aplicar backdrop-filter nessa largura porque altera o bloco de posicionamento da navegação fixa. O player continua no rodapé.

Na Sua sala, a sessão por duração seleciona faixas de duração conhecida sem ultrapassar o limite informado. Os downloads são sequenciais. Ao interromper o processo as faixas já gravadas continuam disponíveis. As restrições de idade e de tamanho por arquivo continuam em vigor.

Execute test-ui95.mjs para verificar Perfil, Criar, recuperação de rascunho, edição, regras, sessão, entrada do download e memória da busca. O teste não simula a autenticação completa no Drive.

## Versão 120 · Design System 3

A composição de desktop parte da largura disponível após a navegação lateral. Abaixo de 1.000 px o perfil usa a composição compacta. A partir de 1.000 px a área principal ocupa 94% da largura restante, até 2.100 px. Os dados complementares ficam à direita. Sem histórico, o Perfil indica a quantidade de faixas por artista da biblioteca. O gráfico de atividade só utiliza o histórico real.

As capas do editor usam proporção 1:1 independentemente do visualizador de áudio. Estantes mostram seis itens e passam a oito em monitores largos. Em aparelhos menores, a estante de Busca usa rolagem horizontal local. Nunca aplicar largura global ao canvas do editor.

O painel de armazenamento separa tamanho catalogado, estimativa da cota do navegador, arquivos offline e cache de reprodução em memória. O espaço do Drive não pode ser inferido da cota do navegador.

Em Sua sala → Tela e sessão, Music Display compartilha a reprodução da aba que o abriu. A janela encerra ao sair ou trocar de perfil. Document Picture-in-Picture aparece apenas em navegadores compatíveis. O modo carro prioriza os controles de reprodução. O temporizador por faixa usa o evento de fim natural e a transição automática. O suporte a reprodução em segundo plano depende do dispositivo.

Execute node test-layout120.mjs para testar 16 destinos em oito larguras. O teste cobre também proporção da capa, busca, personalização e abertura do Display. SNAP=1 registra as capturas em /tmp. Os dados são sintéticos. Para conferir conteúdo conectado é necessário usar uma sessão autorizada.
