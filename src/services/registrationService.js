import {
  collection, addDoc, getDocs, doc, updateDoc,
  query, where, serverTimestamp, getDoc,
} from 'firebase/firestore'
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage'
import { privateDb, privateStorage } from '@/config/firebasePrivate'
import { BANK_ID, IFSC_CODE } from '@/config/constants'
import { generateAccountNumber, rupeesToPaise } from '@/utils/formatters'

/**
 * Submits a new customer registration request.
 * Status starts as 'pending' — admin must approve.
 * @param {object} data - Form data
 * @param {File[]} documents - Uploaded document files
 * @returns {Promise<string>} registrationId
 */
export async function submitRegistration(data, documents = []) {
  const { fullName, email, phone, pan, aadhaarLast4, accountType, address, dob } = data

  // Upload documents to Firebase Storage
  const docUrls = []
  for (const file of documents) {
    const storageRef = ref(privateStorage, `registrations/${Date.now()}_${file.name}`)
    await uploadBytes(storageRef, file)
    const url = await getDownloadURL(storageRef)
    docUrls.push({ name: file.name, url })
  }

  const regDoc = await addDoc(collection(privateDb, 'registrations'), {
    bankId: BANK_ID,
    fullName,
    email,
    phone,
    pan: pan.toUpperCase(),
    aadhaarLast4,
    accountType: accountType || 'savings',
    address: address || '',
    dob: dob || '',
    documents: docUrls,
    initialDeposit: rupeesToPaise(1000), // Fixed INR 1000 initial balance
    status: 'pending', // pending | approved | hold | rejected
    adminNote: '',
    createdAt: serverTimestamp(),
    reviewedAt: null,
  })

  return regDoc.id
}

/**
 * Fetches all registration requests for this bank.
 * @param {'pending'|'approved'|'hold'|'rejected'|'all'} statusFilter
 * @returns {Promise<Array>}
 */
export async function getRegistrations(statusFilter = 'all') {
  let q
  if (statusFilter === 'all') {
    q = query(collection(privateDb, 'registrations'), where('bankId', '==', BANK_ID))
  } else {
    q = query(
      collection(privateDb, 'registrations'),
      where('bankId', '==', BANK_ID),
      where('status', '==', statusFilter)
    )
  }
  const snap = await getDocs(q)
  const regs = snap.docs.map((d) => ({ regId: d.id, ...d.data() }))
  return regs.sort((a, b) => (b.createdAt?.toMillis?.() || 0) - (a.createdAt?.toMillis?.() || 0))
}

/**
 * Admin reviews a registration: approve, hold, or reject.
 * On approval, creates the customer and account automatically.
 * @param {string} regId
 * @param {'approved'|'hold'|'rejected'} action
 * @param {string} adminNote
 * @param {string} adminId
 * @returns {Promise<{ accountNumber?: string }>}
 */
export async function reviewRegistration(regId, action, adminNote, adminId) {
  const regRef = doc(privateDb, 'registrations', regId)
  const regSnap = await getDoc(regRef)
  if (!regSnap.exists()) throw new Error('Registration not found')

  const reg = regSnap.data()

  await updateDoc(regRef, {
    status: action,
    adminNote: adminNote || '',
    reviewedBy: adminId,
    reviewedAt: serverTimestamp(),
  })

  let accountNumber = null

  if (action === 'approved') {
    // Create customer document
    const custDoc = await addDoc(collection(privateDb, 'customers'), {
      bankId: BANK_ID,
      fullName: reg.fullName,
      email: reg.email,
      phone: reg.phone,
      pan: reg.pan,
      aadhaarLast4: reg.aadhaarLast4,
      address: reg.address,
      dob: reg.dob,
      status: 'active',
      createdAt: serverTimestamp(),
    })

    // Create account document
    accountNumber = generateAccountNumber()
    await addDoc(collection(privateDb, 'accounts'), {
      customerId: custDoc.id,
      accountNumber,
      accountType: reg.accountType,
      bankId: BANK_ID,
      ifscCode: IFSC_CODE,
      balance: reg.initialDeposit || rupeesToPaise(1000),
      status: 'active',
      transferLimit: rupeesToPaise(50000), // default 50k limit
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    })

    // Link account number back to registration
    await updateDoc(regRef, { accountNumber })
  }

  return { accountNumber }
}
