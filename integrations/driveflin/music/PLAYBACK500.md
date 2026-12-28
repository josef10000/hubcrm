# Reprodução 500

Em Som, abra Reprodução em segundo plano. A reserva em memória é descartável e não substitui downloads. Os novos downloads têm renovação de 30 dias. Para renovar, abra a biblioteca offline no perfil de origem com conexão. A opção de privacidade limita os metadados enviados à Media Session. O sistema controla a exibição efetiva.

## Aceite em aparelho físico
Testar Safari e PWA no iPhone, Chrome e PWA no Android, com uma fila de arquivos autorizados.
- Bloquear por 30 minutos e confirmar pelo menos duas trocas automáticas. Conferir título, capa, posição e comandos do fone.
- Alternar Wi-Fi e dados. Pausar enquanto desconectado. Reconectar e confirmar silêncio até o usuário tocar em reproduzir.
- Receber chamada, retirar o fone e testar Bluetooth do carro. Confirmar que uma pausa explícita é respeitada.
- Ativar privacidade e temporizador, bloquear e verificar controles e término. Registrar versão do sistema e estado da economia de bateria.

## Integração nativa futura
No Capacitor, usar um único proprietário de áudio. Substituir a saída web por uma sessão Media3 no Android ou AVAudioSession no iOS. Encaminhar pausa e perda de saída a pause500, retomada autorizada a resume500 e fim de faixa a next(true). Invalidar callbacks antigos pelo serial. Respeitar privacidade e não persistir URLs autenticadas. Nenhum serviço nativo está incluído no PWA.
