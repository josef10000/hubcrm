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
