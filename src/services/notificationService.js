import {
  collection,
  query,
  where,
  onSnapshot,
  updateDoc,
  doc,
  getDocs,
  writeBatch,
  serverTimestamp,
  orderBy,
} from 'firebase/firestore'
import { privateDb } from '@/config/firebasePrivate'

/**
 * Subscribes to real-time notifications for this bank.
 * @param {function} onChange - Called with array of notifications
 * @returns {function} Unsubscribe function
 */
export function listenNotifications(onChange) {
  const q = query(
    collection(privateDb, 'notifications'),
    where('isRead', '==', false)
  )
  return onSnapshot(q, (snap) => {
    const notifications = snap.docs.map((d) => ({ notifId: d.id, ...d.data() }))
    notifications.sort((a, b) => {
      const aTime = a.createdAt?.toMillis?.() || 0
      const bTime = b.createdAt?.toMillis?.() || 0
      return bTime - aTime
    })
    onChange(notifications)
  })
}

/**
 * Fetches all notifications (read and unread) sorted by date.
 * @returns {Promise<Array>}
 */
export async function getAllNotifications() {
  const snap = await getDocs(collection(privateDb, 'notifications'))
  const all = snap.docs.map((d) => ({ notifId: d.id, ...d.data() }))
  return all.sort((a, b) => {
    const aTime = a.createdAt?.toMillis?.() || 0
    const bTime = b.createdAt?.toMillis?.() || 0
    return bTime - aTime
  })
}

/**
 * Marks all unread notifications as read.
 */
export async function markAllAsRead() {
  const q = query(collection(privateDb, 'notifications'), where('isRead', '==', false))
  const snap = await getDocs(q)
  const batch = writeBatch(privateDb)
  snap.docs.forEach((d) => {
    batch.update(d.ref, { isRead: true })
  })
  await batch.commit()
}

/**
 * Marks a single notification as read.
 * @param {string} notifId
 */
export async function markAsRead(notifId) {
  await updateDoc(doc(privateDb, 'notifications', notifId), { isRead: true })
}
