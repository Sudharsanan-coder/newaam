require('dotenv').config()
const express = require('express')
const cors = require('cors')
const nodemailer = require('nodemailer')

const app = express()
const PORT = process.env.PORT || 3001

app.use(cors({ origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173' }))
app.use(express.json())

// ── Nodemailer transporter ────────────────────────────────────
const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.MAIL_USER,
    pass: process.env.MAIL_PASS,
  },
})

// ── Email templates ───────────────────────────────────────────
function getTemplate(action, data) {
  const { customerName, accountNumber, bankName, reason } = data

  const base = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 32px; background: #f9fafb; border-radius: 12px;">
      <div style="background: white; padding: 32px; border-radius: 8px; border: 1px solid #e5e7eb;">
        <h2 style="margin: 0 0 8px; color: #111827;">${bankName || 'Sri Bank'}</h2>
        <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 16px 0;" />
  `
  const footer = `
        <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 24px 0 16px;" />
        <p style="margin: 0; font-size: 12px; color: #9ca3af;">This is an automated message from ${bankName || 'Sri Bank'}. Please do not reply to this email.</p>
      </div>
    </div>
  `

  const templates = {
    approved: {
      subject: `Account Approved — ${bankName}`,
      html: base + `
        <div style="background: #ecfdf5; border: 1px solid #6ee7b7; border-radius: 8px; padding: 16px; margin-bottom: 24px;">
          <p style="margin: 0; color: #065f46; font-weight: 600;">✓ Your account has been approved</p>
        </div>
        <p style="color: #374151;">Dear <strong>${customerName}</strong>,</p>
        <p style="color: #374151;">We are pleased to inform you that your bank account application has been <strong>approved</strong>.</p>
        <div style="background: #f3f4f6; border-radius: 8px; padding: 16px; margin: 24px 0;">
          <p style="margin: 0 0 8px; font-size: 12px; color: #6b7280; text-transform: uppercase; letter-spacing: 0.05em;">Account Number</p>
          <p style="margin: 0; font-size: 20px; font-weight: 700; letter-spacing: 0.1em; color: #111827; font-family: monospace;">${accountNumber}</p>
        </div>
        <p style="color: #374151;">You can now log in to your account and start banking. Your initial deposit of ₹1,000 has been credited.</p>
        <p style="color: #374151;">If you have any questions, please contact our support team.</p>
      ` + footer,
    },
    hold: {
      subject: `Account Application On Hold — ${bankName}`,
      html: base + `
        <div style="background: #fffbeb; border: 1px solid #fcd34d; border-radius: 8px; padding: 16px; margin-bottom: 24px;">
          <p style="margin: 0; color: #92400e; font-weight: 600;">⚠ Your application is on hold</p>
        </div>
        <p style="color: #374151;">Dear <strong>${customerName}</strong>,</p>
        <p style="color: #374151;">Your bank account application is currently <strong>on hold</strong> pending additional review.</p>
        ${reason ? `<div style="background: #f3f4f6; border-radius: 8px; padding: 16px; margin: 24px 0;"><p style="margin: 0 0 4px; font-size: 12px; color: #6b7280;">Reason</p><p style="margin: 0; color: #374151;">${reason}</p></div>` : ''}
        <p style="color: #374151;">Our team will review your application and contact you within 3-5 business days. You may be asked to provide additional documentation.</p>
      ` + footer,
    },
    rejected: {
      subject: `Account Application Rejected — ${bankName}`,
      html: base + `
        <div style="background: #fef2f2; border: 1px solid #fca5a5; border-radius: 8px; padding: 16px; margin-bottom: 24px;">
          <p style="margin: 0; color: #991b1b; font-weight: 600;">✕ Your application was not approved</p>
        </div>
        <p style="color: #374151;">Dear <strong>${customerName}</strong>,</p>
        <p style="color: #374151;">We regret to inform you that your bank account application has been <strong>rejected</strong>.</p>
        ${reason ? `<div style="background: #f3f4f6; border-radius: 8px; padding: 16px; margin: 24px 0;"><p style="margin: 0 0 4px; font-size: 12px; color: #6b7280;">Reason</p><p style="margin: 0; color: #374151;">${reason}</p></div>` : ''}
        <p style="color: #374151;">If you believe this decision is incorrect or wish to reapply, please contact our support team.</p>
      ` + footer,
    },
    loan_approved: {
      subject: `Loan Approved — ${bankName}`,
      html: base + `
        <div style="background: #ecfdf5; border: 1px solid #6ee7b7; border-radius: 8px; padding: 16px; margin-bottom: 24px;">
          <p style="margin: 0; color: #065f46; font-weight: 600;">✓ Your loan has been approved</p>
        </div>
        <p style="color: #374151;">Dear <strong>${customerName}</strong>,</p>
        <p style="color: #374151;">Your loan application has been <strong>approved</strong>. The amount has been disbursed to your account.</p>
        <p style="color: #374151;">Please review your loan terms and EMI schedule in your account portal.</p>
      ` + footer,
    },
    loan_rejected: {
      subject: `Loan Application Rejected — ${bankName}`,
      html: base + `
        <div style="background: #fef2f2; border: 1px solid #fca5a5; border-radius: 8px; padding: 16px; margin-bottom: 24px;">
          <p style="margin: 0; color: #991b1b; font-weight: 600;">✕ Loan application not approved</p>
        </div>
        <p style="color: #374151;">Dear <strong>${customerName}</strong>,</p>
        <p style="color: #374151;">We regret to inform you that your loan application has been <strong>rejected</strong>.</p>
        ${reason ? `<div style="background: #f3f4f6; border-radius: 8px; padding: 16px; margin: 24px 0;"><p style="margin: 0; color: #374151;">${reason}</p></div>` : ''}
      ` + footer,
    },
  }

  return templates[action] || null
}

// ── Routes ────────────────────────────────────────────────────

// Health check
app.get('/health', (req, res) => res.json({ status: 'ok', time: new Date().toISOString() }))

// Send account status email
app.post('/api/email/account-status', async (req, res) => {
  const { action, customerName, customerEmail, accountNumber, bankName, reason } = req.body

  if (!action || !customerEmail) {
    return res.status(400).json({ error: 'action and customerEmail are required' })
  }

  const template = getTemplate(action, { customerName, accountNumber, bankName, reason })
  if (!template) {
    return res.status(400).json({ error: `Unknown action: ${action}` })
  }

  try {
    await transporter.sendMail({
      from: process.env.MAIL_FROM,
      to: customerEmail,
      subject: template.subject,
      html: template.html,
    })
    console.log(`Email sent [${action}] to ${customerEmail}`)
    res.json({ success: true, message: `Email sent to ${customerEmail}` })
  } catch (err) {
    console.error('Email error:', err.message)
    res.status(500).json({ error: 'Failed to send email', detail: err.message })
  }
})

// Send loan status email
app.post('/api/email/loan-status', async (req, res) => {
  const { action, customerName, customerEmail, bankName, reason } = req.body

  const template = getTemplate(action, { customerName, bankName, reason })
  if (!template) return res.status(400).json({ error: 'Unknown action' })

  try {
    await transporter.sendMail({
      from: process.env.MAIL_FROM,
      to: customerEmail,
      subject: template.subject,
      html: template.html,
    })
    res.json({ success: true })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

app.listen(PORT, () => {
  console.log(`BMS Email Server running on http://localhost:${PORT}`)
})
