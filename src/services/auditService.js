import { collection, addDoc, getDocs, query, where, serverTimestamp } from 'firebase/firestore'
import { privateDb } from '@/config/firebasePrivate'
import { BANK_ID } from '@/config/constants'

/**
 * Writes an audit log entry. Append-only — never updated or deleted.
 * @param {object} params
 * @param {string} params.staffId
 * @param {string} params.action
 * @param {string} params.targetId
 * @param {string} params.targetType
 */
export async function log({ staffId, action, targetId, targetType }) {
  await addDoc(collection(privateDb, 'audit_logs'), {
    staffId,
    action,
    targetId,
    targetType,
    bankId: BANK_ID,
    createdAt: serverTimestamp(),
  })
}

/**
 * Fetches all audit logs for this bank, sorted by date desc.
 * @returns {Promise<Array>}
 */
export async function getAuditLogs() {
  const q = query(
    collection(privateDb, 'audit_logs'),
    where('bankId', '==', BANK_ID)
  )
  const snap = await getDocs(q)
  const logs = snap.docs.map((d) => ({ logId: d.id, ...d.data() }))
  return logs.sort((a, b) => {
    const aTime = a.createdAt?.toMillis?.() || 0
    const bTime = b.createdAt?.toMillis?.() || 0
    return bTime - aTime
  })
}

export const auditService = { log, getAuditLogs }
