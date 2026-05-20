/**
 * Bank identity constants derived from Vite environment variables.
 * All values are set per-bank in .env.bank-a or .env.bank-b.
 */

export const BANK_ID = import.meta.env.VITE_BANK_ID
export const BANK_NAME = import.meta.env.VITE_BANK_NAME
export const IFSC_CODE = import.meta.env.VITE_IFSC_CODE
export const BANK_COLOR = import.meta.env.VITE_BANK_COLOR || 'blue'

/** Hub service account credentials — used for background hub auth */
export const HUB_BANK_EMAIL = import.meta.env.VITE_HUB_BANK_EMAIL
export const HUB_BANK_PASSWORD = import.meta.env.VITE_HUB_BANK_PASSWORD

/**
 * Transfer modes available in the system.
 */
export const TRANSFER_MODES = {
  INTERNAL: 'internal',
  IMPS: 'imps',
  NEFT: 'neft',
}

/**
 * Transfer status values.
 */
export const TRANSFER_STATUS = {
  PENDING: 'pending',
  COMPLETED: 'completed',
  FAILED: 'failed',
}

/**
 * Account types.
 */
export const ACCOUNT_TYPES = {
  SAVINGS: 'savings',
  CURRENT: 'current',
}

/**
 * Staff roles.
 */
export const STAFF_ROLES = {
  TELLER: 'teller',
  MANAGER: 'manager',
  ADMIN: 'admin',
}

/**
 * Transaction directions.
 */
export const TX_DIRECTION = {
  CREDIT: 'credit',
  DEBIT: 'debit',
}

/**
 * Tailwind color classes keyed by BANK_COLOR env value.
 * Allows dynamic theme application without arbitrary Tailwind classes.
 */
export const THEME = {
  blue: {
    primary: 'bg-blue-600',
    primaryHover: 'hover:bg-blue-700',
    primaryText: 'text-blue-600',
    primaryLight: 'bg-blue-50',
    primaryBorder: 'border-blue-200',
    gradient: 'from-blue-600 to-blue-700',
    ring: 'focus:ring-blue-500',
    badge: 'bg-blue-100 text-blue-700',
    sidebar: 'bg-blue-700',
    sidebarHover: 'hover:bg-blue-600',
    sidebarActive: 'bg-blue-800',
  },
  purple: {
    primary: 'bg-purple-600',
    primaryHover: 'hover:bg-purple-700',
    primaryText: 'text-purple-600',
    primaryLight: 'bg-purple-50',
    primaryBorder: 'border-purple-200',
    gradient: 'from-purple-600 to-purple-700',
    ring: 'focus:ring-purple-500',
    badge: 'bg-purple-100 text-purple-700',
    sidebar: 'bg-purple-700',
    sidebarHover: 'hover:bg-purple-600',
    sidebarActive: 'bg-purple-800',
  },
  emerald: {
    primary: 'bg-emerald-600',
    primaryHover: 'hover:bg-emerald-700',
    primaryText: 'text-emerald-600',
    primaryLight: 'bg-emerald-50',
    primaryBorder: 'border-emerald-200',
    gradient: 'from-emerald-600 to-emerald-700',
    ring: 'focus:ring-emerald-500',
    badge: 'bg-emerald-100 text-emerald-700',
    sidebar: 'bg-emerald-700',
    sidebarHover: 'hover:bg-emerald-600',
    sidebarActive: 'bg-emerald-800',
  },
}

export const theme = THEME[BANK_COLOR] || THEME.blue
