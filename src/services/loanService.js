import {
  collection, addDoc, getDocs, doc, updateDoc, getDoc,
  query, where, serverTimestamp, runTransaction,
} from 'firebase/firestore'
import { privateDb } from '@/config/firebasePrivate'
import { BANK_ID } from '@/config/constants'
import { rupeesToPaise } from '@/utils/formatters'

/**
 * Loan types available.
 */
export const LOAN_TYPES = [
  { value: 'personal', label: 'Personal Loan', maxAmount: 500000, interestRate: 12 },
  { value: 'home', label: 'Home Loan', maxAmount: 5000000, interestRate: 8.5 },
  { value: 'vehicle', label: 'Vehicle Loan', maxAmount: 1000000, interestRate: 10 },
  { value: 'education', label: 'Education Loan', maxAmount: 2000000, interestRate: 9 },
  { value: 'business', label: 'Business Loan', maxAmount: 2000000, interestRate: 11 },
]

/**
 * Calculates EMI for a loan.
 * @param {number} principalPaise
 * @param {number} annualRatePercent
 * @param {number} tenureMonths
 * @returns {number} EMI in paise
 */
export function calculateEMI(principalPaise, annualRatePercent, tenureMonths) {
  const P = principalPaise
  const r = annualRatePercent / 12 / 100
  const n = tenureMonths
  if (r === 0) return Math.round(P / n)
  const emi = P * r * Math.pow(1 + r, n) / (Math.pow(1 + r, n) - 1)
  return Math.round(emi)
}

/**
 * Applies for a loan.
 * @param {object} data
 * @param {string} customerId
 * @param {string} accountId
 * @returns {Promise<string>} loanId
 */
export async function applyForLoan(data, customerId, accountId) {
  const { loanType, amountRupees, tenureMonths, purpose } = data

  const loanType_ = LOAN_TYPES.find((l) => l.value === loanType)
  const amountPaise = rupeesToPaise(amountRupees)
  const emiPaise = calculateEMI(amountPaise, loanType_?.interestRate || 12, parseInt(tenureMonths))

  const loanDoc = await addDoc(collection(privateDb, 'loans'), {
    bankId: BANK_ID,
    customerId,
    accountId,
    loanType,
    amount: amountPaise,
    tenureMonths: parseInt(tenureMonths),
    interestRate: loanType_?.interestRate || 12,
    emiAmount: emiPaise,
    purpose: purpose || '',
    status: 'pending', // pending | approved | rejected | active | closed
    disbursedAt: null,
    createdAt: serverTimestamp(),
    paidEMIs: 0,
    remainingAmount: amountPaise,
  })

  return loanDoc.id
}

/**
 * Admin approves or rejects a loan.
 * On approval, credits the loan amount to the customer's account.
 */
export async function reviewLoan(loanId, action, adminNote, adminId) {
  const loanRef = doc(privateDb, 'loans', loanId)
  const loanSnap = await getDoc(loanRef)
  if (!loanSnap.exists()) throw new Error('Loan not found')

  const loan = loanSnap.data()

  await updateDoc(loanRef, {
    status: action === 'approved' ? 'active' : 'rejected',
    adminNote: adminNote || '',
    reviewedBy: adminId,
    disbursedAt: action === 'approved' ? serverTimestamp() : null,
  })

  if (action === 'approved') {
    // Credit loan amount to account
    await runTransaction(privateDb, async (txn) => {
      const accRef = doc(privateDb, 'accounts', loan.accountId)
      const accSnap = await txn.get(accRef)
      if (!accSnap.exists()) throw new Error('Account not found')
      txn.update(accRef, {
        balance: accSnap.data().balance + loan.amount,
        updatedAt: serverTimestamp(),
      })
    })

    // Record disbursement transaction
    await addDoc(collection(privateDb, 'transactions'), {
      transactionId: `LOAN_${loanId}`,
      transferId: `LOAN_${loanId}`,
      type: 'loan_disbursement',
      direction: 'credit',
      fromAccountId: 'BANK_RESERVE',
      toAccountId: loan.accountId,
      fromBankId: BANK_ID,
      toBankId: BANK_ID,
      amount: loan.amount,
      currency: 'INR',
      mode: 'internal',
      status: 'completed',
      remarks: `Loan disbursement — ${loan.loanType}`,
      createdAt: serverTimestamp(),
      completedAt: serverTimestamp(),
      failureReason: null,
    })
  }
}

/**
 * Fetches all loans for this bank.
 */
export async function getAllLoans() {
  const q = query(collection(privateDb, 'loans'), where('bankId', '==', BANK_ID))
  const snap = await getDocs(q)
  const loans = snap.docs.map((d) => ({ loanId: d.id, ...d.data() }))
  return loans.sort((a, b) => (b.createdAt?.toMillis?.() || 0) - (a.createdAt?.toMillis?.() || 0))
}

/**
 * Fetches loans for a specific customer.
 */
export async function getCustomerLoans(customerId) {
  const q = query(
    collection(privateDb, 'loans'),
    where('customerId', '==', customerId),
    where('bankId', '==', BANK_ID)
  )
  const snap = await getDocs(q)
  return snap.docs.map((d) => ({ loanId: d.id, ...d.data() }))
}
