# Hub Office com Phaser

O Office carrega Phaser 3.90 sob demanda ao abrir um andar. Cada vista usa uma cena de 1000 × 640 unidades, ajustada ao contêiner. O mosaico usa a mesma implementação. React conserva os formulários, o chat, a sincronização e os controles de tela cheia.

O motor desenha as salas e os móveis salvos. As configurações existentes continuam sendo lidas. As estações mantêm desktop, notebook e dois monitores. Arrastar um móvel salva suas coordenadas percentuais e reconstrói os obstáculos. A lista “Excluir móvel” fica disponível durante a edição.

A navegação calcula caminhos em grade, reserva destinos e espera quando outro personagem ocupa a passagem. A presença decorativa usa as rotinas existentes. Os dados de tarefas e status vêm do runtime. Reuniões manuais foram retiradas da interface.

O pacote do Phaser tem um orçamento separado de 1,6 MB de JavaScript e 400 KB gzip. O build verifica também que esse pacote não faz parte da inicialização. Os limites anteriores continuam valendo para os demais pacotes.

## Retorno à versão anterior

A versão anterior está preservada na tag `office-before-phaser-2026-12-05` e na branch `backup/office-before-phaser-2026-12-05`, ambas no commit `42710ac`.

Para restaurar a aplicação inteira em um ambiente de revisão, crie uma branch a partir dessa tag. Para restaurar somente o Office em uma versão posterior, reverta o commit de migração, verifique eventuais alterações posteriores nos mesmos arquivos e execute as verificações do projeto antes de publicar.
