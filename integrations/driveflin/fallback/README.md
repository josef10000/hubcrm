# Continuidade do Hub

Os projetos hubcrm e escala mantêm os aliases hubsymples-central.vercel.app e hubsymples-ominihub.vercel.app. Os projetos hubsymples-filmes e hubsymples-music usam as regras dos arquivos *.vercel.json como vercel.json. O Worker symples-media-access usa access.mjs com o vínculo SERVICE apontando para hub-media-pilot. A URL original enviada ao vínculo é interna e dispensa DNS. O D1 e o Drive continuam os mesmos.

Em cada origem autorize o dispositivo novamente. No Hub temporário use Mídia → Autorizar mídia neste navegador. O proxy aceita somente operações de mídia e encaminha apenas o cookie de mídia. Dados locais, instalações e passkeys pertencem à origem onde foram criados.

## Retorno após renovar

1. Confirme a delegação no Registro.br, DNS e TLS para hubcrm, ominihub, filmes e music. Teste os quatro sem redirecionamentos. Não aponte um endereço vencido a um novo titular.
2. Valide as origens no Firebase e os retornos OAuth no Google. Mantenha as URLs de retorno registradas enquanto houver sessões antigas. O cofre continua preso à origem de registro da passkey.
3. Abra os endereços originais. Os links entre produtos voltam automaticamente conforme a origem. Os aliases podem coexistir. A opção MUSIC_BATCH_ORIGIN do Worker aceita https://music.hubsymples.com.br após testar /batch54. Enquanto usar o padrão, mantenha a alternativa Vercel.
4. Faça login, teste QR, reprodução, sincronização e caixa de entrada. Confira R2, remetentes de e-mail e webhooks externos separadamente.
5. Só remova os aliases após migrar serviços agendados e instalações PWA.

Rollback do código nos dois repositórios pela tag pre-domain-recovery-153. O proxy tem versionamento independente na Cloudflare. Restaure a versão anterior do proxy e do Worker junto com os projetos na Vercel se precisar desfazer a mudança.

Integrações externas usam HUB_FROM_EMAIL e HUB_REPLY_TO_EMAIL para um remetente verificado no Resend, VITE_SAAS_WEBHOOK_URL para o Tracker, R2_PUBLIC_DOMAIN para os arquivos públicos e HUB_SECRETS_ORIGIN para a origem da chave de acesso. Não redirecione tokens para domínios de terceiros. Sem URL configurada, a sincronização do Tracker no alias temporário informa a pendência e mantém o cliente salvo.
