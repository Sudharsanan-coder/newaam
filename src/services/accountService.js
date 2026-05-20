import {
  collection,
  doc,
  addDoc,
  getDoc,
  getDocs,
  updateDoc,
  query,
  where,
  serverTimestamp,
} from 'firebase/firestore'
import { privateDb } from '@/config/firebasePrivate'
import { BANK_ID, IFSC_CODE, ACCOUNT_TYPES } from '@/config/constants'
import { generateAccountNumber, rupeesToPaise } from '@/utils/formatters'
import { hubService } from './hubService'

const customersRef = () => collection(privateDb, 'customers')
const accountsRef = () => collection(privateDb, 'accounts')

/**
 * Creates a customer + linked account in one operation.
 * Registers the masked account in the hub public_accounts collection.
 * @param {object} data - Form data from createAccountSchema
 * @param {string} staffId - UID of the staff creating the account
 * @returns {Promise<{ customer: object, account: object }>}
 */
export async function createCustomerAndAccount(data, staffId) {
  const {
    fullName, email, phone, pan, aadhaarLast4,
    accountType, initialDeposit,
  } = data

  // 1. Create customer document
  const customerDoc = await addDoc(customersRef(), {
    bankId: BANK_ID,
    fullName,
    email,
    phone,
    pan: pan.toUpperCase(),
    aadhaarLast4,
    status: 'active',
    createdAt: serverTimestamp(),
  })
  const customerId = customerDoc.id

  // 2. Generate unique account number
  const accountNumber = generateAccountNumber()
  const balancePaise = rupeesToPaise(initialDeposit || 0)

  // 3. Create account document
  const accountDoc = await addDoc(accountsRef(), {
    customerId,
    accountNumber,
    accountType: accountType || ACCOUNT_TYPES.SAVINGS,
    bankId: BANK_ID,
    ifscCode: IFSC_CODE,
    balance: balancePaise,
    status: 'active',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  })
  const accountId = accountDoc.id

  // 4. Register masked account in hub public_accounts
  try {
    await hubService.registerPublicAccount({
      accountId,
      bankId: BANK_ID,
      maskedAccountNumber: accountNumber.slice(-4).padStart(accountNumber.length, '•'),
      ifscCode: IFSC_CODE,
    })
  } catch (e) {
    console.warn('Hub registration failed, continuing:', e.message)
  }

  return {
    customer: { customerId, ...data },
    account: { accountId, accountNumber, balance: balancePaise, accountType },
  }
}

/**
 * Fetches all accounts for this bank.
 * @returns {Promise<Array>}
 */
export async function getAllAccounts() {
  const q = query(accountsRef(), where('bankId', '==', BANK_ID))
  const snap = await getDocs(q)
  return snap.docs.map((d) => ({ accountId: d.id, ...d.data() }))
}

/**
 * Fetches a single account by its Firestore document ID.
 * @param {string} accountId
 * @returns {Promise<object|null>}
 */
export async function getAccountById(accountId) {
  const snap = await getDoc(doc(privateDb, 'accounts', accountId))
  if (!snap.exists()) return null
  return { accountId: snap.id, ...snap.data() }
}

/**
 * Fetches an account by its account number string.
 * @param {string} accountNumber
 * @returns {Promise<object|null>}
 */
export async function getAccountByNumber(accountNumber) {
  const q = query(
    accountsRef(),
    where('accountNumber', '==', accountNumber),
    where('bankId', '==', BANK_ID)
  )
  const snap = await getDocs(q)
  if (snap.empty) return null
  const d = snap.docs[0]
  return { accountId: d.id, ...d.data() }
}

/**
 * Fetches a customer by their Firestore document ID.
 * @param {string} customerId
 * @returns {Promise<object|null>}
 */
export async function getCustomerById(customerId) {
  const snap = await getDoc(doc(privateDb, 'customers', customerId))
  if (!snap.exists()) return null
  return { customerId: snap.id, ...snap.data() }
}

/**
 * Fetches all customers for this bank.
 * @returns {Promise<Array>}
 */
export async function getAllCustomers() {
  const q = query(customersRef(), where('bankId', '==', BANK_ID))
  const snap = await getDocs(q)
  return snap.docs.map((d) => ({ customerId: d.id, ...d.data() }))
}

/**
 * Freezes or unfreezes an account.
 * @param {string} accountId
 * @param {'active'|'frozen'} status
 */
export async function updateAccountStatus(accountId, status) {
  await updateDoc(doc(privateDb, 'accounts', accountId), {
    status,
    updatedAt: serverTimestamp(),
  })
}

/**
 * Returns accounts with their associated customer names.
 * @returns {Promise<Array>}
 */
export async function getAccountsWithCustomers() {
  const accounts = await getAllAccounts()
  const customers = await getAllCustomers()
  const customerMap = Object.fromEntries(customers.map((c) => [c.customerId, c]))

  return accounts.map((acct) => ({
    ...acct,
    customer: customerMap[acct.customerId] || null,
  }))
}
