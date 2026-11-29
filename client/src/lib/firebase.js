import { initializeApp } from 'firebase/app'
import { initializeFirestore, doc } from 'firebase/firestore'

export const app = initializeApp({
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
})

// venue and mobile networks sometimes block WebSockets: let Firebase switch to long polling by itself
export const db = initializeFirestore(app, { experimentalAutoDetectLongPolling: true })

// the one record everything depends on: site/status → { launched: true | false }
export const statusRef = doc(db, 'site', 'status')