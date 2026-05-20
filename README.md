# BMS — Banking Management System

**Distributed Interbank Banking Platform**  
Built with React 18 · Vite · Tailwind CSS · Firebase v10 · Poppins

---

## Overview

BMS is a production-grade, distributed banking management system where multiple independently developed bank applications communicate in real time through a shared Firebase hub. Each bank runs its own isolated application with a private database. The shared hub acts purely as a message bus for interbank transfers — it never stores customer PII, balances, or sensitive data.

```
╔══════════════════╗          ╔═══════════════════╗          ╔══════════════════╗
║   Sri Bank App   ║          ║   Shared Hub       ║          ║  Beta Bank App   ║
║  (Bank A)        ║◄────────►║  Firebase Project  ║◄────────►║  (Bank B)        ║
║                  ║          ║                    ║          ║                  ║
║ Private Firebase ║          ║ interbank_transfers║          ║ Private Firebase ║
║ - customers      ║          ║ public_accounts    ║          ║ - customers      ║
║ - accounts       ║          ║ banks              ║          ║ - accounts       ║
║ - transactions   ║          ║ hub_users          ║          ║ - transactions   ║
║ - staff          ║          ╚═══════════════════╝          ║ - staff          ║
║ - audit_logs     ║                                          ║ - audit_logs     ║
╚══════════════════╝                                          ╚══════════════════╝
```

---

## Architecture

### Two-Database Principle

Every bank instance maintains two simultaneous Firebase connections:

| Connection | Purpose | Who Can Access |
|---|---|---|
| **Private Firebase** | Customers, balances, KYC, transactions, staff, audit logs | That bank only |
| **Shared Hub Firebase** | Interbank transfer routing only | All banks equally |

### Bank Separation

Bank identity is enforced at three layers:
1. **`VITE_BANK_ID`** — unique string per bank in `.env` file
2. **Firebase Authentication** — each bank's private Auth instance is isolated
3. **Firestore Security Rules** — hub rules validate `hub_users/{uid}.bankId` on every write

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18, Vite, React Router DOM |
| Styling | Tailwind CSS, Poppins font |
| Forms | React Hook Form + Zod |
| State | React Context API |
| Backend | Firebase v10 (Auth + Firestore + Storage) |
| Notifications | Sonner toast |

---

## Project Structure

```
bms-bank/
├── .env.bank-a              ← Sri Bank config
├── .env.bank-b              ← Beta Bank config (fill in)
├── .env.example             ← Template
├── firestore.rules.private  ← Deploy to each bank's private project
├── firestore.rules.hub      ← Deploy to shared hub
├── package.json
├── vite.config.js
├── tailwind.config.js
└── src/
    ├── app/
    │   └── App.jsx           ← Root providers + router
    ├── config/
    │   ├── constants.js      ← Bank identity from env vars
    │   ├── firebasePrivate.js← Private Firebase app ("private")
    │   └── firebaseHub.js    ← Hub Firebase app ("hub")
    ├── context/
    │   ├── AuthContext.jsx   ← Dual auth sessions + staff role
    │   └── NotificationContext.jsx ← Hub listener + toast triggers
    ├── services/
    │   ├── accountService.js ← Private DB CRUD
    │   ├── transactionService.js ← runTransaction for all balance ops
    │   ├── hubService.js     ← Hub writes + onSnapshot listeners
    │   ├── staffService.js   ← Staff CRUD + Firebase Auth
    │   ├── auditService.js   ← Append-only audit log
    │   └── notificationService.js ← Real-time notification listener
    ├── utils/
    │   ├── formatters.js     ← Paise/rupee, dates, masking
    │   ├── validators.js     ← Zod schemas for all forms
    │   └── transferRouter.js ← Intrabank vs interbank detection
    ├── components/
    │   ├── layout/           ← Layout, Sidebar, Header
    │   ├── ui/               ← Button, Input, Select, Badge, Card, Modal, etc.
    │   └── shared/           ← ProtectedRoute, ManagerRoute, AdminRoute
    ├── pages/
    │   ├── auth/Login.jsx
    │   ├── Dashboard.jsx
    │   ├── Customers.jsx
    │   ├── AuditLogs.jsx
    │   ├── NotFound.jsx
    │   ├── accounts/         ← Accounts, AccountDetails, CreateAccount
    │   ├── transfer/         ← SendMoney
    │   ├── transactions/     ← TransactionHistory
    │   ├── notifications/    ← Notifications
    │   └── admin/            ← AdminDashboard
    ├── routes/
    │   └── AppRouter.jsx
    ├── lib/
    │   └── cn.js             ← Tailwind class merger
    └── styles/
        └── globals.css
```

---

## Firebase Setup

### Step 1 — Create Firebase Projects

Create three Firebase projects in the [Firebase Console](https://console.firebase.google.com):

| Project | Purpose |
|---|---|
| `bms-bank-a` (or `sri-bank`) | Sri Bank private project |
| `bms-bank-b` | Beta Bank private project |
| `bms-hub` (or `sharedhub-75b02`) | Shared hub |

Enable **Firestore** and **Authentication (Email/Password)** in each.

### Step 2 — Create Hub Auth Service Users

In the **hub Firebase project** → Authentication → Add User:

```
Bank A service user:
  Email:    banka@sharedhub.local
  Password: BankA@Hub2026!

Bank B service user:
  Email:    bankb@sharedhub.local
  Password: BankB@Hub2026!
```

After creating each user, copy their UID and create a Firestore document:

**Collection:** `hub_users`  
**Document ID:** `{uid}` (exact Firebase Auth UID)  
**Fields:**
```json
{
  "bankId": "bank_a",
  "email": "banka@sharedhub.local"
}
```

### Step 3 — Create Staff Admin User

In **each bank's private Firebase project** → Authentication → Add User, then create the Firestore staff document:

**Collection:** `staff`  
**Document ID:** `{uid}` (exact Firebase Auth UID)  
**Fields — all field names are case-sensitive:**

```json
{
  "uid":       "{exact firebase uid}",
  "name":      "Admin User",
  "email":     "admin@sribank.com",
  "role":      "admin",
  "bankId":    "bank_a",
  "isActive":  true,
  "createdAt": <Timestamp>
}
```

> ⚠️ **Common mistakes:**
> - `IsActive` (capital I) will cause "account deactivated" error — must be `isActive`
> - `"Admin"` (capital A) will fail role checks — must be `"admin"` (lowercase)
> - `isActive` must be boolean `true`, not the string `"true"`

### Step 4 — Deploy Firestore Rules

**Private projects** (deploy to bms-bank-a AND bms-bank-b):
```bash
firebase deploy --only firestore:rules --project bms-bank-a
```
Contents: `firestore.rules.private`

**Hub project:**
```bash
firebase deploy --only firestore:rules --project bms-hub
```
Contents: `firestore.rules.hub`

> During initial development, you can set hub rules to `allow read, write: if true` to bypass checks.

### Step 5 — Create Firestore Composite Indexes (Hub)

In the hub Firebase project → Firestore → Indexes, create:

| Collection | Field 1 | Field 2 |
|---|---|---|
| `interbank_transfers` | `toBankId` (ASC) | `status` (ASC) |
| `interbank_transfers` | `fromBankId` (ASC) | `status` (ASC) |

---

## Environment Variables

Copy `.env.example` to `.env.bank-a` and fill in values:

```env
# Bank Identity
VITE_BANK_ID=bank_a
VITE_BANK_NAME=Sri Bank
VITE_IFSC_CODE=SRIB0001
VITE_BANK_COLOR=blue        # blue | purple | emerald

# Private Firebase (bank-specific)
VITE_PRIVATE_API_KEY=...
VITE_PRIVATE_AUTH_DOMAIN=...
VITE_PRIVATE_PROJECT_ID=...
VITE_PRIVATE_STORAGE_BUCKET=...
VITE_PRIVATE_MESSAGING_SENDER_ID=...
VITE_PRIVATE_APP_ID=...

# Shared Hub Firebase (identical for ALL banks)
VITE_HUB_API_KEY=...
VITE_HUB_AUTH_DOMAIN=...
VITE_HUB_PROJECT_ID=...
VITE_HUB_STORAGE_BUCKET=...
VITE_HUB_MESSAGING_SENDER_ID=...
VITE_HUB_APP_ID=...

# Hub Service User
VITE_HUB_BANK_EMAIL=banka@sharedhub.local
VITE_HUB_BANK_PASSWORD=BankA@Hub2026!
```

---

## Running the Project

```bash
# Install dependencies (once)
npm install

# Run as Sri Bank (Bank A) on port 5173
npm run dev:banka

# Run as Beta Bank (Bank B) on port 5174
npm run dev:bankb
```

> ⚠️ After any `.env` change, stop the server and restart — Vite reads `.env.local` at startup only.

---

## Staff Roles

| Role | Permissions |
|---|---|
| `teller` | Read accounts/customers · Create transactions · View history · Read notifications |
| `manager` | Everything teller can do + Create/update customers/accounts · Freeze/unfreeze · Verify KYC · View audit logs |
| `admin` | Everything manager can do + Add staff · Sync bank to hub · System stats |

---

## Interbank Transfer Flow

```
Bank A Staff                 Bank A (Private)        Hub                     Bank B (Private)
    │                              │                   │                           │
    │── Enter transfer details ───►│                   │                           │
    │                              │                   │                           │
    │                   runTransaction()               │                           │
    │                   - Debit sender balance         │                           │
    │                   - Write pending txn            │                           │
    │                              │                   │                           │
    │                              │── writeHubTransfer ──►│                       │
    │                              │   status: pending │   │                       │
    │                              │                   │   │                       │
    │  Progress tracker updates ◄──│                   │   │◄── onSnapshot fires   │
    │  (Step 2: Sent to hub)       │                   │   │                       │
    │                              │                   │   │    runTransaction()   │
    │                              │                   │   │    - Credit recipient │
    │                              │                   │   │    - Write credit txn │
    │                              │                   │   │                       │
    │                              │                   │◄──│── Update status:      │
    │                              │                   │   │   completed           │
    │                              │                   │   │                       │
    │  Progress tracker updates ◄──│◄── onSnapshot ────│   │                       │
    │  (Step 4: Settlement done)   │    (status change)│                           │
    │                              │                   │                           │
    │                   Update local txn               │                           │
    │                   status: completed              │                           │
```

### Idempotency

The `transferId` is used as the Firestore document ID in three places simultaneously:
- Hub `interbank_transfers` collection
- Bank A's `transactions` collection  
- Bank B's `transactions` collection (suffix `_incoming`)

Bank B checks if the `_incoming` document already exists before crediting — guarantees exactly-once processing even if `onSnapshot` fires multiple times.

---

## Money Storage

All amounts are stored in **paise (integer)** to avoid floating-point errors:

```
₹1,000.50  =  100050 paise
₹0.01      =  1 paise
```

The UI converts paise → rupees only at render time using `formatCurrency()`.

---

## Security Model

| Concern | How It's Handled |
|---|---|
| Bank isolation | Each bank has a private Firebase project; Firestore rules deny all other banks |
| Hub PII protection | Hub rules reject documents containing `balance`, `customerName`, `pan`, `aadhaar` |
| Transfer ownership | Hub rules verify `fromBankId == myBankId()` via `hub_users` lookup |
| Immutable transactions | Private rules deny deletes and restrict updates to status fields only |
| Audit trail | `audit_logs` collection has no update or delete rules; append-only |
| Balance protection | Account updates restricted to `balance` + `updatedAt` + `status` fields only |
| Staff access | All private reads require active staff session; role hierarchy enforced in rules |

---

## Complete Test Walkthrough

1. Open Bank A browser tab → Login as admin
2. Open Bank B browser tab (different browser or incognito) → Login as admin
3. **Bank A:** Admin → "Sync Bank to Hub"
4. **Bank B:** Admin → "Sync Bank to Hub"
5. **Bank B:** Accounts → New Account → Create a customer with ₹0 initial deposit
6. **Bank B:** Click the account → Copy full account number
7. **Bank A:** Accounts → New Account → Create a customer with ₹10,000 initial deposit
8. **Bank A:** Send Money → Select the ₹10,000 account → Select "Beta Bank" as destination → Paste Bank B account number → Enter ₹1,000 → Mode: IMPS → Send
9. Watch the live progress tracker on Bank A advance through all 4 steps
10. **Bank B:** Toast notification appears: "Received ₹1,000 from bank_a via IMPS"
11. **Both banks:** Check Transaction History to confirm debit/credit records

---

## Known Limitations

1. **No Cloud Functions** — The private debit (Step 2) and hub write (Step 3) are not globally atomic. If Step 3 fails after Step 2 succeeds, the transaction is marked failed and needs manual reconciliation. In production, Cloud Functions would wrap both in a single server-side transaction.

2. **Hub listener requires open tab** — `onSnapshot` only fires while the browser tab is open. Bank B must have its app open to receive incoming transfers.

3. **No KYC file upload UI** — The schema and Firestore rules support KYC, but a file upload UI page is not included in this version.

4. **Single currency** — Only INR (paise) is supported.

5. **No pagination** — All queries load full collections. For large datasets, add Firestore cursor-based pagination.

---

## Screenshots

> Replace with actual screenshots after running the project.

| Page | Description |
|---|---|
| `screenshots/login.png` | Login page — split layout with bank branding |
| `screenshots/dashboard.png` | Dashboard with stat cards and recent transactions |
| `screenshots/send-money.png` | Transfer form with live progress tracker |
| `screenshots/accounts.png` | Accounts list with search and filters |
| `screenshots/admin.png` | Admin dashboard with staff management |

---

## License

Internal use only — BMS Project 2026.



Steps from claude ..

New Features Added
Customer Self-Registration (/register)

3-step public form — personal details, address/account type, document upload
Uploads documents to Firebase Storage
Creates a registrations collection entry with status pending
Fixed initial deposit of ₹1,000 on approval

Admin Registration Review (/registrations)

Full applicant details with document preview links
Approve / Hold / Reject buttons
On approval — automatically creates customer + account in Firestore
Email sent automatically via Nodemailer on every action

Loan System

Apply Loan (/loans/apply) — personal, home, vehicle, education, business loans
Live EMI calculator shows monthly payment, interest rate, total payable
Loan Management (/loans) — admin reviews applications, approves/rejects
On approval — loan amount is credited directly to customer's account
Email notification sent to customer on loan decision

Portfolio (/portfolio)

Pie chart showing balance distribution across accounts
All accounts, active loans, and recent transactions in one view
Total balance, credits, and active loan count stats

Bank Management (/banks) — Admin only

Add, edit, delete other banks with IFSC codes and addresses
Set per-account transfer limits for each customer account

Node.js Email Server (/server)

Express + Nodemailer backend
Endpoints: POST /api/email/account-status and POST /api/email/loan-status
Beautiful HTML email templates for approved/hold/rejected/loan actions


To Start the Email Server
bashcd server
cp .env.example .env        # fill in Gmail + App Password
npm install
npm run dev                 # runs on http://localhost:3001
