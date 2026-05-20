/**
 * Converts paise (integer) to rupees formatted string.
 * @param {number} paise - Amount in paise
 * @returns {string} Formatted rupee string e.g. "₹1,000.50"
 */
export function formatCurrency(paise) {
  if (paise === null || paise === undefined) return '₹0.00'
  const rupees = paise / 100
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
  }).format(rupees)
}

/**
 * Converts rupees (float string or number) to paise integer.
 * @param {string|number} rupees
 * @returns {number} paise
 */
export function rupeesToPaise(rupees) {
  return Math.round(parseFloat(rupees) * 100)
}

/**
 * Converts paise to rupees as a number.
 * @param {number} paise
 * @returns {number}
 */
export function paiseToRupees(paise) {
  return paise / 100
}

/**
 * Masks an account number showing only the last 4 digits.
 * @param {string} accountNumber
 * @returns {string} e.g. "•••• •••• 4567"
 */
export function maskAccountNumber(accountNumber) {
  if (!accountNumber) return '—'
  const last4 = accountNumber.slice(-4)
  return `•••• •••• ${last4}`
}

/**
 * Formats a Firestore Timestamp or JS Date to a readable date string.
 * @param {import('firebase/firestore').Timestamp|Date|null} timestamp
 * @returns {string}
 */
export function formatDate(timestamp) {
  if (!timestamp) return '—'
  const date = timestamp?.toDate ? timestamp.toDate() : new Date(timestamp)
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date)
}

/**
 * Formats a Firestore Timestamp or JS Date to date + time string.
 * @param {import('firebase/firestore').Timestamp|Date|null} timestamp
 * @returns {string}
 */
export function formatDateTime(timestamp) {
  if (!timestamp) return '—'
  const date = timestamp?.toDate ? timestamp.toDate() : new Date(timestamp)
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date)
}

/**
 * Returns a relative time string like "2 hours ago".
 * @param {import('firebase/firestore').Timestamp|Date|null} timestamp
 * @returns {string}
 */
export function formatRelativeTime(timestamp) {
  if (!timestamp) return '—'
  const date = timestamp?.toDate ? timestamp.toDate() : new Date(timestamp)
  const rtf = new Intl.RelativeTimeFormat('en', { numeric: 'auto' })
  const diffMs = date.getTime() - Date.now()
  const diffSecs = Math.round(diffMs / 1000)
  const diffMins = Math.round(diffSecs / 60)
  const diffHours = Math.round(diffMins / 60)
  const diffDays = Math.round(diffHours / 24)

  if (Math.abs(diffSecs) < 60) return rtf.format(diffSecs, 'second')
  if (Math.abs(diffMins) < 60) return rtf.format(diffMins, 'minute')
  if (Math.abs(diffHours) < 24) return rtf.format(diffHours, 'hour')
  return rtf.format(diffDays, 'day')
}

/**
 * Generates a unique account number in format BANK_ID + 10 digits.
 * @returns {string}
 */
export function generateAccountNumber() {
  const timestamp = Date.now().toString().slice(-8)
  const random = Math.floor(Math.random() * 100).toString().padStart(2, '0')
  return `${timestamp}${random}`
}

/**
 * Generates a unique transfer ID with timestamp prefix.
 * @returns {string}
 */
export function generateTransferId() {
  return `TXN${Date.now()}${Math.random().toString(36).slice(2, 8).toUpperCase()}`
}

/**
 * Truncates a string to n characters with ellipsis.
 * @param {string} str
 * @param {number} n
 * @returns {string}
 */
export function truncate(str, n = 20) {
  if (!str) return ''
  return str.length > n ? str.slice(0, n) + '…' : str
}

/**
 * Capitalizes first letter.
 * @param {string} str
 * @returns {string}
 */
export function capitalize(str) {
  if (!str) return ''
  return str.charAt(0).toUpperCase() + str.slice(1)
}
