import { app } from './authClient';
export { app, auth, googleProvider, isFirebaseConfigured } from './authClient';
import { 
  initializeFirestore, 
  persistentLocalCache, 
  persistentMultipleTabManager 
} from "firebase/firestore";
import { getStorage } from "firebase/storage";

// Configuração moderna de persistência (v10.x+)
export const db = app ? initializeFirestore(app, {
  localCache: persistentLocalCache({
    tabManager: persistentMultipleTabManager()
  })
}) : ({} as any);

export const storage = app ? getStorage(app) : ({} as any);

if (app && storage) {
  // Limita as tentativas de upload para 10 segundos, evitando "carregamento infinito" por erro de CORS/Rede
  storage.maxUploadRetryTime = 10000; 
}
