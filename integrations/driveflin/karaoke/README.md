# Symples Karaokê 200

O Music abre o Worker independente em https://symples-karaoke.hubsymples.workers.dev/. A criação de salas é pública. Quem tem o código pode entrar até o fechamento das entradas. O anfitrião deve guardar o PIN da TV e manter a aba ou o endereço da sala no mesmo navegador. As credenciais de retorno ficam no armazenamento local. Remover alguém invalida sua sessão mas não impede nova entrada com outro nome se a sala estiver aberta.

Abra /palco em outro navegador e informe o código e o PIN descartável. Clique em Ativar som. A reprodução pode exigir outro toque conforme o navegador. Para uma TV sem navegador compatível, use HDMI. A reprodução depende da incorporação permitida pelo YouTube. Cada participante fornece links autorizados. Sem cópia de áudio e sem acesso à biblioteca privada.

## Operação

Um Durable Object SQLite por sala centraliza autorização, fila e votos. O WebSocket distribui o estado, com consulta periódica durante falhas. Limites configuráveis até 50 pessoas, 5 pedidos por pessoa e 80 pedidos totais. Histórico das últimas 100 apresentações. Expiração em 12 horas. Favoritos locais independem da sala. O encerramento apaga o estado da sala. Exporte antes de encerrar.

A nota é a média das maiores reações por espectador por intervalo de 15 segundos, multiplicada por 20. Ausência de votos deixa a apresentação sem nota. Em dueto vale a equipe de quem pediu. O modo alternado considera o solicitante e o histórico recente. O anfitrião pode selecionar uma faixa liberada diretamente.

Firebase Realtime Database seria uma alternativa com regras de acesso, autenticação de convidados e lógica confiável para validar pontuações. A escolha de Durable Objects aproveita a conta existente e mantém as decisões de cada sala em um único processo lógico. Reavaliar com métricas de uso. Conexões, mensagens, consultas de contingência e gravações consomem cotas. Não há garantia de gratuidade sob carga.

## Validação

Com Wrangler e Playwright instalados e Chromium em /usr/bin/chromium, execute wrangler dev --local --port 8810 e depois node rules.mjs e node test.mjs. STAGE_URL seleciona uma implantação de teste. As suítes criam e encerram salas próprias. O teste de interface substitui a API do player e as imagens externas. Validar em hardware separado o som, as políticas de reprodução automática e a conexão HDMI. qr.txt reproduz a biblioteca local de cinema/qr.min.js sob qr.LICENSE.
