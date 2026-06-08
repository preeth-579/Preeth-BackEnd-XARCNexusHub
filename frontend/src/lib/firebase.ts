// Firebase Client SDK — XARC Nexus Hub
// ─────────────────────────────────────────────────────────────────────────────
// SETUP: Replace the placeholder values below with your real Firebase project
// config found at: Firebase Console → Project Settings → General → Your apps
// → SDK setup and configuration → Config
// ─────────────────────────────────────────────────────────────────────────────

import { initializeApp, getApps } from 'firebase/app';
import { getAuth } from 'firebase/auth';

const firebaseConfig = {
  apiKey:            import.meta.env.VITE_FIREBASE_API_KEY            ?? 'PLACEHOLDER_API_KEY',
  authDomain:        import.meta.env.VITE_FIREBASE_AUTH_DOMAIN        ?? 'PLACEHOLDER.firebaseapp.com',
  projectId:         import.meta.env.VITE_FIREBASE_PROJECT_ID         ?? 'PLACEHOLDER_PROJECT_ID',
  storageBucket:     import.meta.env.VITE_FIREBASE_STORAGE_BUCKET     ?? 'PLACEHOLDER.appspot.com',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID ?? 'PLACEHOLDER_SENDER_ID',
  appId:             import.meta.env.VITE_FIREBASE_APP_ID             ?? 'PLACEHOLDER_APP_ID',
};

// Prevent re-initialization on hot reloads
const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];

export const auth = getAuth(app);
export default app;
