# DaVinci no Hub Central

## Primeiro uso sem VPS

1. Abra **Integrações e agentes → Equipe e habilidades**. Configure o perfil de coordenação, escolha responsáveis e revise as instruções antes de aplicá-las a um agente. A hierarquia sozinha não concede acesso.
2. Em **Wiki e Memória → Segundo Cérebro**, registre uma decisão com fonte, validade e agente autorizado. Aprove e abra **Mapa no Studio** para relacioná-la com um produto ou ideia.
3. Em **Missões e rotinas**, escolha **Lançamento de produto**. Ajuste etapas e dependências. É possível trabalhar manualmente e revisar entregas sem gastar créditos. Enviar uma etapa cria um pedido na operação real.
4. Em **Modelos e custos**, informe o gasto mensal fixo em dólares. Antes de liberar execução, configure os limites em **Consumo e políticas** e verifique **Saúde e custos**.

Os planos de missão, perfis de equipe em edição, habilidades, avaliações, custos fixos e biblioteca de memórias ficam neste navegador, separados por conta e organização. Limpar os dados do site pode apagá-los. Guarde as exportações em local protegido. O backup de memórias inclui lixeira e conteúdo privado em texto aberto. As instruções aplicadas e os pedidos enviados ficam no servidor. A privacidade visual não criptografa o armazenamento local.

## As 20 frentes

| Frente | O que é possível agora | O que falta para operar continuamente |
| --- | --- | --- |
| 1. AI Memory | Exportar uma seleção aprovada por agente. Adaptador para escrita MCP e leitura HTTP autenticada testado localmente. | Instalar e proteger o serviço, importar cada seleção e testar com Hermes. Reimportar após revisões ou revogações. |
| 2. Segundo Cérebro | Buscar, categorizar, versionar, aprovar, rejeitar e restaurar memórias. Marcar fontes e possíveis conflitos. | Sincronização entre dispositivos e revisão semântica. |
| 3. Ideias Studio | Ver camadas, memórias vigentes e isoladas. Vincular itens e iniciar um rascunho de ideia. | Avaliar recomendações semânticas com dados autorizados. |
| 4. DaVinci | Editar identidade, instruções de coordenação e critérios de entrega. Conferir a alteração antes de aplicar. | Validar planejamento, delegação e síntese com modelo real. |
| 5. Hierarquia | Organizar responsáveis e impedir ciclos. Acompanhar pedidos relacionados. | Sincronizar o organograma. A delegação exige a permissão específica do agente. |
| 6. Missões | Oito modelos guiados e uma opção personalizada, prazos, prioridades, dependências, revisão e envio por etapa. | Automatizar a passagem de etapas no servidor com as mesmas aprovações. |
| 7. Habilidades | Editar, revisar, versionar, importar e restaurar habilidades. Conferir ferramentas faltantes. | Validar resultados de cada habilidade no ambiente de execução. |
| 8. Autonomia | Simular turnos, permissões, reserva e aprovação. O nível de planejamento até 5 não altera o piloto de execução de 0 a 4. | Homologar cada nível gradualmente. O piloto continua limitando as ações. |
| 9. Modelos | Selecionar candidato por tarefa, habilitação, orçamento e disponibilidade. OpenCode Go para código e um endereço auxiliar compatível com OpenAI. | Testar inferência com o provedor escolhido. Os atalhos de endereço não comprovam compatibilidade. Não há troca automática paga. |
| 10. Gastos | Consultar total mensal e reservas. Agrupar os últimos 50 pedidos por agente, provedor, modelo, canal, tipo ou pedido principal. Ver tokens quando informados. | Conciliar com faturas e ampliar atribuição por produto e retorno financeiro. |
| 11. Ferramentas MCP | Consultas limitadas a produto, ICP, funil, Hub Commerce e Office, com autorização individual e campos definidos. Financeiro Pessoal excluído. | Testar com uma organização de homologação antes de ampliar operações de escrita. |
| 12. Chat e canais | Atalhos de missão, leitura de respostas no navegador, receptor privado do Telegram e fluxo Evolution para WhatsApp. | Parear canais com contas de teste, configurar transcrição e validar entrega e revisão. Sem escuta contínua. |
| 13. Rotinas | Preparar recorrências e gerar rascunhos locais com a tela aberta. | Implantar agendador persistente, bloqueio de concorrência e política de recuperação de atrasos. |
| 14. Aprendizado | Registrar avaliação, evidência e comparação de resultados. Revisar a memória antes de compartilhar. | Avaliar sugestões com IA. Nenhum treinamento ou mudança automática de instruções. |
| 15. Dados | Ambiente separado com PostgreSQL, fila, cache, validação de exportações e ensaio de restauração. | Homologar migração por módulo, validar vetores opcionais e o destino dos eventos brutos do D1. Firebase e D1 permanecem ativos. |
| 16. Segurança | Restringir destinos, remover credencial antes de trocar URL, limitar segredos do gateway, exigir autorização e separar memória por escopo. | Configurar rede privada, TLS, rotação de chaves, retenção e cópias externas criptografadas. |
| 17. Office | Acompanhar tarefas, abrir missão vinculada e consultar equipe, memória e custos. O modo híbrido distingue tarefas do lazer local. | Homologar chegada, conclusão e desconexão com o worker real. |
| 18. Saúde | Identificar ausência de sinal, falhas, fila, reservas e estado da consulta ao Telegram. Serviços sem dados ficam pendentes. | Ligar monitoramento de banco, memória, backups e alertas externos. |
| 19. Interface | Novas abas integradas ao Hub, atalhos entre módulos, controles do tema e proteção visual de valores. | Revisar acessibilidade e densidade com volume real e dispositivos de uso diário. |
| 20. Validação e retorno | Testes automatizados, ensaio local e tag de retorno anterior às alterações. | Homologar ponta a ponta antes de liberar tráfego e custos reais. |

## Ativação e retorno

- Comece pelo [ambiente isolado](VPS_PREPARACAO.md). Restaure uma cópia com dados de teste e confira contagens antes de migrar qualquer módulo.
- Siga o [guia do gateway](CENTRAL_INTEGRACOES_AGENTES.md). Mantenha as operações pausadas durante o pareamento. Teste um agente sem escrita, com teto baixo e revisão obrigatória. Confira reserva, resultado, custo e auditoria.
- Ative a [memória de referência](AI_MEMORY.md) somente para pedidos diretos autorizados. O terminal de programação precisa estar desativado nesse gateway. Conteúdo previamente exportado permanece na VPS até a substituição.
- Teste [Telegram e voz](TELEGRAM.md) e Evolution com contas controladas. Confirme recusa de remetente desconhecido, repetição de mensagem e bloqueio de entrega antes da revisão.
- Para interromper a operação, pause a fila, interrompa os receptores, revogue o pareamento e confira tarefas em andamento. Para voltar ao código anterior, publique o commit da tag `retorno/pre-davinci-60eb1c3` em uma nova versão. A tag não desfaz dados, mensagens, chaves, aprovações nem cobranças.
