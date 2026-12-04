# Desempenho e métricas reais

## Estado atual

- Entrada estática inicial: **450.143 bytes gzip** no build local de 04/12/2026.
- Medição anterior: **489.474 bytes gzip**. Redução observada: **39.331 bytes (8,0%)**.
- Limite de regressão do build: **465.000 bytes gzip** para a entrada inicial.
- Canvas acrescenta **4.098 bytes gzip** à entrada inicial; o restante carrega sob demanda.
- Sentry foi removido por não estar em uso; erros globais continuam cobertos pelo logger local. Isso elimina o download do SDK e da gravação de sessão.
- Vercel Speed Insights está montado no app para coletar LCP, INP e CLS.

O orçamento de bundle mede o grafo estático da entrada HTML e suas dependências, não o tamanho de todas as telas juntas. Os chunks de Office, Chat, Studio, globo, gráficos, Canvas e financeiro seguem separados e são baixados quando a tela ou recurso correspondente é aberto.

## Como avaliar os dados de produção

Depois de publicar esta versão e receber visitas reais, consultar **Vercel → projeto → Speed Insights**. Usar o percentil 75 por rota e dispositivo, com dados suficientes para evitar conclusões por uma única visita. Os limites recomendados de “bom” para Core Web Vitals são:

| Métrica | Alvo no percentil 75 | O que orienta |
|---|---:|---|
| LCP | até 2,5 s | Priorizar carregamento do conteúdo principal, imagens e fontes visíveis. |
| INP | até 200 ms | Encontrar interações lentas, renderizações excessivas e tarefas longas. |
| CLS | até 0,1 | Evitar mudanças inesperadas de layout ao carregar conteúdo. |

Os relatórios ainda não têm amostra desta alteração enquanto não houver deploy e tráfego. O build local valida tamanho e integração, mas não permite afirmar LCP ou INP real.

## Processo para manter o ganho

1. Executar `npm run build`; a verificação reprova se a entrada inicial exceder 465.000 bytes gzip.
2. Abrir as rotas iniciais no Lighthouse como diagnóstico, sem tratar laboratório como substituto dos Web Vitals de produção.
3. Depois do deploy, observar Speed Insights e separar mobile/desktop e rota.
4. Corrigir primeiro a rota e o elemento que mais contribuem para LCP, INP ou CLS ruins; repetir build e validar o uso real.
5. Evitar imports estáticos de módulos de rota em providers globais. Ao adicionar uma dependência pesada, carregá-la junto à tela que a usa e revisar o orçamento.
