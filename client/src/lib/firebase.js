import { getApp, getApps, initializeApp } from 'firebase/app'
import { connectAuthEmulator, getAuth } from 'firebase/auth'
import { connectFirestoreEmulator, getFirestore } from 'firebase/firestore'

const firebaseConfig = {
  apiKey: 'AIzaSyA6xlpS1JB9BQvoK8b0a3oDQsUsIcrzHaA',
  authDomain: 'iclub-uwu.firebaseapp.com',
  projectId: 'iclub-uwu',
  storageBucket: 'iclub-uwu.firebasestorage.app',
  messagingSenderId: '637892676464',
  appId: '1:637892676464:web:3b964f6ad56443167dddb5',
  measurementId: 'G-6QLSWCZ1VB',
}

export const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig)
export const auth = getAuth(app)
export const db = getFirestore(app)

const useEmulator =
  (import.meta.env?.DEV && import.meta.env?.VITE_USE_FIREBASE_EMULATOR === 'true') ||
  globalThis.process?.env?.VITE_USE_FIREBASE_EMULATOR === 'true'

if (useEmulator && !globalThis.__iclubEmulatorsConnected) {
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true })
  connectFirestoreEmulator(db, '127.0.0.1', 8080)
  globalThis.__iclubEmulatorsConnected = true
}
