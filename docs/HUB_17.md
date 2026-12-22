# Hub Central 17.0

O ponto de retorno é `retorno-pre-hub-central-17.0`, no commit `128063b`. A versão requer autenticação. Os painéis empresariais exigem a conta proprietária. Para comparar, execute `git diff retorno-pre-hub-central-17.0 HEAD`. Reverter código não restaura dados do navegador, backups, volumes ou segredos.

## Guia das 30 propostas

| Frente | Como usar | Limites |
|---|---|---|
| 1. Gêmeo digital | Central de negócios → Estratégia 17 → Gêmeo digital. Carregue volume e ticket dos 30 dias completos ou use o exemplo. Defina custos, mudança de preço, demanda, perda de tráfego e lançamentos. | Mil simulações determinísticas. A faixa mostra os percentis 10 e 90. A incerteza é uma hipótese triangular, sem previsão treinada. Não há elasticidade de preço automática. Salva um cenário local. |
| 2. DNA empresarial | Selecione um domínio, canal, nicho, ativo, site ou funil e depois um produto. | Vendas digitais com identificação. Domínio inferido por hostname. A mesma venda pode estar em vários grupos. Agentes e infraestrutura permanecem no mapa de Operações. |
| 3. Radar | Compare duas janelas de 30 dias. Revise as quedas por canal, as devoluções, a margem e os ativos sem produto. | Contribuição onde calculável. A redução de custos é informada. Assinaturas, gastos e anúncios sem fonte conectada não são auditados automaticamente. |
| 4. Máquina do tempo | Central → Linha do tempo. Selecione uma data, compare receita, pedidos, sessões e estornos com outro dia e reproduza a série. | Usa o arquivo e o histórico disponíveis. Não reconstrói a cidade nem o patrimônio antes do registro. |
| 5–10. Vida na cidade | Office → Agentes → Modo Vida → Passaporte. Observe hábitos, créditos fictícios, histórias, ações da equipe de apoio, clima e câmera da TV. | [Regras e privacidade](LIFE17.md). A simulação local não consome IA. A vista panorâmica continua fixa. |
| 11–12. Ambientes e museu | Seletor de andares do Office e circuito da TV. Oito locais passam a integrar o Office, cinco deles novos. | [Mapa dos ambientes e marcos](PLACES17.md). Histórico observado por perfil. O museu da TV é neutro. |
| 13–17. DaVinci | Integrações e agentes → Oportunidades, Conhecimento e Missões. Avalie sinais, atribua pareceres e revise memória e orçamento. | [Controles e instalação](OPS17.md). Antes da VPS os sinais são reavaliados com a aba aberta. Pareceres são propostas. Nenhuma IA autônoma é ativada na publicação. |
| 18. Mapa de mídia | Hub Media → Armazenamento → Mapear armazenamento. Navegue pelas pastas e pelo gráfico. | Exige pareamento com a ponte atualizada. Exibe até 12 faixas no gráfico e uma lista paginada. Leitura parcial sinalizada. |
| 19–20. Qualidade | Selecione um arquivo compatível para ler codecs, resolução, áudio português, legendas e capa embutidos. | Pontuação por arquivo. Lacunas SxxExx e nomes repetidos são candidatos a revisão. Sem apagar arquivos, transcodificar ou baixar metadados neste painel. |
| 21. Sinais da TV | Ative o compartilhamento de atividade em Hub Media com a ponte pareada. | Só envia áudio, vídeo ou desligado no mesmo navegador e origem. Os sites futuros devem usar os servidores configurados. |
| 22. Hub Labs | Ambiente de testes → Usar nome e preço no Hub Blueprint. | Ensaio isolado de estoque e conversão. Nenhuma venda ou campanha é criada. |
| 23. Hub Vault | Estratégia 17 → Hub Vault. Revise os vencimentos e salve planos. | A cobertura é declarada. Guarde apenas referências às credenciais. Use um gerenciador de segredos fora do painel. |
| 24. Blueprint | Selecione um produto ou um modelo, revise as etapas e crie um rascunho em Ofertas. | O rascunho leva preço, checklist e instruções. Não cria infraestrutura, links ativos, checkout ou anúncios. |
| 25. Pesquisa | Importe observações em JSON, consulte a fonte configurada ou registre evidências manualmente. Revise e crie uma ideia. | A ação explícita grava a ideia na organização. Provedores e coleta automática dependem de configuração. |
| 26. Tráfego | Arquiteto → Orçamento, caminhos e teste A/B → Simulador de tráfego e impacto. | Compara uma etapa por vez após mídia, limitado a 100% de conversão. Não altera o funil salvo. |
| 27. Replay | Crescimento → Jornadas → escolha um visitante e avance até uma compra. | Apenas eventos vinculados e pedidos pagos com horário conhecido. |
| 28–29. Contexto e espaços | DNA abre o funil e a jornada do produto. Espaços salva atalhos, produto e layout da Visão Executiva. | Restaurar substitui o layout executivo. Não replica todas as janelas, permissões ou filtros do navegador. |
| 30. Ambiente | Visão Executiva → Modo ambiente. O relógio e o clima acompanham o planeta. Hub City TV abre em guia própria. | Clima da cidade do Office via Open-Meteo, indisponível offline. O modo privacidade oculta relógio e clima. |

Os registros locais da área Estratégia 17 são separados por usuário e organização. Limpar o armazenamento do navegador apaga os planos, espaços, pesquisas e modelos locais. Use dados não sensíveis. Ofertas e ideias criadas explicitamente são gravadas nos respectivos módulos.

## Ativação posterior

- A VPS é de fornecedor livre. O Storage Box da Hetzner é apenas o armazenamento de mídia. Siga [Hub Media](MEDIA_VPS.md), [fila](INGEST.md) e [monitor](MONITOR.md). Reconstrua a imagem do gateway com `docker compose up -d --build gateway`. Mantenha FFprobe na imagem. Reserve tempo para validar permissões e contagem de arquivos. A análise ignora atalhos e pastas ocultas, limita a profundidade e encerra a varredura após aproximadamente 22 segundos ou 4 mil entradas. O conteúdo é lido apenas quando solicitado.
- Em uma instalação isolada valide primeiro as integrações opcionais, a reserva de limites, a recuperação do banco e a leitura de memórias aprovadas. O AI Memory do Akita continua separado do histórico local. [Procedimento de operações e busca](OPS17.md). A pilha opcional de observabilidade não substitui a migração de dados do Firebase para PostgreSQL.
- A pesquisa de mercado aceita um provedor HTTPS sob seu controle que entregue um array no formato abaixo. Na configuração privada do servidor do Hub, defina `HUB_MARKET_ENABLED=true`, `HUB_MARKET_ORG`, `HUB_MARKET_URL` e `HUB_MARKET_TOKEN` com 24 caracteres ou mais. A rota proprietária consulta por GET com Bearer, sem redirecionamento, só após o clique. Máximo de 75 observações, 512 KB. Não use credenciais na URL. As categorias exatas são Demanda, Preço, Concorrência, Reclamações e Tendência.

```json
[{"title":"Curso A","category":"Preço","source":"Pesquisa própria","summary":"Preço à vista","date":"2026-12-01","price":99}]
```

## Verificação

Consulte [testes de cidade e estabilidade](QA17.md). Para homologação execute também os testes Vitest e os testes Node de deploy/media, deploy/operations-gateway/test e deploy/infrastructure. Os testes de navegador usam emuladores de autenticação e banco, e respostas locais de API. O teste rápido do Chromium mede o heap JavaScript. Para um turno real, use o ensaio prolongado no dispositivo alvo e monitore também memória gráfica, temperatura e processos do navegador.
