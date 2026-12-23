import { db } from '../_utils/firebase.js';
import { digest, matchesSecret, newLease } from './security.js';
import { OperationsError } from './errors.js';
import type { Transaction } from 'firebase-admin/firestore';

export const root18 = (org: string) => db.collection('operationsSecrets').doc('vault18_' + digest(org));
function denied(): never {
  throw new OperationsError(403, 'reauth_required', 'Confirme novamente sua identidade para abrir o cofre.');
}
export function recent(time: number) {
  if (!Number.isFinite(time) || time * 1000 < Date.now() - 300000 || time * 1000 > Date.now() + 10000) denied();
}
const authRef = (org: string) => root18(org).collection('access').doc('owner');
export async function checkProof(tx: Transaction, org: string, uid: string, time: number, proof: string) {
  recent(time);
  const d = (await tx.get(authRef(org))).data();
  if (d?.id && d.uid === uid && !proof)
    throw new OperationsError(428, 'passkey_required', 'Confirme a chave de acesso do dispositivo.');
  if (
    d?.id &&
    (d.uid !== uid ||
      !(d.until > Date.now()) ||
      d.login !== time ||
      !proof ||
      !matchesSecret(proof, d.hash || ''))
  )
    denied();
}
export async function passkey(
  org: string,
  uid: string,
  time: number,
  body: Record<string, unknown>,
  proof: string,
) {
  recent(time);
  const ref = authRef(org);
  const action = body.action;
  if (action === 'status') return { active: Boolean((await ref.get()).data()?.id) };
  const origin = new URL(process.env.HUB_SECRETS_ORIGIN || 'https://hubcrm.hubsymples.com.br');
  const rpID = origin.hostname;
  const web = await import('@simplewebauthn/server');
  return db.runTransaction(async (tx) => {
    const d = (await tx.get(ref)).data() || {};
    if (d.id && d.uid !== uid) denied();
    if (action === 'remove' && d.id) {
      await checkProof(tx, org, uid, time, proof);
      tx.delete(ref);
      tx.create(root18(org).collection('audit').doc(), {
        at: Date.now(),
        actor: uid,
        action: 'passkey_removed',
      });
      return { active: false };
    }
    const register = !d.id;
    if (action === (register ? 'begin-register' : 'begin-auth')) {
      const options = register
        ? await web.generateRegistrationOptions({
            rpID,
            rpName: 'Hub Secrets',
            userID: Buffer.from(digest(JSON.stringify([org, uid])), 'hex'),
            userName: 'Proprietário do Hub',
            authenticatorSelection: { userVerification: 'required' },
          })
        : await web.generateAuthenticationOptions({
            rpID,
            allowCredentials: [{ id: d.id }],
            userVerification: 'required',
          });
      tx.set(ref, { challenge: options.challenge, expires: Date.now() + 120000, uid, time }, { merge: true });
      return { options };
    }
    if (
      action !== (register ? 'finish-register' : 'finish-auth') ||
      !d.challenge ||
      d.uid !== uid ||
      d.time !== time ||
      !(d.expires > Date.now())
    )
      denied();
    const expected = {
      expectedChallenge: d.challenge,
      expectedOrigin: origin.origin,
      expectedRPID: rpID,
      requireUserVerification: true,
    };
    try {
      if (register) {
        const result = await web.verifyRegistrationResponse({
          ...expected,
          response: body.response as import('@simplewebauthn/server').RegistrationResponseJSON,
        });
        if (!result.verified || !result.registrationInfo) denied();
        const c = result.registrationInfo.credential;
        tx.set(ref, { uid, id: c.id, key: Buffer.from(c.publicKey).toString('base64url'), counter: c.counter });
        tx.create(root18(org).collection('audit').doc(), {
          at: Date.now(),
          actor: uid,
          action: 'passkey_added',
        });
        return { active: true };
      }
      const response = body.response as import('@simplewebauthn/server').AuthenticationResponseJSON;
      if (response.id !== d.id) denied();
      const result = await web.verifyAuthenticationResponse({
        ...expected,
        response,
        credential: {
          id: d.id,
          publicKey: new Uint8Array(Buffer.from(d.key, 'base64url')),
          counter: d.counter,
        },
      });
      if (!result.verified) denied();
      const token = newLease();
      tx.update(ref, {
        challenge: null,
        counter: result.authenticationInfo.newCounter,
        hash: digest(token),
        until: time * 1000 + 300000,
        login: time,
      });
      return { proof: token };
    } catch {
      return denied();
    }
  });
}
