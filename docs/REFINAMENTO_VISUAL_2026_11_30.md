# Refinamento visual — 30/11/2026

## Direção

Aplicação das recomendações do Impeccable à identidade aprovada do Hub Central.
As fontes de verdade são [DESIGN.md](../DESIGN.md) e [PRODUCT.md](../PRODUCT.md).
O trabalho preserva o acento configurável, os materiais 3D, o Studio turquesa e o
Office pixel art; não altera persistência financeira, física do grafo ou runtime
dos agentes.

## Alterações

- Tokens de interação compartilhados, foco visível, alvos de toque e respeito a
  movimento reduzido. Os tokens TS passam a acompanhar as cores do tema ativo.
- Removida a regra global que forçava texto branco em qualquer elemento cuja
  classe continha `bg-primary-500`, inclusive estados hover e fundos translúcidos.
- Tema escuro controlado pela seleção do Hub; Branco Elite usa modo claro. Os
  controles nativos seguem cores semânticas em vez de branco fixo.
- Botão compartilhado mantém o bloqueio durante carregamento, mesmo quando o
  consumidor informa `disabled={false}`, e anuncia `aria-busy`.
- Dock fica oculta e inerte enquanto há diálogo modal ou editor protegido; a
  proteção do campo de mensagem continua independente.
- Financeiro expõe Investimentos diretamente na navegação, preservando a entrada
  anterior por Relatórios → Patrimônio. Não conecta corretoras nem Pluggy.
- Studio melhora contraste, toolbar, foco e formulário; grafo mantém toda a área
  central, expansão explícita e inspetor com rolagem independente. Mural e lista
  também rolam internamente.
- Chat adapta lista/conversa ao celular, permite voltar à lista e separa favorito
  do botão de abrir conversa. Painel de tarefas móvel protege foco e oculta dock.
- Office melhora controles e editores sem modificar sprites ou cenário. Seleção
  e edição de estação usam botões irmãos. Editores contêm foco, aceitam Esc e
  devolvem foco ao fechar; controles fullscreen mantêm ocultação automática.

## Verificação e continuidade

O baseline autenticado passou antes das alterações. O conjunto de regressão
verifica dados, chat, carteira, investimento, remoção de lançamentos, proporção
do grafo, ausência de rolagem da página, expansão explícita, celular, tema claro
e teclado. Capturas são geradas em `test-results/`; resultados e execução contínua
ficam nos workflows do repositório. Capturas isoladas não certificam WCAG nem
substituem revisão de cada módulo futuro.

Validação local desta entrega: 186 testes unitários, 3 jornadas autenticadas e
4 testes públicos passaram, além de typecheck, lint, limite de funções e build.
O grafo foi conferido em 1440×900, 1280×720 e 390×844; chat em claro/escuro e
celular, com regressão de contraste para a mensagem enviada no tema claro.

Impeccable é ferramenta local de desenvolvimento. A instalação não ativa hooks
nem live mode. `npm run design:audit` executa somente o detector. Avisos genéricos
sobre Inter, bordas de móveis e grade do mapa são revisados no contexto da arte
aprovada; não justificam remover a identidade do produto.
