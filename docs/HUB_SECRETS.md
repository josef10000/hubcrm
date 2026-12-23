# Hub Secrets · Hub Central 18.0

[Abra o cofre](https://hubcrm.hubsymples.com.br/operations?tab=secrets) em **Integrações e agentes → Hub Secrets**. Entre com a conta verificada do proprietário. O painel permite cadastrar, testar, conceder acesso, trocar, exportar uma cópia cifrada e revogar sem terminal. Faça isso em um dispositivo confiável, sem gravação de tela nem extensões desconhecidas. Nunca envie uma chave por chat, inclusive ao DaVinci.

## Primeira configuração pelo navegador

1. Em **Vercel → projeto do Hub → Settings → Environment Variables**, confira se existe `HUB_OPERATIONS_ENCRYPTION_KEY` em produção. Ela também protege credenciais de Conexões. **Preserve a chave existente.** Se este for um ambiente novo, gere em um gerenciador de segredos confiável 32 bytes aleatórios codificados em Base64 padrão, com 44 caracteres e um sinal de igual no final. Salve uma cópia de recuperação independente, restrita ao proprietário. Cadastre a variável como sensível, apenas no servidor. Nunca use prefixo VITE.
2. A origem padrão para a chave de acesso é `https://hubcrm.hubsymples.com.br`. Em outro domínio, configure `HUB_SECRETS_ORIGIN` com a origem HTTPS exata. Use projetos, contas e dados separados em ambientes de prévia. A etiqueta “teste” dentro do cofre organiza credenciais e não direciona a chamada para um sandbox.
3. Após mudar variáveis, reimplante pelo painel da Vercel. O servidor precisa do Firebase Admin e da conta proprietária verificada já usados pelo Hub. Confira se as regras publicadas do Firestore bloqueiam todo acesso direto a `operationsSecrets`. Use um banco separado para desenvolvimento. Nenhuma chave de provedor é necessária para iniciar o painel.
4. Em **Segurança**, cadastre uma chave de acesso opcional com recuperação sincronizada. Ela passa a ser exigida junto com a confirmação da conta. Há uma chave por cofre. Para substituí-la, remova a atual com confirmação e cadastre a próxima. Antes de mudar de domínio, remova a antiga. Sem o dispositivo ou sua recuperação, a abertura fica bloqueada e será necessária intervenção administrativa no servidor.
5. A sessão exige login recente de até cinco minutos. A interface encerra um pouco antes e ao ocultar a aba. Deixe o gerenciador de senhas pronto antes de abrir. Fechar o cofre oculta os dados, mantendo as integrações já autorizadas. Para interromper chamadas, revogue a chave ou use o bloqueio geral.

## Primeira integração

Exemplo com GitHub e um sistema de inventário.

1. No GitHub, crie um token de escopo mínimo para leitura dos repositórios desejados, com validade curta. No Hub, escolha **Nova credencial**, GitHub e Bearer. Informe um nome como “Inventário interno”, projeto e validade. Cole o token somente no campo de segredo. Nome e projeto são metadados visíveis.
2. Selecione o agente ativo responsável ou **Sistema externo** e autorize somente **Listar repositórios**. Sem permissão explícita ninguém pode emitir uma chave para executar a operação. O proprietário ainda pode testar a credencial. Use orçamento zero para consultas gratuitas.
3. Salve e teste. Nos detalhes, emita uma chave virtual com nome e validade próprios. Copie uma vez para o campo protegido do servidor consumidor. Limpe a área de transferência. Em caso de perda, revogue e emita outra.
4. Em **Segurança**, copie a organização e a URL. Siga o [contrato de integração](./PROVIDERS18.md) com a operação `repos`. Consulte **Atividade** e confira o último uso. Revogue a chave de teste e confirme que a mesma chamada falha.
5. Para IA, comece com **Listar modelos**. Antes de habilitar geração, configure limites em dólares na credencial e na permissão. Siga a [instalação da ponte pelo painel da VPS](./VPS_SECRETS18.md). O provedor da VPS é livre. A ponte é opcional para clientes que aceitam a API direta.

## O que está protegido

- A credencial original passa pelo navegador durante o cadastro e pelo serviço do Hub durante o uso. O servidor cifra cada valor com AES-256-GCM e vincula a cifra à organização, ao registro, ao ambiente, ao tipo e ao provedor. Não há botão nem endpoint para recuperar o valor aberto. Quem controla o servidor e a chave mestra pode acessar os valores. Restrinja administradores, deploys, logs e acesso ao banco.
- A chave virtual é um token ao portador. O servidor guarda seu hash e verifica a permissão a cada chamada. Quem copiar a chave poderá usar as ações autorizadas até o vencimento ou revogação. Entregue uma por consumidor, isole os processos e evite inserir chaves em prompts, navegador, repositório, memória do agente, logs ou parâmetros de URL. A identificação do agente decorre da chave atribuída.
- Os conectores atuais cobrem operações específicas de OpenAI, OpenRouter, Anthropic, GitHub, Vercel e Cloudflare. Consulte a [matriz de capacidades](./PROVIDERS18.md). As demais categorias, inclusive SSH e certificados, permitem armazenamento e rotação. Novos usos requerem conector revisado. O cofre não injeta segredos em ferramentas arbitrárias, nem importa automaticamente variáveis, credenciais antigas ou chaves usadas diretamente por outros programas.
- Para Hermes, OpenCode ou outro cliente, confira a compatibilidade com a ponte de texto. Ferramentas de código, streaming, OAuth automático, Infisical e LiteLLM não são integrações completas nesta versão. Prefira um servidor intermediário próprio para cada capacidade adicional, mantendo a lista de destinos fixa.

## Limites e recuperação

- Até 80 credenciais, 20 permissões por credencial e 200 chaves ativas por organização. Validade de chaves entre um minuto e 365 dias, limitada pela credencial. O painel apresenta os 120 eventos mais recentes. Os eventos persistem na subcoleção de auditoria. Defina política de retenção e monitore custo e contenção no Firestore antes de ampliar o volume.
- O orçamento é mensal em UTC por credencial e agente. As chaves do mesmo agente consomem o mesmo limite naquela credencial. O Hub reserva uma estimativa antes de chamar a API e ajusta após confirmação. Falhas ambíguas podem manter a reserva cheia. Não some a reserva ao resultado. O indicador soma as credenciais presentes no cofre. Confira a fatura e configure também limites no provedor, especialmente se usar a mesma conta por fora.
- Ao editar, trocar ou pausar, as chaves virtuais anteriores são revogadas. Na rotação, crie o novo segredo no provedor, troque no painel, teste, emita chaves virtuais novas, atualize os consumidores e revogue o segredo antigo na origem. Em incidente, revogue a chave exposta imediatamente na origem.
- O bloqueio geral revoga as chaves virtuais e pausa os agentes. Chamadas já enviadas podem terminar. Sistemas com chaves diretas continuam independentes. Libere o cofre, retome os agentes separadamente e reemita somente os acessos necessários.
- Baixe um backup cifrado pelos detalhes de cada credencial. Guarde separado da chave mestra. Para recuperar, abra **Segurança → Restaurar** na mesma organização com a mesma chave mestra. O novo registro vem pausado, sem permissões nem chaves virtuais. Revise, ative e valide antes de conceder acessos. O arquivo não inclui o histórico. A troca da chave mestra exige migração controlada e nova cifragem de todos os registros, inclusive os de Conexões.

## Atualização 18.1

Consulte [Migração e infraestrutura](./MIGRACAO181.md) antes de usar a pausa geral ou alterar variáveis. A rotina diária agora testa cópias das cinco integrações elegíveis e ativa apenas as aprovadas com reserva idêntica. Para credenciais individuais, consulte [Recuperação com senha independente](./RECUPERACAO181.md).
