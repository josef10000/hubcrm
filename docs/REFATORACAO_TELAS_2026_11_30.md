# Consolidação das telas do Hub Central

Refatoração das responsabilidades aprovadas, preservando os fluxos da operação individual.

| Arquivo principal | Antes | Depois |
|---|---:|---:|
| MessageInput | 1206 | 674 |
| MessageBubble | 1093 | 529 |
| MyWorkspaceView | 1220 | 754 |
| ProductionTemplatesView | 1261 | 975 |
| FunnelArchitectEditorView | 1291 | 983 |

Linhas medem a redução da composição, não a qualidade por si só. A separação foi feita por responsabilidade: persistência, gestos, gravação, anexos, tipos de mensagem, geração de prompts e leitura/catalogação. O código extraído continua em componentes e hooks tipados; não foi descartado.

As telas legadas de funcionários e seus hooks de expediente foram removidos. Rotas antigas não carregam mais código de RH; o perfil antigo redireciona para as configurações da conta.

A suíte autenticada verifica os redirecionamentos legados, cadastro de livro físico, detalhes e leitor, cadastro de template, salvamento e histórico de funil, lançamento/aprovação, geometria do Studio e abertura normal do chat. Também verifica mensagem de texto, menu de respostas rápidas, início/cancelamento de gravação com dispositivo falso e tarefas rápidas. Os testes não enviam áudio a um serviço externo nem usam microfone físico.
