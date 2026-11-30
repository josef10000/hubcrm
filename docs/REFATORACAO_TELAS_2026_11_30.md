# Consolidação das telas do Hub Central

Refatoração das responsabilidades aprovadas, preservando os fluxos da operação individual.

| Arquivo principal | Antes | Depois |
|---|---:|---:|
| MessageInput | 1206 | 674 |
| MessageBubble | 1093 | 529 |
| MyWorkspaceView | 1220 | 754 |
| ProductionTemplatesView | 1261 | 975 |
| FunnelArchitectEditorView | 1291 | 983 |
| ProfileView (legado) | 2182 | 2072 |
| PeopleView (legado) | 1455 | 1340 |

Linhas medem a redução da composição, não a qualidade por si só. A separação foi feita por responsabilidade: persistência, gestos, gravação, anexos, tipos de mensagem, geração de prompts e leitura/catalogação. O código extraído continua em componentes e hooks tipados; não foi descartado.

Os arquivos legados ainda são grandes: esta etapa revisou e isolou a lógica compartilhada de expediente, preservando o redirecionamento do modo solo. A migração completa dessas telas legadas não é requisito para os fluxos ativos e não deve reintroduzir RH/folha na interface individual.

A suíte autenticada verifica os redirecionamentos legados, cadastro de livro físico, detalhes e leitor, cadastro de template, salvamento e histórico de funil, lançamento/aprovação, geometria do Studio e abertura normal do chat. Também verifica mensagem de texto, menu de respostas rápidas, início/cancelamento de gravação com dispositivo falso e tarefas rápidas. Os testes não enviam áudio a um serviço externo nem usam microfone físico.
