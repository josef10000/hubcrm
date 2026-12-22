# Hub Central 16 · Integrações e agentes

## Conhecimento

Acesse `/operations?tab=knowledge`. A biblioteca pertence à organização e ao usuário neste navegador. Em Segundo Cérebro, cadastre a fonte e a evidência. Vincule a memória a um agente e aprove depois de conferir o texto. A tela identifica duplicatas, conflitos e prazos. A busca filtra somente a listagem.

Revise a prévia inteira, inclusive se estiver vazia. O JSON local contém identificadores e textos. Mantenha o arquivo privado. O limite é de 100 memórias e 16.000 bytes. A exportação não publica dados. Para substituir a página em ambiente isolado com HUB_MEMORY_URL e HUB_MEMORY_WRITE_TOKEN, execute na raiz do projeto:

```sh
node deploy/operations-gateway/ai-memory.mjs "$HUB_ORG_ID" "$HUB_MEMORY_OWNER_UID" "$AGENT_ID" < pagina.json
```

Uma página vazia revoga a cópia publicada. Após alterar uma aprovação local, republique a página. No gateway, use somente HUB_MEMORY_READ_TOKEN, HUB_MEMORY_ENABLED=true, HUB_MEMORY_OWNER_UID, HUB_MEMORY_AGENTS (IDs separados por vírgulas) e HUB_MEMORY_URL. Desabilite ferramentas de código. O diagnóstico de Akita consulta as páginas autorizadas. Chaves de escrita e administração devem permanecer fora do gateway.

## Homologação

Acesse `/operations?tab=homologation`. Confira o sinal de até dois minutos, os serviços e os erros do navegador. Exporte os estados para comparação. Resultados pendentes incluem integrações opcionais. Confira o certificado TLS no servidor. Compare arquivos locais até 32 MiB ou valide também o escopo de uma coleção:

```sh
node deploy/infrastructure/compare15.mjs firestore "$HUB_ORG_ID" "$COLLECTION" origem.ndjson restaurado.ndjson
```

Para incluir o monitoramento opcional de backup, com o banco da infraestrutura já operacional, entre em deploy/operations-gateway. Execute `sh backup16.sh` diariamente por agendamento do operador. Inclua `-f backup16.compose.yaml` após `-f compose.yaml` nos comandos Docker Compose, preservando os demais arquivos usados na implantação. O gateway lê apenas a data de um marcador vazio. Após 26 horas sem verificação, o estado exige revisão. A verificação do índice e checksum não substitui ensaio de restauração, cópia externa nem política de retenção.

## DaVinci e Hub Media

Teste localmente um pedido na Homologação. Com gateway e IA disponíveis, crie uma execução direta do Hub com título iniciado por `[Hub Media]`. Peça ao agente que responda somente com o JSON mostrado no ensaio, sem executar ferramentas. Exemplo:

```json
{"version":1,"action":"recommend","minutes":90,"query":"comédia"}
```

No Hub Media 2.0, o proprietário pode escrever “DaVinci, baixe o filme Metrópolis e coloque no acervo” diretamente no chat privado do DaVinci. O texto fica no histórico normal da conversa. O reconhecimento local abre uma proposta sem enviar a tarefa à IA. Use **Revisar download** e confira a fonte em Processamento.

Para a integração futura, o gateway aceita uma proposta com o título:

```json
{"version":1,"action":"download_movie","query":"Metrópolis"}
```

A proposta não inclui URL, credencial nem confirmação. Abra Execuções e revise o título na seção Processamento. Somente a confirmação humana no painel pareado pode solicitar a transferência a partir do catálogo da VPS. Os demais pedidos (play_music, resume_video, recommend, storage, duplicates e playlist) direcionam para consulta administrativa do acervo ou do armazenamento.
