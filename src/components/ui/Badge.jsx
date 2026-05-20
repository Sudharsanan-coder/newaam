import { cn } from '@/lib/cn'

const variants = {
  success: 'bg-emerald-50 text-emerald-700 border border-emerald-200',
  warning: 'bg-amber-50 text-amber-700 border border-amber-200',
  danger: 'bg-red-50 text-red-700 border border-red-200',
  info: 'bg-blue-50 text-blue-700 border border-blue-200',
  neutral: 'bg-gray-100 text-gray-700 border border-gray-200',
  purple: 'bg-purple-50 text-purple-700 border border-purple-200',
}

const dots = {
  success: 'bg-emerald-500',
  warning: 'bg-amber-500',
  danger: 'bg-red-500',
  info: 'bg-blue-500',
  neutral: 'bg-gray-400',
  purple: 'bg-purple-500',
}

/**
 * @param {object} props
 * @param {'success'|'warning'|'danger'|'info'|'neutral'|'purple'} props.variant
 * @param {boolean} props.dot
 */
export function Badge({ children, variant = 'neutral', dot = false, className }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium',
        variants[variant],
        className,
      )}
    >
      {dot && <span className={cn('h-1.5 w-1.5 rounded-full', dots[variant])} />}
      {children}
    </span>
  )
}

/**
 * Maps common status strings to badge variants.
 * @param {string} status
 * @returns {{ variant: string, label: string }}
 */
export function getStatusBadge(status) {
  const map = {
    active: { variant: 'success', label: 'Active' },
    frozen: { variant: 'info', label: 'Frozen' },
    inactive: { variant: 'neutral', label: 'Inactive' },
    completed: { variant: 'success', label: 'Completed' },
    pending: { variant: 'warning', label: 'Pending' },
    failed: { variant: 'danger', label: 'Failed' },
    credit: { variant: 'success', label: 'Credit' },
    debit: { variant: 'danger', label: 'Debit' },
    savings: { variant: 'info', label: 'Savings' },
    current: { variant: 'purple', label: 'Current' },
    teller: { variant: 'neutral', label: 'Teller' },
    manager: { variant: 'info', label: 'Manager' },
    admin: { variant: 'purple', label: 'Admin' },
    imps: { variant: 'info', label: 'IMPS' },
    neft: { variant: 'purple', label: 'NEFT' },
    internal: { variant: 'neutral', label: 'Internal' },
  }
  return map[status?.toLowerCase()] || { variant: 'neutral', label: status || '—' }
}
