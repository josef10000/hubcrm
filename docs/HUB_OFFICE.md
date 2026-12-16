# Hub Office

O Hub Office combina uma planta editável da operação, personagens e indicadores financeiros reais. Até a conexão com os executores existir, a movimentação, as tarefas e as reuniões são demonstrações locais. Elas nunca alteram lançamentos financeiros nem representam trabalho concluído por um agente real.

## Fontes de dados

- **Configuração do prédio:** `organizations/{orgId}/agent_office/config`. O proprietário edita operações, andares, áreas, decoração, agentes de referência, metas e temas. A configuração também tem cópia local no navegador.
- **Atividade dos agentes:** `organizations/{orgId}/agent_office/runtime`. A interface apenas lê este documento; regras do Firestore bloqueiam escrita pelo navegador. O serviço de agentes deve atualizar o documento com Firebase Admin SDK.
- **Financeiro:** transações já consumidas pelo módulo Financeiro/ADMS. Vendas pagas, receitas, despesas pagas, resultado, pendências e despesas reconhecidas como anúncios são calculadas a partir dessas transações reais.

## Modo híbrido

Quando o documento informa `mode: "live"`, o servidor controla as tarefas e os estados de cada agente. O navegador anima o tempo livre sem chamadas de IA, novas consultas ao Firebase ou gravações no feed de trabalho. A demonstração continua disponível em escritórios sem conexão configurada.

- Ao receber `working`, o personagem interrompe a pausa e retorna à estação. `review`, `blocked` e `offline` também impedem o lazer.
- Quando o gateway publica `idle` ou `break`, cada personagem volta à rotina local. Primeiro fica no andar de origem, onde pode conversar e descansar. Depois pode visitar Academia, Jogos ou Refeitório da mesma operação. Um destino explícito em andar de lazer ou um deslocamento enviado pelo servidor tem prioridade.
- A chegada de um novo sinal de disponibilidade mantém o relógio individual. Apenas as animações e a posição na cena mudam. Nome, tarefa, estado e histórico permanecem os informados pelo serviço.
- Após dois minutos sem sinal, a próxima verificação local marca o agente como desconectado. Se o feed ao vivo desaparecer ou a leitura falhar durante a sessão, o Office mantém a última equipe como desconectada até receber dados válidos.

## Contrato do runtime

Exemplo mínimo esperado pelo leitor:

```json
{
  "mode": "live",
  "updatedAt": 1795971600000,
  "agents": [
    {
      "id": "davinci",
      "name": "DaVinci",
      "role": "Orquestrador",
      "status": "working",
      "task": "Organizando o calendário editorial",
      "floorId": "floor-main",
      "areaId": "content",
      "lastSeenAt": 1795971600000
    }
  ],
  "events": [
    {
      "id": "evt-001",
      "occurredAt": 1795971590000,
      "title": "Tarefa iniciada",
      "detail": "Calendário editorial",
      "agentId": "davinci"
    }
  ]
}
```

Estados reconhecidos: `idle`, `working`, `review`, `break`, `blocked` e `offline`. Os campos de localização devem referenciar IDs já existentes no layout. Se um andar ou sala não existir, o personagem é mostrado no primeiro espaço disponível. Eventos são limitados a 40 e agentes a 80 para manter o painel leve. `updatedAt` e `lastSeenAt` aceitam milissegundos, string de data ou `Timestamp` do Firestore.

## Edição e desempenho

Móveis podem ser arrastados com alinhamento de dois pontos percentuais; mantenha Shift pressionado para mover uma seleção em grupo. A edição oferece duplicar itens e desfazer/refazer as últimas 40 alterações. As estações de trabalho agora entram na mesma camada de layout: mesa e computador movem como um conjunto, e a posição é salva no andar quando você arrasta a estação. No editor de agentes, escolha computador de mesa, notebook ou dois monitores.

Áreas podem ser baias, escritórios individuais ou salas da equipe, além de reunião, apresentação, descanso, jogos e cozinha. Um escritório individual reserva a sala para um agente; salas da equipe aceitam vários. O elevador acessível está disponível no catálogo de objetos para complementar as escadas.

Abra **Agentes → Editar → Aparência** para girar a prévia e experimentar penteados, roupas, acessórios, altura, porte e gestos. O personagem usa uma grade de 32 × 48 pixels e caminha em oito direções. As opções de estilo combinam cortes com acabamentos e peças com estampas. O chat usa a identidade salva e a roupa habitual. A opção de adaptar a roupa ao clima troca a peça superior no Office por jaqueta abaixo de 17 °C ou camiseta acima de 26 °C. A personalização permanece salva. Os antigos acessórios desenhados fora do personagem foram retirados da cena e do editor.

Ao chegar uma receita paga de hoje vinculada a uma oferta ou classificada como venda, os agentes podem comemorar brevemente. O Office usa a consulta financeira já autorizada. A primeira leitura estabelece a referência, sem comemorar pagamentos anteriores.

Agentes disponíveis fazem pequenos passeios de ambientação na simulação ativa e no feed real, sem mudar o estado `idle` ou inventar tarefa. A demonstração pausada mantém os personagens imóveis.

A sala usa uma perspectiva 2D 3/4 um pouco mais elevada, com maior área de piso, janelas que acompanham manhã/dia/fim de tarde/noite, iluminação quente e divisórias com portas de vidro para salas privadas e compartilhadas. A simulação pausa a geração de eventos quando a aba fica oculta. Reuniões simuladas têm pauta e participantes configuráveis e geram um resumo explicitamente demonstrativo.

## Integração futura

O documento de runtime é um contrato de leitura, não um executor. A futura VPS/orquestrador deverá autenticar-se no servidor, validar entradas e escrever snapshots/eventos com Admin SDK. Não colocar chave de API, token de agente ou credencial de servidor no navegador. O Hub Office ainda não conecta Telegram, OpenCode, Codex ou qualquer VPS.

## Planta e arte do escritório

A planta inicial do Phaser usa a camada de objetos de `src/domains/nexus/office/headquarters.tmj.json`. No Tiled, mantenha o mapa de 100 × 64 células de 10 px, os identificadores `key`, o tipo de sala e a propriedade `accent`. A posição de cada ponto corresponde ao centro da sala. A atualização automática reconhece as cinco salas nas posições originais. Plantas reposicionadas ficam como estão. Salas de trabalho recebem até duas estações automáticas. É possível adicionar móveis manualmente.

Em **Configurar escritório → Mover móveis**, selecione um móvel e abra **Arte local**. Escolha um PNG próprio ou licenciado de até 12 MB e 16 megapixels. Para uma folha de peças, selecione a grade de 16, 32 ou 48 px e clique nos dois cantos opostos da peça. Confira a prévia e use **Aplicar a este tipo**. O recorte substitui o desenho de todos os móveis desse tipo sem mudar as colisões. Use **Restaurar arte original** para desfazer.

O recorte fica no armazenamento local do navegador por usuário e organização. Limpar os dados do site apaga a personalização. O editor aceita arquivos PNG individuais e usa a decoração original do Hub por padrão.

### Circulação e elevador

As salas da planta principal compartilham um corredor central. As salas de baixo também dão acesso ao corredor inferior. Deixe o centro das entradas livre ao mover móveis. As portas de vidro abrem por proximidade e aguardam a passagem do último agente antes de fechar. Com movimento reduzido, a abertura é imediata.

Em uma operação com dois ou mais andares, abra **Elevador** na visualização de um andar e escolha o destino. A troca muda o andar exibido e preserva a lotação dos agentes. A apresentação automática continua disponível em **Todos os andares**.

Passe o mouse sobre um agente ou selecione-o para consultar o nome e o estado. As estações com arte nativa animam cadeira e monitor quando o agente chega para trabalhar. As pausas e conversas são animações locais e preservam o estado da tarefa recebido do servidor.

### Móveis por ambiente

A mesa de reunião só aparece em uma sala de reunião. O sofá, os pufes e a mesa de centro ficam na área de descanso. A mesa de sinuca fica na sala de jogos e a bancada e a geladeira ficam na cozinha. Ao abrir um andar salvo, o Office tenta reposicionar os móveis fora de lugar e remove da planta os que não cabem. Ao editar, se não houver espaço compatível, o Office avisa e mantém a configuração anterior.

O tipo da sala define o acabamento do piso, a largura máxima e os recuos junto às entradas. O corredor mantém o acabamento escolhido para o andar. Os agentes seguem os contornos dessas paredes.

### Janelas, sol e clima

Em **Configurar → Iluminação → Luz local**, o amanhecer e o entardecer acompanham os horários de nascer e pôr do sol da cidade selecionada. Manhã, Dia, Entardecer e Noite fixam a iluminação para visualização. O corredor e as salas usam recortes da mesma paisagem. O movimento dos astros é uma representação visual, sem cálculo de posição astronômica precisa.

**Configurar → Clima** permite trocar a cidade. O padrão é Carapicuíba, SP. A escolha fica no navegador. A busca envia o nome digitado ao serviço de geocodificação do [Open-Meteo](https://open-meteo.com/). A previsão usa as coordenadas públicas da cidade e dispensa GPS. As estimativas de precipitação, temperatura e nebulosidade são atualizadas a cada 15 minutos com a página visível. Se a consulta falhar, o Office usa o relógio do dispositivo e desliga a chuva automática.

A chuva de todas as janelas acompanha automaticamente a estimativa de precipitação da cidade escolhida, mesmo ao selecionar uma iluminação fixa. Em caso de falha, uma nova consulta ocorre no próximo minuto com o Office visível. A estimativa regional pode divergir do tempo na sua rua.

### Andar Jogos

Na operação principal, escolha **Jogos** no elevador ou no seletor de andar. O salão usa toda a área sob as janelas, com um piso contínuo e sem divisórias. A simulação permite que os agentes visitem os fliperamas, as mesas e os sofás nas pausas. Os jogos são cenários animados para os agentes. Não há controle de partidas pelo usuário.

Use **Configurar → Mover móveis** para reorganizar as peças. Se excluir o andar, use **Configurar → Operações e andares → Modelo → Jogos · salão aberto → Novo andar** para recriá-lo. O mesmo modelo pode ser usado em outras operações.

### Chegadas e saídas pelo elevador

Ao abrir um andar, você vê quem já está nele. Enquanto o andar permanece aberto, quem chega sai pela porta do elevador e segue a pé até seu destino. Quem vai embora caminha até a cabine e sai de cena quando a porta fecha. A luz verde indica a abertura da porta. Com várias chegadas, cada agente espera o anterior liberar a passagem.

Em **Todos os andares**, a cabine de destino aguarda o fim da saída no andar de origem. Se estiver reorganizando móveis, deixe espaço para circulação diante do elevador. As viagens aguardam o fim da edição.

### Academia e Refeitório

Na operação principal, escolha **Elevador → Academia** ou **Elevador → Refeitório**. Para recriar um andar ou incluí-lo em outra operação, abra **Configurar → Operações e andares → Modelo** e escolha o destino desejado.

Na **Academia**, há três esteiras, três bicicletas, dois elípticos, duas máquinas de puxada alta, um banco de supino, um remo, um suporte de halteres e um saco de boxe. Os agentes em pausa podem escolher um aparelho livre, completar uma série e caminhar até outra estação. O movimento começa na chegada ao equipamento e respeita a preferência de movimento reduzido.

O **Refeitório** tem quatro mesas com oito lugares, padaria, café e sucos, lojinha e cozinha. O agente escolhe o lanche, paga no balcão e leva a bandeja até seu assento reservado. As compras são animações locais, sem cobranças, pedidos ou alterações de estoque.

Na demonstração, as visitas acontecem durante o tempo livre. No modo conectado, o Office usa o andar informado como base e anima as visitas apenas quando o agente está livre. A animação nunca altera tarefas reais.

A cabine do elevador ocupa um espaço reservado no corredor inferior, inclusive em plantas antigas. O editor mantém essa passagem livre e impede mover ou duplicar a cabine.
