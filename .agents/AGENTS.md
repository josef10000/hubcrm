# Regras de Desenvolvimento do Agente (HubCRM)

Este arquivo estabelece as regras de desenvolvimento e persistência de memória local que o agente Antigravity deve seguir automaticamente em toda nova conversa no CRM.

---

## 1. Gestão de Memória Persistente (Economia de Tokens)
- **Consulta Obrigatória**: No início de toda tarefa ou nova sessão de desenvolvimento, você deve abrir e consultar o arquivo `.agents/MEMORIES.md` para resgatar o histórico de decisões técnicas, chaves de ambiente e regras de negócio.
- **Atualização na Conclusão**: Sempre que implementar uma nova funcionalidade, corrigir bugs arquiteturais ou alterar fluxos importantes do CRM, você deve atualizar o arquivo `.agents/MEMORIES.md` documentando a decisão técnica e o impacto no sistema antes de encerrar o turno.

---

## 2. Boas Práticas e Economia de Contexto
- **Evitar Leitura Redundante**: Nunca leia arquivos de código grandes por completo apenas para obter referências. Use buscas cirúrgicas por símbolos e leia trechos parciais de interesse para economizar tokens de entrada.
- **Divisão de Trabalho**: Prefira usar subagentes especialistas com prompts atômicos e contextos enxutos para tarefas paralelas, mantendo a conversa principal limpa e eficiente.

---

## 3. Regras globais de interface
- **Dropdowns**: use `HubSelect` para escolhas e `HubAutocomplete` para texto livre com sugestões. Eles aplicam superfície semitransparente derivada dos tokens do tema, acesso por teclado e fechamento ao clicar fora/Escape. Não use `<select>`, `<datalist>` ou `input[list]` diretamente em telas; `HubSelect` é a única exceção interna que preserva semântica de formulário.
- **Janelas e menus flutuantes**: todo diálogo/modal fecha ao clicar no backdrop, sem fechar quando o clique ocorre no conteúdo. Popovers e menus usam `useOutsideDismiss`, registrando a camada mais interna e marcando painéis portados com `data-hub-popup` para não fechar janelas ancestrais por engano. Superfícies de tela cheia sem backdrop mantêm controle explícito de saída.
- **Design das telas**: aplique a regra de vidro translúcido do `DESIGN.md` em toda a interface, inclusive painéis, Financeiro Pessoal, Visão Executiva, navegação, menus e diálogos. Derive os fundos dos tokens compartilhados; não imponha fundos sólidos/opacos por tela ou tema. A mudança de tema preserva a translucidez. Exceções se limitam a canvas/gráficos, mídia e prévias visuais, botões e estados semânticos. Use borda suave, blur moderado, cantos arredondados, sombra curta e ícones em placas translúcidas. Métricas usam números tabulares e detalhes relacionados em linhas sem cartões encaixados. Verde/vermelho/âmbar indicam semântica. Consulte `docs/ui-interaction-rules.md`.
- **Indicadores e métricas**: telas novas usam `.hub-metric-grid` e `.hub-metric-tile` com `data-hub-metric-icon`, `data-hub-metric-label`, `data-hub-metric-value`, `data-hub-metric-note` e `data-hub-metric-tone`. Use `hub-panel` para superfícies compartilhadas. Consulte `docs/ui-interaction-rules.md`.
- **Verificação**: `npm run check:ui-controls` impede a volta de controles nativos de escolha. Revise também clique externo, Escape, clique dentro e interações aninhadas.

## 4. Deploy e Push Automático para o GitHub
- **Push Automático sem Perguntar**: Sempre que finalizar qualquer implementação, ajuste visual ou correção de código, valide o build e execute `git add`, `git commit` e `git push origin main` automaticamente, **sem precisar pedir permissão antes**.
