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

Móveis podem ser arrastados com alinhamento de dois pontos percentuais; mantenha Shift pressionado para mover uma seleção em grupo. A edição oferece duplicar itens e desfazer/refazer as últimas 40 alterações. A simulação pausa a geração de eventos quando a aba fica oculta. Reuniões simuladas têm pauta e participantes configuráveis e geram um resumo explicitamente demonstrativo.

## Integração futura

O documento de runtime é um contrato de leitura, não um executor. A futura VPS/orquestrador deverá autenticar-se no servidor, validar entradas e escrever snapshots/eventos com Admin SDK. Não colocar chave de API, token de agente ou credencial de servidor no navegador. O Hub Office ainda não conecta Telegram, OpenCode, Codex ou qualquer VPS.
