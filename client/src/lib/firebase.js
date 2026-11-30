import { initializeApp } from 'firebase/app'
import { initializeFirestore, doc } from 'firebase/firestore'
import { getAnalytics, isSupported } from 'firebase/analytics'

export const app = initializeApp({
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: "iclub-5af1e.firebasestorage.app",
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
  measurementId: "G-DSJ47RK0MP",
})

// let Firebase fall back to long polling on networks that block WebSockets
export const db = initializeFirestore(app, {
  experimentalForceLongPolling: true,
  useFetchStreams: false,
})

// the one record everything depends on: site/status → { launched: true | false }
export const statusRef = doc(db, 'site', 'status')

// analytics only where supported (it fails on localhost with blockers)
isSupported().then((ok) => { if (ok) getAnalytics(app) })