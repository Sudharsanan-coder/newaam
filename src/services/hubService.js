import {
  collection,
  doc,
  setDoc,
  updateDoc,
  onSnapshot,
  query,
  where,
  getDocs,
  serverTimestamp,
  Timestamp,
} from 'firebase/firestore'
import { hubDb } from '@/config/firebaseHub'
import { BANK_ID, BANK_NAME, IFSC_CODE, TRANSFER_STATUS } from '@/config/constants'

const transfersRef = () => collection(hubDb, 'interbank_transfers')
const publicAccountsRef = () => collection(hubDb, 'public_accounts')
const banksRef = () => collection(hubDb, 'banks')

/**
 * Writes an interbank transfer document to the hub.
 * Only routing data — no balances, no PII.
 * @param {object} transfer
 * @returns {Promise<void>}
 */
export async function writeHubTransfer(transfer) {
  const { transferId, fromBankId, toBankId, fromAccountId, toAccountId, amount, currency, mode } = transfer
  await setDoc(doc(hubDb, 'interbank_transfers', transferId), {
    transferId,
    fromBankId,
    toBankId,
    fromAccountId,
    toAccountId,
    amount, // in paise
    currency: currency || 'INR',
    mode,
    status: TRANSFER_STATUS.PENDING,
    createdAt: serverTimestamp(),
    completedAt: null,
    failureReason: null,
  })
}

/**
 * Updates the status of a hub transfer document.
 * Only the receiving bank (toBankId) should call this.
 * @param {string} transferId
 * @param {'completed'|'failed'} status
 * @param {string|null} failureReason
 */
export async function updateHubTransferStatus(transferId, status, failureReason = null) {
  const update = {
    status,
    completedAt: status === TRANSFER_STATUS.COMPLETED ? serverTimestamp() : null,
    failureReason: failureReason || null,
  }
  await updateDoc(doc(hubDb, 'interbank_transfers', transferId), update)
}

/**
 * Subscribes to pending incoming transfers for this bank.
 * Fires callback for each new/changed document.
 * @param {function} onTransfer - Called with transfer data
 * @returns {function} Unsubscribe function
 */
export function listenIncomingTransfers(onTransfer) {
  const q = query(
    transfersRef(),
    where('toBankId', '==', BANK_ID),
    where('status', '==', TRANSFER_STATUS.PENDING)
  )
  return onSnapshot(q, (snap) => {
    snap.docChanges().forEach((change) => {
      if (change.type === 'added' || change.type === 'modified') {
        onTransfer({ transferId: change.doc.id, ...change.doc.data() })
      }
    })
  })
}

/**
 * Subscribes to status updates on transfers this bank originated.
 * @param {string} transferId - Specific transfer to watch
 * @param {function} onUpdate - Called with updated data
 * @returns {function} Unsubscribe function
 */
export function listenTransferStatus(transferId, onUpdate) {
  return onSnapshot(doc(hubDb, 'interbank_transfers', transferId), (snap) => {
    if (snap.exists()) {
      onUpdate({ transferId: snap.id, ...snap.data() })
    }
  })
}

/**
 * Fetches all active banks from the hub registry.
 * @returns {Promise<Array>}
 */
export async function getHubBanks() {
  const snap = await getDocs(query(banksRef(), where('isActive', '==', true)))
  return snap.docs.map((d) => ({ bankId: d.id, ...d.data() }))
}

/**
 * Verifies if an account exists in the hub's public_accounts registry.
 * @param {string} accountId
 * @returns {Promise<object|null>}
 */
export async function getPublicAccount(accountId) {
  const snap = await getDocs(
    query(publicAccountsRef(), where('accountId', '==', accountId))
  )
  if (snap.empty) return null
  return snap.docs[0].data()
}

/**
 * Registers a masked account in the hub's public_accounts for routing.
 * @param {object} account
 */
export async function registerPublicAccount(account) {
  const { accountId, bankId, maskedAccountNumber, ifscCode } = account
  await setDoc(doc(hubDb, 'public_accounts', accountId), {
    accountId,
    bankId,
    maskedAccountNumber,
    ifscCode,
    isActive: true,
  })
}

/**
 * Syncs this bank's identity to the hub banks registry.
 * Called from Admin Dashboard.
 */
export async function syncBankToHub() {
  await setDoc(doc(hubDb, 'banks', BANK_ID), {
    bankId: BANK_ID,
    bankName: BANK_NAME,
    ifscPrefix: IFSC_CODE.slice(0, 4),
    isActive: true,
  })
}

export const hubService = {
  writeHubTransfer,
  updateHubTransferStatus,
  listenIncomingTransfers,
  listenTransferStatus,
  getHubBanks,
  getPublicAccount,
  registerPublicAccount,
  syncBankToHub,
}
