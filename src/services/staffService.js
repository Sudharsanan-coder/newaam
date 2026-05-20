import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
} from 'firebase/auth'
import {
  doc,
  setDoc,
  getDoc,
  getDocs,
  updateDoc,
  collection,
  query,
  where,
  serverTimestamp,
} from 'firebase/firestore'
import { privateAuth, privateDb } from '@/config/firebasePrivate'
import { BANK_ID } from '@/config/constants'

/**
 * Fetches the staff document for a given UID.
 * @param {string} uid
 * @returns {Promise<object|null>}
 */
export async function getStaffByUid(uid) {
  const snap = await getDoc(doc(privateDb, 'staff', uid))
  if (!snap.exists()) return null
  return { uid: snap.id, ...snap.data() }
}

/**
 * Creates a new staff member: Firebase Auth user + Firestore staff doc.
 * @param {object} params
 * @returns {Promise<string>} uid
 */
export async function createStaff({ name, email, password, role }) {
  const credential = await createUserWithEmailAndPassword(privateAuth, email, password)
  const uid = credential.user.uid

  await setDoc(doc(privateDb, 'staff', uid), {
    uid,
    name,
    email,
    role,
    bankId: BANK_ID,
    isActive: true,
    createdAt: serverTimestamp(),
  })

  return uid
}

/**
 * Fetches all staff for this bank.
 * @returns {Promise<Array>}
 */
export async function getAllStaff() {
  const q = query(
    collection(privateDb, 'staff'),
    where('bankId', '==', BANK_ID)
  )
  const snap = await getDocs(q)
  return snap.docs.map((d) => ({ uid: d.id, ...d.data() }))
}

/**
 * Toggles the isActive status of a staff member.
 * @param {string} uid
 * @param {boolean} isActive
 */
export async function toggleStaffActive(uid, isActive) {
  await updateDoc(doc(privateDb, 'staff', uid), { isActive })
}

/**
 * Gets total count of accounts for this bank.
 * @returns {Promise<number>}
 */
export async function getSystemStats() {
  const [accountsSnap, customersSnap, txSnap] = await Promise.all([
    getDocs(query(collection(privateDb, 'accounts'), where('bankId', '==', BANK_ID))),
    getDocs(query(collection(privateDb, 'customers'), where('bankId', '==', BANK_ID))),
    getDocs(query(collection(privateDb, 'transactions'), where('fromBankId', '==', BANK_ID))),
  ])
  return {
    totalAccounts: accountsSnap.size,
    totalCustomers: customersSnap.size,
    totalTransactions: txSnap.size,
  }
}
