import {
  runTransaction,
  doc,
  addDoc,
  getDoc,
  collection,
  setDoc,
  updateDoc,
  getDocs,
  query,
  where,
  serverTimestamp,
} from 'firebase/firestore'
import { privateDb } from '@/config/firebasePrivate'
import { BANK_ID, TRANSFER_STATUS, TX_DIRECTION, TRANSFER_MODES } from '@/config/constants'
import { generateTransferId } from '@/utils/formatters'
import { hubService } from './hubService'
import { auditService } from './auditService'

/**
 * Executes an internal (same-bank) transfer atomically.
 * Both debit and credit happen in a single Firestore transaction.
 * @param {object} params
 * @returns {Promise<string>} transferId
 */
export async function executeInternalTransfer({
  fromAccountId,
  toAccountId,
  amount, // in paise
  mode,
  staffId,
  remarks,
}) {
  const transferId = generateTransferId()

  await runTransaction(privateDb, async (txn) => {
    const fromRef = doc(privateDb, 'accounts', fromAccountId)
    const toRef = doc(privateDb, 'accounts', toAccountId)

    const [fromSnap, toSnap] = await Promise.all([txn.get(fromRef), txn.get(toRef)])

    if (!fromSnap.exists()) throw new Error('Source account not found')
    if (!toSnap.exists()) throw new Error('Destination account not found')

    const fromData = fromSnap.data()
    const toData = toSnap.data()

    if (fromData.status !== 'active') throw new Error('Source account is not active')
    if (toData.status !== 'active') throw new Error('Destination account is not active')
    if (fromData.balance < amount) throw new Error('Insufficient balance')

    // Debit source
    txn.update(fromRef, {
      balance: fromData.balance - amount,
      updatedAt: serverTimestamp(),
    })

    // Credit destination
    txn.update(toRef, {
      balance: toData.balance + amount,
      updatedAt: serverTimestamp(),
    })

    // Debit transaction record
    const debitRef = doc(privateDb, 'transactions', `${transferId}_debit`)
    txn.set(debitRef, {
      transactionId: `${transferId}_debit`,
      transferId,
      type: 'transfer',
      direction: TX_DIRECTION.DEBIT,
      fromAccountId,
      toAccountId,
      fromBankId: BANK_ID,
      toBankId: BANK_ID,
      amount,
      currency: 'INR',
      mode,
      status: TRANSFER_STATUS.COMPLETED,
      remarks: remarks || '',
      createdAt: serverTimestamp(),
      completedAt: serverTimestamp(),
      failureReason: null,
    })

    // Credit transaction record
    const creditRef = doc(privateDb, 'transactions', `${transferId}_credit`)
    txn.set(creditRef, {
      transactionId: `${transferId}_credit`,
      transferId,
      type: 'transfer',
      direction: TX_DIRECTION.CREDIT,
      fromAccountId,
      toAccountId,
      fromBankId: BANK_ID,
      toBankId: BANK_ID,
      amount,
      currency: 'INR',
      mode,
      status: TRANSFER_STATUS.COMPLETED,
      remarks: remarks || '',
      createdAt: serverTimestamp(),
      completedAt: serverTimestamp(),
      failureReason: null,
    })
  })

  await auditService.log({
    staffId,
    action: 'internal_transfer',
    targetId: transferId,
    targetType: 'transaction',
  })

  return transferId
}

/**
 * Phase 1 of interbank transfer: debit sender, create pending transaction.
 * Hub write happens separately after this succeeds.
 * @param {object} params
 * @returns {Promise<string>} transferId
 */
export async function debitForInterbankTransfer({
  fromAccountId,
  toAccountId,
  toBankId,
  amount, // in paise
  mode,
  staffId,
  remarks,
}) {
  const transferId = generateTransferId()

  await runTransaction(privateDb, async (txn) => {
    const fromRef = doc(privateDb, 'accounts', fromAccountId)
    const fromSnap = await txn.get(fromRef)

    if (!fromSnap.exists()) throw new Error('Source account not found')
    const fromData = fromSnap.data()
    if (fromData.status !== 'active') throw new Error('Source account is not active')
    if (fromData.balance < amount) throw new Error('Insufficient balance')

    txn.update(fromRef, {
      balance: fromData.balance - amount,
      updatedAt: serverTimestamp(),
    })

    const txRef = doc(privateDb, 'transactions', transferId)
    txn.set(txRef, {
      transactionId: transferId,
      transferId,
      type: 'transfer',
      direction: TX_DIRECTION.DEBIT,
      fromAccountId,
      toAccountId,
      fromBankId: BANK_ID,
      toBankId,
      amount,
      currency: 'INR',
      mode,
      status: TRANSFER_STATUS.PENDING,
      remarks: remarks || '',
      createdAt: serverTimestamp(),
      completedAt: null,
      failureReason: null,
    })
  })

  await auditService.log({
    staffId,
    action: 'interbank_transfer_initiated',
    targetId: transferId,
    targetType: 'transaction',
  })

  return transferId
}

/**
 * Updates the status of an interbank outgoing transaction.
 * Called when hub listener reports completion/failure.
 * @param {string} transferId
 * @param {'completed'|'failed'} status
 * @param {string|null} failureReason
 */
export async function updateOutgoingTransactionStatus(transferId, status, failureReason = null) {
  const txRef = doc(privateDb, 'transactions', transferId)
  const txSnap = await getDoc(txRef)
  if (!txSnap.exists()) return

  await updateDoc(txRef, {
    status,
    completedAt: status === TRANSFER_STATUS.COMPLETED ? serverTimestamp() : null,
    failureReason: failureReason || null,
  })

  // If failed, refund the sender
  if (status === TRANSFER_STATUS.FAILED) {
    const txData = txSnap.data()
    await runTransaction(privateDb, async (t) => {
      const accRef = doc(privateDb, 'accounts', txData.fromAccountId)
      const accSnap = await t.get(accRef)
      if (accSnap.exists()) {
        t.update(accRef, {
          balance: accSnap.data().balance + txData.amount,
          updatedAt: serverTimestamp(),
        })
      }
    })
  }
}

/**
 * Processes an incoming interbank transfer.
 * Credits recipient, writes local transaction, idempotent via transferId.
 * @param {object} transfer - Hub transfer document data
 * @returns {Promise<boolean>} true if processed, false if duplicate
 */
export async function processIncomingTransfer(transfer) {
  const { transferId, fromBankId, fromAccountId, toAccountId, amount, currency, mode } = transfer

  // Idempotency check — if transaction already exists, skip
  const existing = await getDoc(doc(privateDb, 'transactions', `${transferId}_incoming`))
  if (existing.exists()) return false

  await runTransaction(privateDb, async (txn) => {
    const toRef = doc(privateDb, 'accounts', toAccountId)
    const toSnap = await txn.get(toRef)

    if (!toSnap.exists()) throw new Error('Destination account not found')
    const toData = toSnap.data()
    if (toData.status !== 'active') throw new Error('Destination account not active')

    // Credit recipient
    txn.update(toRef, {
      balance: toData.balance + amount,
      updatedAt: serverTimestamp(),
    })

    // Write credit transaction using transferId as document ID (idempotency key)
    const creditRef = doc(privateDb, 'transactions', `${transferId}_incoming`)
    txn.set(creditRef, {
      transactionId: `${transferId}_incoming`,
      transferId,
      type: 'transfer',
      direction: TX_DIRECTION.CREDIT,
      fromAccountId,
      toAccountId,
      fromBankId,
      toBankId: BANK_ID,
      amount,
      currency: currency || 'INR',
      mode,
      status: TRANSFER_STATUS.COMPLETED,
      remarks: '',
      createdAt: serverTimestamp(),
      completedAt: serverTimestamp(),
      failureReason: null,
    })
  })

  // Write notification
  await addDoc(collection(privateDb, 'notifications'), {
    type: 'credit',
    message: `Received ${(amount / 100).toLocaleString('en-IN', { style: 'currency', currency: 'INR' })} from ${fromBankId} via ${mode.toUpperCase()}`,
    relatedTxnId: `${transferId}_incoming`,
    isRead: false,
    createdAt: serverTimestamp(),
  })

  return true
}

/**
 * Fetches all transactions for this bank, sorted by createdAt desc.
 * @returns {Promise<Array>}
 */
export async function getAllTransactions() {
  const q = query(
    collection(privateDb, 'transactions'),
    where('fromBankId', '==', BANK_ID)
  )
  const q2 = query(
    collection(privateDb, 'transactions'),
    where('toBankId', '==', BANK_ID)
  )
  const [snap1, snap2] = await Promise.all([getDocs(q), getDocs(q2)])

  const txMap = new Map()
  ;[...snap1.docs, ...snap2.docs].forEach((d) => {
    txMap.set(d.id, { transactionId: d.id, ...d.data() })
  })

  const all = Array.from(txMap.values())
  return all.sort((a, b) => {
    const aTime = a.createdAt?.toMillis?.() || 0
    const bTime = b.createdAt?.toMillis?.() || 0
    return bTime - aTime
  })
}

/**
 * Fetches transactions for a specific account.
 * @param {string} accountId
 * @returns {Promise<Array>}
 */
export async function getAccountTransactions(accountId) {
  const q1 = query(
    collection(privateDb, 'transactions'),
    where('fromAccountId', '==', accountId)
  )
  const q2 = query(
    collection(privateDb, 'transactions'),
    where('toAccountId', '==', accountId)
  )
  const [s1, s2] = await Promise.all([getDocs(q1), getDocs(q2)])

  const txMap = new Map()
  ;[...s1.docs, ...s2.docs].forEach((d) => {
    txMap.set(d.id, { transactionId: d.id, ...d.data() })
  })

  return Array.from(txMap.values()).sort((a, b) => {
    const aTime = a.createdAt?.toMillis?.() || 0
    const bTime = b.createdAt?.toMillis?.() || 0
    return bTime - aTime
  })
}


