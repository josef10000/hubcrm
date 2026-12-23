# Recuperação de credenciais no Hub Secrets 18.1

Para transferir **uma credencial do cofre** a outra instalação do Hub, use o backup portátil. Faça a exportação antes de perder acesso à instalação ou à chave mestra antiga. Confirme a identidade do proprietário e a chave de acesso, quando habilitada.

| Arquivo | O que permite restaurar |
| --- | --- |
| Backup local | A mesma organização usando a mesma chave mestra do servidor |
| Backup portátil | Outra instalação compatível usando a senha escolhida na exportação |

## Exportação

1. Abra **Integrações e agentes → Hub Secrets → Credenciais**. Selecione a credencial e clique em **Backup portátil**.
2. Gere em um gerenciador confiável uma senha aleatória exclusiva com pelo menos 20 e no máximo 256 caracteres, incluindo oito caracteres distintos ou mais. Confirme a senha e baixe o arquivo.
3. Guarde o arquivo e a senha em locais separados. **Quem tiver ambos poderá recuperar o valor do segredo**, inclusive fora do Hub. O Hub não armazena a senha. Se a perder, faça outra exportação enquanto a instalação original funcionar.

## Restauração

1. Prepare a instalação de destino com sua própria chave mestra, acesso do proprietário e HTTPS. Confira se o domínio é confiável.
2. Entre em **Hub Secrets → Segurança → Restaurar backup portátil**. Selecione o arquivo `hub-portatil-….txt` e informe a senha usada na exportação.
3. O Hub cria uma nova credencial em pausa, mesmo que outra tenha o mesmo nome. Confira ambiente, projeto, validade, limites e provedor antes de ativar.
4. Teste a credencial no destino. Autorize apenas os agentes necessários e emita novas chaves virtuais. Valide as chamadas antes de encerrar a operação na origem.

Cada arquivo inclui um valor secreto e sua configuração básica. As permissões, as chaves virtuais, os históricos e os totais de consumo permanecem na origem. A restauração não revoga acessos antigos nem altera variáveis da Vercel. Não use a cópia como substituta de um backup completo da infraestrutura.

## Proteção e compatibilidade

A senha e o arquivo trafegam por HTTPS até o servidor autenticado. Desative registros de corpos de requisições e respostas. O servidor usa scrypt com parâmetros fixos e um sal aleatório para derivar uma chave de 256 bits. A cifra AES-256-GCM autentica o conteúdo antes da importação. Após a leitura, o segredo é cifrado com a chave mestra de destino. Nenhum valor em claro é enviado de volta ao navegador.

A versão `hub-portable-v1` aceita arquivos de até 95.000 bytes. Arquivos locais, arquivos alterados, versões desconhecidas e senhas incorretas impedem a restauração. Consulte também o [manual do Hub Secrets](./HUB_SECRETS.md).
