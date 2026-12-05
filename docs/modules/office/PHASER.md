# Hub Office com Phaser

O Office carrega Phaser 3.90 sob demanda ao abrir um andar. Cada vista usa uma cena de 1000 × 640 unidades, ajustada ao contêiner. O mosaico usa a mesma implementação. React conserva os formulários, o chat, a sincronização e os controles de tela cheia.

O motor desenha as salas e os móveis salvos. As configurações existentes continuam sendo lidas. As estações mantêm desktop, notebook e dois monitores. Arrastar um móvel salva suas coordenadas percentuais e reconstrói os obstáculos. A lista “Excluir móvel” fica disponível durante a edição.

A navegação calcula caminhos em grade, reserva destinos e espera quando outro personagem ocupa a passagem. A presença decorativa usa as rotinas existentes. Os dados de tarefas e status vêm do runtime. Reuniões manuais foram retiradas da interface.

O pacote do Phaser tem um orçamento separado de 1,6 MB de JavaScript e 400 KB gzip. O build verifica também que esse pacote não faz parte da inicialização. Os limites anteriores continuam valendo para os demais pacotes.

## Retorno à versão anterior

A versão anterior está preservada na tag `office-before-phaser-2026-12-05` e na branch `backup/office-before-phaser-2026-12-05`, ambas no commit `42710ac`.

Para restaurar a aplicação inteira em um ambiente de revisão, crie uma branch a partir dessa tag. Para restaurar somente o Office em uma versão posterior, reverta o commit de migração, verifique eventuais alterações posteriores nos mesmos arquivos e execute as verificações do projeto antes de publicar.

## Rotinas e interação

A câmera aceita arrasto, zoom pela roda e retorno pela opção “Visão geral”. “Câmera de atividade” percorre os personagens a cada 14 segundos. A exploração manual suspende a troca automática até reativar o acompanhamento. A preferência de movimento reduzido torna imediatas as transições da câmera.

O editor permite seleção por Shift ou pelas caixas da lista, deslocamento em grupo, alinhamento, duplicação, exclusão e rotação em passos de 90 graus. A margem exibida durante o arrasto representa a circulação em volta do móvel. Essas alterações usam o histórico existente de desfazer e refazer.

As atividades iniciam suas etapas após a chegada ao destino. Personagens calmos e ativos usam ritmos diferentes. A rotina de café alterna preparo e consumo, e a sinuca alterna jogada e espera. Mudanças reais em tarefa ou status produzem avisos temporários. O runtime pode fornecer taskPath e artifactPath com caminhos internos para abrir tarefas e entregas pelo menu do agente.

## Etiquetas e luz noturna

As etiquetas mostram o nome e estados curtos. Em tarefa, Revisão e Bloqueado permanecem visíveis enquanto o estado estiver ativo. Descanso e Offline aparecem ao interagir. A tarefa completa fica no cartão do agente, que acompanha as atualizações recebidas e pode ser fechado com Escape.

O controle “Luz noturna” varia de 25 a 100% e fica salvo neste navegador. Corredores têm luminárias distribuídas. Salas ocupadas recebem mais luz, enquanto as demais conservam iluminação suave. Monitores das estações em trabalho projetam um brilho discreto. A camada ambiente mantém o piso e os personagens visíveis em toda a faixa do controle.
