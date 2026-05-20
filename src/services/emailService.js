const SERVER_URL = import.meta.env.VITE_EMAIL_SERVER_URL || 'http://localhost:3001'

/**
 * Sends an account status email via the Node email server.
 * @param {'approved'|'hold'|'rejected'} action
 * @param {object} data
 */
export async function sendAccountStatusEmail(action, data) {
  try {
    const res = await fetch(`${SERVER_URL}/api/email/account-status`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action, ...data }),
    })
    return await res.json()
  } catch (err) {
    console.warn('Email service unavailable:', err.message)
    return { success: false, error: err.message }
  }
}

/**
 * Sends a loan status email via the Node email server.
 * @param {'loan_approved'|'loan_rejected'} action
 * @param {object} data
 */
export async function sendLoanStatusEmail(action, data) {
  try {
    const res = await fetch(`${SERVER_URL}/api/email/loan-status`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action, ...data }),
    })
    return await res.json()
  } catch (err) {
    console.warn('Email service unavailable:', err.message)
    return { success: false, error: err.message }
  }
}
