# Mapa de funcionalidades das áreas do Hub

Este registro acompanha a solicitação para evoluir o Office, os agentes e os módulos conectados. Ele diferencia recursos prontos, visualizações baseadas em registros atuais e automações que precisam de serviços ou retenção histórica.

| Área | Recursos já disponíveis | Continuação de produto |
|---|---|---|
| Hub Office | Phaser 3, andares temáticos, lazer, academia e refeitório, movimento simulado, tarefas recebidas, acompanhamento de agente, câmera por atividade, rotação de andares, iluminação por horário e marcos de operação. | Adicionar interação social encenada entre agentes com pausas naturais e câmera que prioriza agentes trabalhando e atividade dos últimos cinco minutos (implementada nesta rodada). As animações dos móveis e entrada por portas/elevadores são áreas próprias do motor e precisam ser validadas visualmente. |
| DaVinci e agentes | Memória persistente por agente, Segundo Cérebro revisável, equipe, habilidades versionadas, missões, avaliação, limites e aprovações. | Reunir memória, decisões e resultados em uma retrospectiva por agente. Aprendizado sugerido continua sob revisão humana. |
| Visão Executiva | Globo interativo, painéis recolhíveis, modo ambiente e replay de vendas com indicadores por dia. | Ampliar retrospectiva para indicadores e cadastros de outros módulos conforme houver registros históricos suficientes. |
| Ideias Studio | Grafo com ideias, produtos, funis e memórias aprovadas, busca e relações entre nós. | Linha do tempo da ideia com referências aos eventos de criação e mudanças em cada módulo. |
| Hub Commerce | Produtos físicos, estoque, pedidos, compras, fornecedores, preços, lojas e conectores preparados. | Projeção de reposição a partir de vendas registradas por SKU. Publicação e sincronização dependem das APIs dos canais. |
| Financeiro Pessoal | Contas, cartões, orçamento, metas, investimentos, projeções e modo privacidade. | Simular patrimônio em horizontes mais longos usando hipóteses editáveis, com aviso de estimativa e sem misturar dados do negócio. |
| Arquiteto de Funis | Blocos configuráveis, produtos vinculados, diagnósticos, simulação, métricas e reprodução de jornadas observadas. | Mostrar gargalos por etapa e sugerir alterações somente quando houver eventos suficientes para comparação. |
| Chat | Conversas por agente, voz, tarefas, threads e respostas. | Atalho para abrir uma conversa como uma ramificação independente preservando a conversa original. Persistência entre canais depende da identidade e do armazenamento do gateway. |
| Conexões | Configuração para gateway, Hermes, OpenCode, canais sociais, saúde, custos, permissões e estado do serviço. | Mapa de dependências com estado observado por serviço, usando o heartbeat da VPS. |
| Máquina do Tempo | Linha do tempo de eventos comerciais e consulta histórica de vendas, sessões e estornos por intervalos disponíveis. | Snapshot histórico uniforme de todos os módulos. Sem snapshots guardados desde a alteração, uma tela não consegue recuperar fielmente o estado anterior de catálogos, configurações e patrimônio. |

## Critérios para ampliar histórico

- Registrar evento de mudança com organização, módulo, entidade, horário, versão e origem.
- Guardar snapshots com retenção definida e escopo por organização.
- Não copiar credenciais nem dados financeiros pessoais para a cronologia de agentes.
- Mostrar separadamente valores atuais, eventos registrados e estados reconstruídos.
- Homologar restauração e exclusão antes de ativar snapshots na VPS.

## Status

Os recursos da coluna central já podem ser acessados nos respectivos módulos. A última coluna descreve trabalho ainda necessário para alcançar as sugestões em sua totalidade. A sincronização contínua, APIs de redes sociais, snapshots gerais, recomendações baseadas em IA e comunicação fora do Hub dependem de configuração da VPS ou dos respectivos serviços.
