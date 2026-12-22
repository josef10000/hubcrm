# Monitor do Hub Media

A ponte da VPS usa o sistema operacional visível no contêiner. CPU e memória podem refletir o host inteiro. O tráfego é medido nas interfaces de rede da ponte a cada dez segundos e não equivale à franquia do provedor. Reproduções e transcodificações consideram as sessões identificadas no Jellyfin nos últimos três minutos.

## Contas

No arquivo privado servers.env, adicione JELLY_ADMIN_TOKEN com uma chave administrativa exclusiva do Jellyfin apenas se for gerenciar usuários. Restrinja o acesso à ponte e ao arquivo. Reinicie a ponte após alterar o segredo. Use uma conta distinta para JELLY_USER e JELLY_TOKEN. Os dados de administração não são enviados aos demais provedores.

A ponte permite criar usuários comuns com senha, consultar o último login, bloquear e reativar contas, alterar o limite de classificação conforme as opções regionais do servidor e revogar dispositivos. Revogar um dispositivo pode afetar todas as contas nele. Os dispositivos são agrupados pelo último usuário. Administradores e a conta de leitura ficam protegidos contra alteração direta. Bloqueio de conta não garante encerramento imediato de uma transmissão. Configure a política de mídias sem classificação e restrições por biblioteca no Jellyfin antes de liberar um perfil para crianças.

## Indicadores

Os rankings usam os dados disponíveis da conta de leitura do Jellyfin e da conta configurada do Navidrome. As listagens exibem até seis títulos por grupo. Em andamento inclui itens retomáveis, sem inferir abandono. Dados incompletos ou serviços sem credencial são indicados como indisponíveis.

O processo grava uma amostra diária do espaço disponível no volume montado, em /state/capacity.json. A autonomia extrapola o consumo líquido entre a primeira e a última das últimas 31 datas, com no mínimo três dias de intervalo e capacidade igual nos extremos. Confirme se o volume montado informa a cota do Storage Box pelo sistema de arquivos antes de interpretar os números. A estimativa não substitui a medição do fornecedor.

Teste com `node --test deploy/media/monitor.test.mjs`. Valide as permissões em um usuário de teste antes de operar a instalação real.
