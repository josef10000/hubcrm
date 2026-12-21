# Hub Central 14 · Conselho, metas e preparação da VPS

## O que já funciona no Hub

Em **Integrações e agentes → Conselho e metas**, quem tem acesso ao financeiro define a meta mensal de recebimentos e a margem mínima de caixa. O painel consulta o mês de Brasília e soma os valores dos lançamentos pagos pela data de pagamento ou pela data original quando ela faltar. A margem mede a diferença entre entradas e despesas pagas dividida pelas entradas. Pendências, impostos ainda não lançados e compromissos futuros podem alterar o resultado. A meta semanal distribui o valor faltante pelos dias restantes, incluindo hoje, e considera no máximo sete dias.

Salvar guarda a meta no navegador, por mês, organização e usuário. Guardar a referência também registra os totais e o ritmo previsto para a próxima revisão. Uma nova referência substitui a anterior. São dados locais, acessíveis no perfil do navegador. Use somente em dispositivos confiáveis. O modo privacidade oculta os valores. A recomendação é calculada por regras locais.

Revise a pergunta e os responsáveis sugeridos por especialidade. Sem agente habilitado para análise, o parecer fica com uma pessoa. A simulação individual verifica orçamento, turno, aprovação e conexão. A revisão em Missões abre um rascunho editável. O texto automático leva a orientação qualitativa, sem os totais. A pergunta digitada pelo usuário acompanha todos os pedidos. Defina a periodicidade e o orçamento. Missões recorrentes dependem da tela aberta e geram novas cópias do texto original. Atualize o contexto de cada ciclo.

O DaVinci só recebe a etapa de síntese mediante confirmação após os quatro pareceres aceitos. Anexe os pareceres manualmente na prévia do envio e revise o conteúdo. A execução real depende do gateway. Pausar agentes bloqueia novos pedidos e o executor verifica a pausa durante o trabalho. Não há autorização automática para compras, publicação ou transferência de valores.

## Ativação em homologação

1. Leia [a preparação da VPS](VPS_PREPARACAO.md) e [o guia dos agentes](DAVINCI_PRONTIDAO.md). Isole a máquina, restrinja SSH e revise imagens, CVEs, versões e recursos antes de iniciar. Fixe os digests aprovados. O ambiente adicional pode consumir cerca de 2,3 GiB além da aplicação.
2. Em uma cópia privada do repositório, com Docker Compose v2 e OpenSSL, prepare segredos locais. O diretório secrets deve permanecer com permissão 700. A preparação também copia os scripts de inicialização do PostgreSQL. Use uma instalação de homologação sem dados de produção.

```sh
cd deploy/infrastructure
sh prepare14.sh
docker compose -f compose.yaml -f observe14.yaml config --quiet
docker compose -f compose.yaml -f observe14.yaml up -d
sh health.sh
```

3. Use túnel SSH até 127.0.0.1 nas portas 13000 e 13001. Grafana inicia com usuário admin e a senha do arquivo secrets/dashboard. Troque a senha inicial. Crie de imediato a conta administrativa do Uptime Kuma e monitore http://api:8092/health em sua rede Docker. Nunca publique a configuração inicial.
4. No Grafana, abra Explore e selecione a fonte Hub. Consulte `up{job="hub"}` e verifique as séries com prefixo httpcheck. O coletor mede o endpoint de saúde a cada minuto. Prometheus coleta a cada 30 segundos e retém sete dias ou 1 GB. Configure alertas para indisponibilidade e falha de coleta. O endpoint interno http://collector:4318/v1/metrics admite apenas métricas OTLP. Não envie prompts, nomes ou identificadores de clientes.
5. A fila PostgreSQL continua sendo a fonte de trabalho. Se houver demanda, adicione `--profile queue` antes de `up -d` para disponibilizar Valkey privado com senha, AOF e noeviction. O perfil não troca o executor. Antes de conectar um consumidor BullMQ, implemente deduplicação pela chave do pedido, valide permissões, prazo e pausa no consumidor, teste redelivery e garanta um único executor por pedido. Evite dois consumidores concorrendo pelo mesmo efeito externo.
6. Para pgvector siga o procedimento da imagem compatível e do arquivo vector.sql. Configure o gateway conforme o guia dos agentes com credenciais de teste. Valide um pedido somente de leitura, uma recusa de orçamento, uma pausa, uma repetição com a mesma chave e uma entrega revisada. Faça o primeiro ensaio de navegador em ambiente descartável, sem cookies pessoais. Umami e GlitchTip continuam opcionais e desligados. Provisione bancos e credenciais separados e revise consentimento e filtros de dados antes de instrumentar o cliente.

## Backup, restauração e retorno

Em homologação, inicialize um destino Restic externo independente. Defina RESTIC_REPOSITORY e RESTIC_PASSWORD_FILE com caminho absoluto de um arquivo protegido fora do projeto. Guarde uma segunda cópia da chave em cofre. Execute `sh archive14.sh` a partir de deploy/infrastructure. Ele gera um dump PostgreSQL local, valida seu índice e checksum, envia o arquivo e o checksum criptografados pelo Restic e roda a verificação do repositório. Não apaga cópias nem inclui segredos, dados do navegador ou volumes de monitoramento.

Restaure um snapshot identificado em diretório vazio com `restic restore ID --target DIRETORIO`, confira o checksum relativo ao diretório restaurado e ensaie a recuperação com os scripts de homologação antes de automatizar. Monitore espaço, alertas e retenção fora do servidor. Para desligar os serviços opcionais sem remover volumes, use o comando abaixo.

```sh
docker compose -f compose.yaml -f observe14.yaml --profile queue stop valkey uptime dashboards metrics collector
```

A validação de configuração não confirma disponibilidade da VPS, funcionamento dos contêineres ou restauração efetiva. Conclua esses ensaios antes da ativação.
