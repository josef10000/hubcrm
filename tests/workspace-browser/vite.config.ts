import { defineConfig } from 'vite';
import applicationConfig from '../../vite.config';
import { authEmulator, firestoreEmulator, workspaceProjectId } from './environment';

export default defineConfig(env => {
  const base = applicationConfig(env);
  return {
    ...base,
    plugins: [
      ...(base.plugins ?? []),
      {
        name: 'workspace-local-firebase',
        enforce: 'pre',
        transform(_source, id) {
          if (id.endsWith('/src/lib/authClient.ts')) return "export {app,auth,googleProvider,isFirebaseConfigured} from './firebase';";
          if (!id.endsWith('/src/lib/firebase.ts')) return;

          return `
import { initializeApp } from 'firebase/app';
import { connectAuthEmulator, getAuth, GoogleAuthProvider } from 'firebase/auth';
import { connectFirestoreEmulator, getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';

export const isFirebaseConfigured = true;
export const app = initializeApp({
  apiKey: 'demo-key',
  projectId: ${JSON.stringify(workspaceProjectId)},
  storageBucket: ${JSON.stringify(workspaceProjectId + '.appspot.com')},
});
export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);
export const googleProvider = new GoogleAuthProvider();
connectAuthEmulator(auth, ${JSON.stringify(authEmulator.origin)}, { disableWarnings: true });
connectFirestoreEmulator(db, ${JSON.stringify(firestoreEmulator.hostname)}, ${Number(firestoreEmulator.port)});
`;
        },
      },
    ],
  };
});
