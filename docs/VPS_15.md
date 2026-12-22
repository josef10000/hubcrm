# Hub Central 15 · instalação de homologação

O gateway usa Hermes e o AI Memory do Akita v3.7.5. A configuração é feita no servidor. Não há chaves no navegador, exceto a credencial de pareamento exibida uma vez ao proprietário. Os comandos abaixo não migram dados nem liberam agentes.

## Primeiro acesso

1. Use Linux, Node 22.12 ou superior, Docker Compose v2, acesso de administração à VPS e um checkout privado da versão do Hub publicada. Confira [a preparação do servidor](VPS_PREPARACAO.md) e [a configuração dos agentes](DAVINCI_PRONTIDAO.md). Use o domínio HTTPS oficial do Hub de homologação. Separe sua organização de teste da produção. Mantenha a operação pausada.
2. Em **Integrações e agentes → Instalação**, expanda **Configurar VPS com AI Memory do Akita** e confira o domínio, a organização e o proprietário. Configure a criptografia e a lista de destinos no servidor do Hub. Gere uma credencial de pareamento. A rotação revoga a anterior.
3. Em um terminal privado, entre em `deploy/operations-gateway`. Use a linha de inicialização que a tela montou para a conta. O script aceita a credencial pela entrada oculta, grava `.env` com modo 600 e recusa substituir um arquivo existente. Em instalações anteriores, revise o arquivo manualmente usando `.env.example` como referência. Não use o token como argumento.
4. Siga [a instalação do Akita](AI_MEMORY.md). Passe uma chave administrativa exclusiva com pelo menos 32 caracteres ao processo Compose via cofre, em `HUB_MEMORY_ADMIN_TOKEN`. Nunca salve o segredo administrativo ou a chave de escrita no arquivo do gateway. Provisione a instância privada antes de iniciar os agentes. Publique manualmente uma página revisada do Segundo Cérebro para cada agente, autorize somente o leitor e guarde o pepper fora do banco.
5. Em `.env`, revise `HUB_MEMORY_OWNER_UID`, informe até 20 IDs de agentes em `HUB_MEMORY_AGENTS` separados por vírgula sem espaços, defina `HUB_MEMORY_READ_TOKEN` com a chave de leitura restrita e `HUB_MEMORY_ENABLED=true`. Cada página usa a organização, o proprietário e o agente para separar seus dados. O gateway não grava memória por conta própria. Mantenha a publicação externa, as ferramentas de terminal e o Telegram desativados na primeira homologação.
6. Execute em ordem, na mesma pasta e mantendo o segredo administrativo apenas no ambiente protegido.

```sh
sh setup15.sh check
sh setup15.sh start
```

A primeira etapa valida a configuração local e o Compose sem subir serviços. A segunda consulta o contrato do Hub com o token pelo canal HTTPS, exige a pausa global e inicia os contêineres. O gateway pode receber credenciais na consulta de pareamento. Não ative logs de corpo HTTP. A verificação local dos contêineres não confirma acesso às páginas do proprietário. Em caso de falha, mantenha a pausa e use o comando de parada abaixo.

## Validação e liberação

Em **Instalação**, aguarde o sinal do gateway, Hermes e Akita. O sinal do Akita exige uma leitura real de cada página habilitada e valida o conteúdo pelo contrato Hub v1. Expõe somente o estado, sem referências ou dados privados. A leitura ocorre aproximadamente a cada minuto. Falhas impedem uso da referência afetada. Uma tarefa comum pode continuar sem memória. Para cargas que exigem memória, mantenha a pausa enquanto houver erro. Uma página válida vazia é uma revogação de conteúdo.

O **Laboratório de agentes** compara duas listas locais sem transmissão. Para ensaiar o provedor auxiliar, crie um agente de análise dedicado sem instruções privadas, limite o orçamento, exija aprovação e confira que não há outras tarefas na fila antes de retomar agentes na organização de homologação. Selecione e confirme um modelo por vez. Cada pedido real consome a reserva normal. O servidor retira as ferramentas e a identidade usada na memória para essas avaliações. As oito respostas medem acerto numérico e decisões específicas de política, sem certificar o modelo para produção. Respostas fora do formato não recebem nota. O comparativo usa as execuções recentes. O OpenCode Go permanece exclusivo para programação.

## Conferência de migração e reversão

Siga [a migração por módulo](VPS_DATA_MIGRATION.md) e [o ensaio de restauração](VPS_14.md). Para cada coleção congelada, compare a exportação original com uma nova exportação independente da cópia restaurada em homologação. Os arquivos devem usar o mesmo codec, ordenação e serialização NDJSON.

```sh
node ../infrastructure/compare15.mjs firestore "$ORG_ID" offers origem.ndjson restaurado.ndjson
node ../infrastructure/compare15.mjs journey_events "$ORG_ID" journey_events eventos.ndjson restaurados.ndjson
```

O verificador recusa escopos inválidos, registros duplicados, listas vazias e diferenças de conteúdo. O corte de tráfego permanece manual. Mantenha a fonte anterior e o backup restaurável até reconciliar as escritas posteriores.

Para interromper o conjunto, pause os agentes, espere concluir ou cancele as tarefas em andamento, execute o comando abaixo sem remover volumes e revogue o pareamento quando necessário.

```sh
docker compose -f compose.yaml -f ai-memory.compose.yaml stop gateway ai-memory
```
