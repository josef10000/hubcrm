# Plano de evolução da operação diária

Este documento reúne propostas para melhorar o uso diário do Hub Central na operação individual de produtos digitais próprios e afiliados. **É um plano de produto; não afirma que as funções descritas já existem nem implementa mudanças.** As propostas devem ser refinadas com o proprietário antes de cada implementação e seguir o [Plano de Infraestrutura e Migração](./PLANO_MIGRACAO_VPS_CLOUDFLARE_N8N.md) e o [Guia de Modularidade e Qualidade](./GUIA_DE_MODULARIDADE_E_QUALIDADE.md).

## Direção

O Hub deve ajudar a responder, sem exigir navegação por muitas telas:

1. O que preciso fazer hoje?
2. Que ideias e conteúdos estão esperando para serem desenvolvidos?
3. Quais produtos e canais merecem atenção?
4. O que foi publicado e quais resultados conseguimos medir?

A experiência precisa ser útil agora, com organização manual e dados disponíveis. Integrações e assistência por IA podem ser acrescentadas depois, sem fazer a rotina depender delas.

## Proposta central: Caixa de ideias

### Papel

Uma área leve para capturar rapidamente qualquer ideia antes de decidir se ela vira conteúdo, campanha, produto, tarefa ou quadro no Canvas. Deve complementar o Hub Canvas, que já é voltado a quadros estratégicos e mapas mentais; não deve transformar toda anotação em um quadro nem substituir o Canvas.

### Captura rápida

- Criar uma ideia com texto livre e título opcional, sem preencher campos obrigatórios além do conteúdo.
- Anexar uma ou mais imagens e guardar links de referência; permitir incluir contexto curto.
- Registrar automaticamente data de criação e última alteração.
- Deixar nicho, produto e canal como classificações opcionais, para não atrapalhar o registro imediato.
- Ter entrada rápida que funcione bem no celular, além da área completa de organização.

### Organização posterior

- Estados sugeridos: **Caixa de entrada**, **Organizada**, **Em desenvolvimento**, **Transformada em ação** e **Arquivada**.
- Busca por texto, tags e filtros por nicho, produto, canal, formato e estado.
- Ordenação por data de captura e data de atualização; favoritos para ideias prioritárias.
- A ideia mantém seu histórico e origem quando for convertida em conteúdo ou tarefa.

### Conexão com o restante do Hub

- Abrir a ideia em um quadro novo ou existente do Canvas para exploração visual.
- Criar um rascunho na esteira de conteúdo, vinculado à ideia original.
- Vincular a produto, nicho, canal, campanha, referência do Swipe File ou tarefa existente.
- Exibir de forma clara ideias que ainda não têm próximo passo, sem transformar isso em cobrança ou gamificação.

### Preparação para IA futura

As ideias devem continuar sendo úteis sem IA. Quando houver um agente autorizado, ele poderá, mediante solicitação:

- agrupar ideias relacionadas e sugerir temas;
- resumir notas longas ou extrair títulos, ganchos e formatos possíveis;
- propor desdobramentos para Shorts, Reels, TikTok, Pinterest e blog;
- transformar uma ideia escolhida em rascunho de conteúdo ou tarefa.

A IA deve preservar a ideia original, mostrar o que gerou e pedir revisão antes de publicar, alterar dados de produto ou criar efeitos externos. A Caixa de ideias não deve enviar conteúdo automaticamente para canais.

### Fluxo ilustrativo

```mermaid
flowchart LR
  Capture[Capturar texto, imagem ou link] --> Inbox[Caixa de entrada]
  Inbox --> Organize[Adicionar tags e contexto quando houver tempo]
  Organize --> Decide{Próximo passo}
  Decide --> Canvas[Desenvolver no Canvas]
  Decide --> Content[Criar rascunho de conteúdo]
  Decide --> Task[Criar tarefa ou experimento]
  Decide --> Archive[Arquivar para consulta]
  Content --> Result[Publicar e relacionar resultados depois]
```

## Outras melhorias propostas para a rotina

### 1. Painel “Hoje”

Mostrar próximos conteúdos e tarefas, pendências relevantes, agenda e resumo do financeiro real do período. Métricas de marketing devem indicar origem e horário de atualização; não apresentar métricas simuladas como reais.

### 2. Esteira editorial

Organizar conteúdo em **Ideia → Roteiro → Produção → Revisão → Agendado → Publicado → Reaproveitado**. Cada peça pode pertencer a produto, nicho e canal, com calendário e relação entre conteúdo principal e suas adaptações.

### 3. Portfólio de produtos

Reunir produtos próprios e afiliados por nicho, com links, plataforma, preço ou comissão e etapa de operação (pesquisa, validação, ativo ou pausado). Facilitar a comparação de prioridades sem confundir produto com oferta específica.

### 4. Registro e visão de métricas

Permitir acompanhar visualizações, visitas, cliques e vendas por canal, produto e conteúdo. Começar com integrações existentes, importação ou registro manual quando necessário; cada métrica deve indicar se veio de integração, arquivo ou entrada manual e quando foi atualizada.

### 5. Construtor de links rastreáveis

Gerar links com convenção consistente para produto, canal, campanha e peça de conteúdo. Usar a captura de UTMs existente no checkout próprio e deixar claro que vendas de plataformas externas dependem de dados fornecidos por elas.

### 6. Revisão semanal

Uma revisão curta do que foi produzido, publicado e medido, com decisões como **repetir**, **adaptar**, **testar** ou **pausar**. Registrar a decisão e o motivo junto ao produto ou conteúdo, sem exigir análise automática.

### 7. Melhorias transversais de usabilidade

- Busca global por ideia, conteúdo, produto, campanha e tarefa.
- Ação rápida para registrar ideia ou métrica sem percorrer módulos.
- Filtros salvos para rotinas recorrentes, como “conteúdos desta semana” e “produtos ativos”.
- Telas adaptadas para consulta e captura no celular.

## Ordem sugerida para discussão

1. **Caixa de ideias:** define a entrada do processo criativo e pode começar útil sem qualquer API externa.
2. **Esteira editorial:** transforma ideias escolhidas em trabalho acompanhável.
3. **Links rastreáveis e registro de métricas:** conecta publicação e resultado com transparência sobre a origem dos dados.
4. **Painel Hoje e revisão semanal:** reúne a rotina e ajuda a escolher o próximo foco.
5. **Portfólio de produtos:** evoluir junto da esteira e das métricas, para dar contexto por nicho e produto.

Essa ordem é uma hipótese para conversa, não compromisso de implementação. O escopo da primeira versão da Caixa de ideias deve ser decidido separadamente, em especial os tipos de anexo, a forma de captura móvel e quais vínculos serão necessários desde o início.
