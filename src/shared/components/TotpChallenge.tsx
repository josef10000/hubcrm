import {
  getMultiFactorResolver,
  TotpMultiFactorGenerator,
  type MultiFactorError,
  type MultiFactorResolver,
} from 'firebase/auth';
import { auth } from '@/lib/authClient';
export type Challenge = { resolver: MultiFactorResolver; factor: string };
export function challengeFor(error: unknown): Challenge | null {
  if ((error as MultiFactorError)?.code !== 'auth/multi-factor-auth-required') return null;
  const resolver = getMultiFactorResolver(auth, error as MultiFactorError);
  const hint = resolver.hints.find((f) => f.factorId === TotpMultiFactorGenerator.FACTOR_ID);
  return hint ? { resolver, factor: hint.uid } : null;
}
export function finishChallenge(challenge: Challenge, form: HTMLFormElement) {
  const code = String(new FormData(form).get('totp') || '');
  form.reset();
  return challenge.resolver.resolveSignIn(TotpMultiFactorGenerator.assertionForSignIn(challenge.factor, code));
}
export function TotpInput() {
  return (
    <label className="block text-sm">
      Código do aplicativo autenticador
      <input
        autoFocus
        required
        name="totp"
        autoComplete="one-time-code"
        inputMode="numeric"
        type="text"
        pattern="[0-9]{6}"
        maxLength={6}
        className="mt-2 block w-full rounded-xl p-3 tracking-widest"
      />
    </label>
  );
}
