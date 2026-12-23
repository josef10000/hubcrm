# Hub Secrets 18.1 · Migração e infraestrutura

Abra [Integrações e agentes → Hub Secrets](https://hubcrm.hubsymples.com.br/operations?tab=secrets), confirme a identidade e escolha **Migração e infraestrutura**. A página mostra o ambiente do servidor que está atendendo a requisição. Cada integração representa o uso da conta global da instalação. A permissão é exclusiva do proprietário. Os agentes não recebem essas chaves.

## Primeira execução

O servidor prepara cópias cifradas na primeira consulta do inventário ou na rotina diária autenticada de produção, programada para 11h UTC (8h em Brasília). No painel, **Testar e migrar cópias elegíveis agora** antecipa a verificação. As solicitações enviam apenas ações e identificadores, exceto ao cadastrar um novo valor. A importação da Vercel dispensa acesso à API administrativa dela.

O servidor volta a abrir cada cópia com AES-256-GCM, compara com a origem e faz uma consulta de leitura no serviço. Só migra registros iniciais intactos, sem pausa ou edição concorrente, com a mesma chave e resposta reconhecida. O resultado aparece no histórico. Uma consulta inconclusiva preserva a origem. Para tentar de novo, abra o serviço, escolha **Testar acesso** e confirme **Ativar no Hub** em até 15 minutos. O lote não substitui rotações nem desfaz um retorno manual. O teste pode consumir cota. Nunca amplie uma permissão de produção apenas para conseguir um indicador positivo.

| Serviço e entrada | Consulta de leitura | Impacto da pausa |
| --- | --- | --- |
| Asaas · ASAAS_API_KEY | Saldo da conta | Novas chamadas globais de cobrança e checkout |
| BRAPI · BRAPI_TOKEN ou BRAPI_API_KEY | Cotação de WEGE3 | Atualização de cotações |
| R2 · R2_ACCESS_KEY_ID + R2_SECRET_ACCESS_KEY | Cabeçalho do bucket | Novas URLs de envio e limpeza da mídia |
| YouTube · youtube | Regiões disponíveis | Novas pesquisas sem cache |
| Resend · RESEND_API_KEY | Listagem de domínios | E-mails transacionais |
| OpenWeather · HubCrm | Clima de Carapicuíba | Consulta do clima no cabeçalho |
| D1 · HUB_JOURNEY_D1_TOKEN ou CodexD1Vercel | Identificação do banco | Eventos de jornada e consultas históricas |

Os cinco primeiros são elegíveis para o lote. O teste não executa cobranças, envia e-mails, grava dados ou comprova permissões de escrita. Uma chave Resend restrita a envio pode não listar domínios. Nesse caso, mantenha a origem e valide o escopo. Um par R2 é sempre alterado em conjunto. Em nomes alternativos prevalece a primeira variável preenchida.

**Clima e D1** exigem revisão. A versão antiga do frontend incluía o valor de HubCrm. O navegador agora chama o backend autenticado. No provedor, gere uma chave nova e restrita. No painel, use **Trocar chave → Testar acesso → Ativar no Hub**. Confirme o funcionamento e revogue a chave anterior na origem. Faça o mesmo com o token D1 já compartilhado. Em caso de uso suspeito, revogue imediatamente. O token antigo não é copiado pelo lote. URLs antigas do aplicativo e builds já distribuídos podem continuar contendo a chave de clima anterior.

## Operação e retorno

| Origem | Comportamento |
| --- | --- |
| Vercel | O serviço continua usando a variável. A candidata pode ser testada isoladamente. |
| Hub + reserva | O cofre é a fonte principal. Se houver falha técnica ao abrir a cifra, a reserva só é aceita com valor idêntico ao aprovado. |
| Hub Secrets | O serviço usa apenas o cofre. Rotação para um valor diferente desliga a reserva antiga. |

**Voltar à Vercel** exige que a variável ainda seja idêntica, esteja válida e que o serviço esteja liberado. Depois desse retorno é necessário revalidar para ativar o Hub outra vez. **Desligar reserva** não apaga variáveis. Para trocar uma chave, prepare uma candidata, teste, ative e confira a aplicação antes de revogar a anterior no provedor. A validade cadastrada no Hub é um limite adicional. O provedor pode revogar uma chave antes. Em caso de falha da nova chave após rotação, cadastre uma nova candidata válida.

Pausas, vencimentos, falhas de autorização no provedor e indisponibilidade do controle de acesso não autorizam retorno automático. Se o Firestore estiver inacessível, não é possível verificar bloqueios e as chamadas protegidas falham. Não há repetição automática de pagamentos ou envios pelo resolvedor. O bloqueio geral afeta também as sete integrações e o processamento de novas jornadas. Chamadas já enviadas, links assinados, caches, chaves personalizadas e outros sistemas externos têm ciclos próprios. Não ative o bloqueio geral para testar um serviço isolado. A revogação definitiva acontece no provedor.

## Monitoramento

O painel registra o último fornecimento da chave ao backend, o contador de solicitações e a origem da última resolução. Esses números não representam compras concluídas nem faturas. Os indicadores de vencimento usam as datas cadastradas, com faixas de 30, 15, 7 e 1 dia. Os avisos ficam no painel. O contador é de melhor esforço e não inclui tráfego anterior à migração. A seção mostra as últimas 60 alterações. A auditoria de migrações fica em uma subcoleção privada. A resolução requer uma leitura do controle central e, quando configurada, uma gravação de uso. Monitore custos do Firestore e limites de escrita ao aumentar o volume. Os conectores de IA continuam usando seus próprios orçamentos no cofre.

## Variáveis que permanecem na plataforma

- Firebase Admin e chave mestra permitem inicializar o próprio cofre. Preserve ambas.
- Upstash protege a autenticação. Segredos de cron e o token do webhook Asaas autenticam chamadas de entrada. São mantidos no servidor para evitar dependências circulares e falhas de validação.
- IDs, nomes de bucket, URLs e datas de corte são parâmetros de configuração.
- Valores com prefixo VITE são públicos no build. Limite suas permissões e origens no provedor. Nunca use esse prefixo para uma chave privada.
- REDIS_URL, cloudinaryapi e UPTIMEROBOT_API_KEY não têm consumidor direto confirmado no código atual. O módulo local de monitores usa o Firestore. Verifique automações externas antes de considerar qualquer exclusão.

O inventário tem uma lista explícita de nomes permitidos. Ele não exporta o ambiente inteiro e não apaga variáveis. Os segredos de infraestrutura ficam separados das credenciais delegáveis. O [backup portátil](./RECUPERACAO181.md) cobre as credenciais individuais delegáveis. Não exporta valores de infraestrutura, a chave mestra nem o banco.

## VPS e Infisical

A ponte de IA pode ser instalada pelo [painel da VPS](./VPS_SECRETS18.md) enquanto o Hub permanece na Vercel. Para mover também o servidor, preserve a base e a chave mestra ou recadastre as integrações. A versão atual usa o documento privado operationsSecrets/infrastructure181 em produção Vercel e infrastructure181_dev nos demais ambientes. Antes de um corte para outro servidor, configure isolamento de base, ajuste o ambiente de produção no resolvedor e valide as pausas e as integrações com o tráfego ainda na origem.

Como opção futura, configure no painel de implantação a injeção de segredos pelo Infisical com os mesmos nomes do inventário. Use identidade de máquina somente de leitura, ambiente dedicado e acesso exclusivo ao backend. A camada atual lê as variáveis injetadas no processo. Uma troca no Infisical exige reiniciar o serviço e validar a nova candidata. Não há sincronização bidirecional ou instalação automática do Infisical.
