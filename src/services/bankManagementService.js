import {
  collection, addDoc, getDocs, doc, updateDoc, setDoc,
  query, where, serverTimestamp, getDoc,
} from 'firebase/firestore'
import { privateDb } from '@/config/firebasePrivate'
import { BANK_ID } from '@/config/constants'
import { rupeesToPaise } from '@/utils/formatters'

/**
 * Fetches or creates this bank's profile from the banks collection.
 */
export async function getBankProfile() {
  const snap = await getDocs(
    query(collection(privateDb, 'bank_profile'), where('bankId', '==', BANK_ID))
  )
  if (snap.empty) return null
  return { id: snap.docs[0].id, ...snap.docs[0].data() }
}

/**
 * Updates this bank's profile details.
 */
export async function updateBankProfile(data) {
  const existing = await getBankProfile()
  if (existing) {
    await updateDoc(doc(privateDb, 'bank_profile', existing.id), {
      ...data,
      updatedAt: serverTimestamp(),
    })
  } else {
    await addDoc(collection(privateDb, 'bank_profile'), {
      bankId: BANK_ID,
      ...data,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    })
  }
}

/**
 * Sets the transfer limit for a specific account.
 * @param {string} accountId
 * @param {number} limitRupees
 */
export async function setTransferLimit(accountId, limitRupees) {
  const limitPaise = rupeesToPaise(limitRupees)
  await updateDoc(doc(privateDb, 'accounts', accountId), {
    transferLimit: limitPaise,
    updatedAt: serverTimestamp(),
  })
}

/**
 * Fetches all other banks from the common banks table.
 */
export async function getOtherBanks() {
  const snap = await getDocs(collection(privateDb, 'other_banks'))
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }))
}

/**
 * Adds or updates an external bank record (IFSC, address, etc.)
 */
export async function upsertOtherBank(bankData) {
  const { id, ...data } = bankData
  if (id) {
    await updateDoc(doc(privateDb, 'other_banks', id), {
      ...data,
      updatedAt: serverTimestamp(),
    })
  } else {
    await addDoc(collection(privateDb, 'other_banks'), {
      ...data,
      addedBy: BANK_ID,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    })
  }
}

/**
 * Deletes an external bank record.
 */
export async function deleteOtherBank(id) {
  const { deleteDoc } = await import('firebase/firestore')
  await deleteDoc(doc(privateDb, 'other_banks', id))
}
