# Hub Office

O Hub Office combina uma planta editável da operação, personagens e indicadores financeiros reais. Até a conexão com os executores existir, a movimentação, as tarefas e as reuniões são demonstrações locais. Elas nunca alteram lançamentos financeiros nem representam trabalho concluído por um agente real.

## Fontes de dados

- **Configuração do prédio:** `organizations/{orgId}/agent_office/config`. O proprietário edita operações, andares, áreas, decoração, agentes de referência, metas e temas. A configuração também tem cópia local no navegador.
- **Atividade dos agentes:** `organizations/{orgId}/agent_office/runtime`. A interface apenas lê este documento; regras do Firestore bloqueiam escrita pelo navegador. O serviço de agentes deve atualizar o documento com Firebase Admin SDK.
- **Financeiro:** transações já consumidas pelo módulo Financeiro/ADMS. Vendas pagas, receitas, despesas pagas, resultado, pendências e despesas reconhecidas como anúncios são calculadas a partir dessas transações reais.

Quando o documento `runtime` existir com `mode: "live"`, a interface deixa de simular movimentos e usa seus agentes e eventos. Um heartbeat com mais de dois minutos marca o agente como desconectado. Se o documento não existir, a demonstração local fica disponível.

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

O editor de agente oferece personalização explícita de cadeira de rodas, bengala, prótese ou aparelho auditivo. Essas opções nunca são atribuídas aleatoriamente e fazem parte do mesmo conjunto animado do personagem, para que não fiquem para trás quando ele se desloca. Na cadeira de rodas, o personagem mantém a pose sentada e as rodas acompanham o passeio. Agentes disponíveis fazem pequenos passeios de ambientação na simulação ativa e no feed real, sem mudar o estado `idle` ou inventar tarefa. A demonstração pausada mantém os personagens imóveis.

A sala usa uma perspectiva 2D 3/4 um pouco mais elevada, com maior área de piso, janelas que acompanham manhã/dia/fim de tarde/noite, iluminação quente e divisórias com portas de vidro para salas privadas e compartilhadas. A simulação pausa a geração de eventos quando a aba fica oculta. Reuniões simuladas têm pauta e participantes configuráveis e geram um resumo explicitamente demonstrativo.

## Integração futura

O documento de runtime é um contrato de leitura, não um executor. A futura VPS/orquestrador deverá autenticar-se no servidor, validar entradas e escrever snapshots/eventos com Admin SDK. Não colocar chave de API, token de agente ou credencial de servidor no navegador. O Hub Office ainda não conecta Telegram, OpenCode, Codex ou qualquer VPS.

## Planta e arte do escritório

A planta inicial do Phaser usa a camada de objetos de `src/domains/nexus/office/headquarters.tmj.json`. No Tiled, mantenha o mapa de 100 × 64 células de 10 px, os identificadores `key`, o tipo de sala e a propriedade `accent`. A posição de cada ponto corresponde ao centro da sala. A atualização automática reconhece as cinco salas nas posições originais. Plantas reposicionadas ficam como estão. Salas de trabalho recebem até duas estações automáticas. É possível adicionar móveis manualmente.

Em **Configurar escritório → Mover móveis**, selecione um móvel e abra **Arte local**. Escolha um PNG próprio ou licenciado de até 12 MB e 16 megapixels. Para uma folha de peças, selecione a grade de 16, 32 ou 48 px e clique nos dois cantos opostos da peça. Confira a prévia e use **Aplicar a este tipo**. O recorte substitui o desenho de todos os móveis desse tipo sem mudar as colisões. Use **Restaurar arte original** para desfazer.

O recorte fica no armazenamento local do navegador por usuário e organização. Limpar os dados do site apaga a personalização. Nenhuma folha do [Modern Interiors de LimeZu](https://limezu.itch.io/moderninteriors) está incluída. Confira a licença do pacote escolhido antes do uso.

### Modern Interiors Free v2.2

Para projetos não comerciais, abra **Configurar → Mover móveis → Importar Modern Interiors (.zip)** e escolha o ZIP original da LimeZu. O Hub lê a folha de 16 px e aplica sofá, estante, planta, mesa de centro, quadro, cadeira, escrivaninha e pufe aos objetos existentes. Os agentes e as estações com computador permanecem iguais. Os oito recortes ficam no navegador por usuário e organização. PNGs individuais têm prioridade. **Restaurar decoração anterior** remove o tema local.

Para testar outras peças, selecione um móvel e use **Arte local**. Um ZIP aberto por esse caminho permite escolher uma folha e fazer testes temporários. **Encerrar prévia do ZIP** desfaz esses testes. Nenhum arquivo do pacote integra o repositório. Consulte o LICENSE.txt da edição usada. Para testar o importador automático no Playwright, defina OFFICE_LOCAL_PACK com o caminho do ZIP local.
