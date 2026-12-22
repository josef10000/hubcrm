/// <reference types="vite/client" />
import { initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider } from "firebase/auth";
import firebaseConfig from '../../firebase-applet-config.json';

export const isFirebaseConfigured = !!firebaseConfig.apiKey && firebaseConfig.apiKey !== "SUA_API_KEY_AQUI";

if (!isFirebaseConfigured) {
  console.error("Firebase API Key is missing or using placeholder. Please update firebase-applet-config.json.");
}

// Initialize Firebase only if configured, otherwise export nulls/placeholders
export const app = isFirebaseConfigured ? initializeApp(firebaseConfig) : null;
export const auth = app ? getAuth(app) : ({} as any);

export const googleProvider = new GoogleAuthProvider();
