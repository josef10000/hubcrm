# Central de Negócios

O proprietário verificado abre a Central pela Visão Executiva. A conta e a organização ativa determinam quais registros aparecem. Não há aplicação Android nesta entrega.

## Uso sem IA

- Em **Inteligência**, compare períodos completos de Brasília. Hoje é um recorte em andamento. A base comercial consolida receita própria, valor de vendas físicas após devoluções e comissões de afiliados. Confira a cobertura antes de agir. A margem de contribuição estimada considera pedidos físicos com custos e taxas cadastrados e usa a configuração atual do canal.
- Em **Linha do tempo**, pesquise ou filtre por módulo, agente, produto e nicho. A visão mescla eventos de auditoria e o estado mais recente dos registros operacionais. Limite de 100 registros por fonte operacional e até 3 mil por origem comercial. O painel identifica leituras incompletas e reutiliza consultas por até 90 segundos. Registros apagados não são recuperados por essa visão.
- Em **Pulse**, escolha períodos e destinos. A agenda começa desligada. O cron diário das 11h UTC gera o resumo anterior, os sete dias completos às segundas e o mês encerrado no primeiro dia. A reprodução local usa a voz em português disponível no navegador. Os avisos internos e do chat indicam onde abrir os números. Só habilite destinos externos autorizados a receber dados comerciais. Uma reserva por organização, frequência e data evita repetir envios. Em caso de falha ou interrupção, confira a entrega no destino antes de repetir manualmente.
- Em **Lançamentos**, abra uma oferta no Arquiteto ou envie uma oportunidade do Studio para o pipeline. O plano de doze etapas fica no próprio funil. Cadastre os responsáveis, custos, prazos e links. Aprove as entregas antes de publicar.
- Em **Automações**, comece com um fluxo manual de teste. Ative o fluxo e execute. As etapas aceitam tarefas, alertas, espera em dias, aprovação e delegação. Eventos de pagamento são consultados desde a ativação em lotes de 25 por fluxo, diariamente ou sob demanda. Novas leituras avançam o cursor. Desativar um gatilho impede novas entradas. Revise separadamente as execuções já iniciadas.
- Em **Biblioteca**, registre links, textos e versões. Uploads em R2 têm URL pública. Não envie documentos confidenciais. A busca de vínculos verifica até 50 registros por módulo em cinco fontes. O arquivamento é reversível e preserva os arquivos.
- Em **Experimentos**, registre a hipótese, métrica e tamanho mínimo antes de coletar resultados. Para divisão opcional no site, use dois IDs únicos e estáveis. Adicione a propriedade `experiment: ["pagina_a", "pagina_b"]` ao objeto de inicialização de `HubJourney.init` após consentimento. Use o atributo `data-hub-variant` no elemento HTML para renderizar A ou B, com versão padrão para visitantes sem consentimento. O grupo é calculado por navegador a partir do cookie do visitante e dos IDs. A opção usa o campo de conteúdo da UTM para atribuição. Remova-a no site para parar. Importação por publicação exclui visitantes presentes nos dois grupos. O sistema não promove automaticamente a variante vencedora.
- Em **Simulador**, configure preço, conversão, custos, tributos, devoluções, hospedagem e IA. Compare os três cenários com o mês em andamento. A projeção não cria lançamentos.
- No **Ideas Studio**, use Memória para localizar decisões e relações por termos e sinônimos. O Radar permite registrar evidências, pontuar ideias e comparar dois períodos completos de 14 dias. Valores financeiros não entram no grafo.

## Conexão posterior

Siga [Integrações e agentes](CENTRAL_INTEGRACOES_AGENTES.md) para parear o gateway, conectar Hermes e configurar o provedor do modelo. O Hub usa a fila de Operações. Não grave chaves em prompts ou variáveis públicas. Antes de habilitar o worker, revise os pedidos antigos e cancele os obsoletos. Comece no nível 2 com uma tarefa sem efeitos externos. Verifique autorização, execução, revisão, histórico, custos e pausa geral. A pausa invalida autorizações de execução no Hub. A interrupção efetiva depende do worker e não desfaz efeitos externos já concluídos.

**Pulse externo** usa variáveis privadas no servidor que executa o cron. Defina `PULSE_ORG_ID` igual à organização autorizada. Telegram usa `PULSE_TELEGRAM_TOKEN` e `PULSE_TELEGRAM_CHAT_ID`. WhatsApp usa `PULSE_EVOLUTION_URL` em HTTPS, `PULSE_EVOLUTION_INSTANCE`, `PULSE_EVOLUTION_KEY` e `PULSE_WHATSAPP_NUMBER`. A identificação de configuração não garante entrega. Confira o histórico após o primeiro envio autorizado.

**Radar** recebe um sinal por POST em `/api/system_handler?action=growth&op=worker-research` com a autorização Bearer do gateway da organização. O coletor externo é responsável pelo acesso permitido às fontes e por remover dados pessoais e financeiros. O corpo tem o formato abaixo.

```json
{
  "orgId": "organizacao",
  "input": {
    "externalId": "referencia-estavel",
    "source": "Pesquisa",
    "title": "Tema da pesquisa",
    "note": "Evidência observada",
    "url": "https://example.org/pesquisa"
  }
}
```

Origens aceitas incluem Pesquisa, Google Trends, Pinterest, TikTok, YouTube, Marketplace e Cliente. O Hub elimina duplicatas por fonte e ID. A sugestão só vira ideia compartilhada quando o proprietário aceita no Radar. Uma fonte nova precisa de um coletor autorizado. O Hub não acessa automaticamente as contas dessas plataformas.


## Ampliação operacional de dezembro de 2026

O inventário de ativos digitais associa domínios, perfis, servidores, integrações e assinaturas aos produtos cadastrados. Guarde credenciais no cofre de conexões. A tela de dependências diferencia relações cadastradas de coincidência inferida pelo domínio e não trata uma configuração pausada como indisponibilidade confirmada.

A Central de Decisões reúne pendências existentes, lançamentos, cadastro de produtos e integridade do relatório. A consulta histórica aceita intervalo de até 31 dias e compara com a janela anterior equivalente. Dados além do limite de leitura são indicados como parciais. O simulador aceita uma composição de produtos com preços, volumes e custos distintos. Seus resultados são projeções baseadas nos parâmetros exibidos.

A jornada do lead reproduz somente eventos observados e vendas confirmadas ligadas ao identificador disponível. A reprodução visual acelera o intervalo, e os horários exibidos são os registrados. A identificação entre navegadores, aparelhos ou plataformas depende dos dados e consentimento efetivamente recebidos.

O modo ambiente da Visão Executiva usa a tela cheia do navegador. O globo continua ativo e a máscara de privacidade existente continua sendo aplicada. O Radar e a Memória empresarial são acessados no Ideas Studio. Reuniões no Office dependem de uma instrução ou execução real dos agentes quando o runtime estiver conectado.
