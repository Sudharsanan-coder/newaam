import { initializeApp, getApps, getApp } from 'firebase/app'
import { getAuth } from 'firebase/auth'
import { getFirestore } from 'firebase/firestore'

const hubConfig = {
  apiKey: import.meta.env.VITE_HUB_API_KEY,
  authDomain: import.meta.env.VITE_HUB_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_HUB_PROJECT_ID,
  storageBucket: import.meta.env.VITE_HUB_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_HUB_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_HUB_APP_ID,
}

/**
 * Named "hub" Firebase app — shared across ALL banks.
 * Used only for interbank transfer routing. Never stores PII or balances.
 */
const hubApp = getApps().find((a) => a.name === 'hub')
  ? getApp('hub')
  : initializeApp(hubConfig, 'hub')

export const hubAuth = getAuth(hubApp)
export const hubDb = getFirestore(hubApp)

export default hubApp
