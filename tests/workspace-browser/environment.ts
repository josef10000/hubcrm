export const workspaceProjectId = 'demo-hub-workspace';

function loopbackHost(value: string | undefined, defaultPort: number) {
  const address = value || `127.0.0.1:${defaultPort}`;
  const parsed = new URL(`http://${address}`);
  if (!['127.0.0.1', 'localhost', '[::1]'].includes(parsed.hostname) || !parsed.port || parsed.pathname !== '/') {
    throw new Error('O teste do workspace requer emuladores locais do Firebase.');
  }
  return parsed;
}

export const authEmulator = loopbackHost(process.env.FIREBASE_AUTH_EMULATOR_HOST, 9099);
export const firestoreEmulator = loopbackHost(process.env.FIRESTORE_EMULATOR_HOST, 8080);
