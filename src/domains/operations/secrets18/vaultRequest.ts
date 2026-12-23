import { auth } from '@/lib/authClient';

// Firebase updates currentUser's ID token on reauthentication (including MFA).
// Keep that signed auth_time, without a redundant forced refresh for every step.
export async function vaultRequest(
  op: 'secret-auth' | 'secrets' | 'infrastructure',
  body: unknown,
  proof = '',
  signal?: AbortSignal,
) {
  const user = auth.currentUser;
  if (!user) throw new Error('session');
  const token = await user.getIdToken();
  if (user.uid !== auth.currentUser?.uid) throw new Error('session');
  return fetch('/api/system_handler?action=operations&op=' + op, {
    method: 'POST',
    signal,
    redirect: 'error',
    cache: 'no-store',
    headers: {
      'Content-Type': 'application/json',
      Authorization: 'Bearer ' + token,
      ...(proof ? { 'X-Hub-Proof': proof } : {}),
    },
    body: JSON.stringify(body),
  });
}

export function confirmationMessage(cause: unknown, codeStep: boolean) {
  const code = (cause as { code?: string })?.code;
  switch (code) {
    case 'auth/network-request-failed':
      return 'Não foi possível acessar o Firebase. Confira a conexão e tente novamente.';
    case 'auth/too-many-requests':
      return 'O Firebase limitou as tentativas. Aguarde antes de tentar novamente.';
    case 'auth/invalid-verification-code':
      return 'Código inválido. Use o código atual do autenticador.';
    case 'auth/multi-factor-auth-required':
      return 'Sua conta exige um segundo fator. Use o aplicativo autenticador cadastrado.';
    case 'auth/popup-closed-by-user':
    case 'auth/popup-blocked':
      return 'A janela do Google foi fechada ou bloqueada. Permita a abertura e tente novamente.';
    case 'auth/user-mismatch':
      return 'Escolha no Google a mesma conta usada no Hub.';
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/invalid-login-credentials':
      return 'O Firebase recusou a senha desta conta. Use a mesma senha do login no Hub.';
    case 'auth/user-token-expired':
    case 'auth/invalid-user-token':
      return 'Sua sessão expirou. Entre novamente no Hub.';
    default:
      return codeStep
        ? 'Não foi possível validar o código. Recomece a confirmação.'
        : 'O Firebase não concluiu a confirmação. Entre novamente no Hub e tente de novo.';
  }
}
