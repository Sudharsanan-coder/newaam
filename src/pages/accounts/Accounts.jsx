import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { Plus, Search, CreditCard, ChevronRight, Filter } from 'lucide-react'
import { Card } from '@/components/ui/Card'
import { Badge, getStatusBadge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/EmptyState'
import { TableSkeleton } from '@/components/ui/Skeleton'
import { getAccountsWithCustomers } from '@/services/accountService'
import { formatCurrency, maskAccountNumber, formatDate } from '@/utils/formatters'
import { cn } from '@/lib/cn'

const filters = ['All', 'Savings', 'Current', 'Active', 'Frozen']

export default function Accounts() {
  const [accounts, setAccounts] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [activeFilter, setActiveFilter] = useState('All')

  useEffect(() => {
    getAccountsWithCustomers()
      .then(setAccounts)
      .finally(() => setLoading(false))
  }, [])

  const filtered = accounts.filter((a) => {
    const q = search.toLowerCase()
    const matchSearch =
      !q ||
      a.accountNumber?.toLowerCase().includes(q) ||
      a.customer?.fullName?.toLowerCase().includes(q) ||
      a.ifscCode?.toLowerCase().includes(q)

    const matchFilter =
      activeFilter === 'All' ||
      a.accountType?.toLowerCase() === activeFilter.toLowerCase() ||
      a.status?.toLowerCase() === activeFilter.toLowerCase()

    return matchSearch && matchFilter
  })

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 className="text-xl font-semibold text-gray-900">Accounts</h2>
          <p className="text-sm text-gray-500 mt-0.5">{accounts.length} total accounts</p>
        </div>
        <Link to="/accounts/new">
          <Button size="sm">
            <Plus className="h-4 w-4" /> New Account
          </Button>
        </Link>
      </div>

      {/* Search + Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
          <input
            type="text"
            placeholder="Search by name, account number, IFSC…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-gray-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>
        <div className="flex items-center gap-2 overflow-x-auto pb-0.5">
          {filters.map((f) => (
            <button
              key={f}
              onClick={() => setActiveFilter(f)}
              className={cn(
                'px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-colors',
                activeFilter === f
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'bg-white border border-gray-200 text-gray-600 hover:bg-gray-50'
              )}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <Card>
        {loading ? (
          <div className="p-6">
            <TableSkeleton rows={6} cols={5} />
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={<CreditCard className="h-8 w-8" />}
            title={search ? 'No accounts found' : 'No accounts yet'}
            description={search ? 'Try a different search term.' : 'Create your first account to get started.'}
            action={
              !search && (
                <Link to="/accounts/new">
                  <Button size="sm"><Plus className="h-4 w-4" /> New Account</Button>
                </Link>
              )
            }
          />
        ) : (
          <>
            {/* Table header */}
            <div className="hidden md:grid grid-cols-5 gap-4 px-6 py-3 border-b border-gray-50 text-xs font-semibold text-gray-400 uppercase tracking-wider">
              <span>Account</span>
              <span>Customer</span>
              <span>Type</span>
              <span>Balance</span>
              <span>Status</span>
            </div>
            <div className="divide-y divide-gray-50">
              {filtered.map((acct) => {
                const statusBadge = getStatusBadge(acct.status)
                const typeBadge = getStatusBadge(acct.accountType)
                return (
                  <Link
                    key={acct.accountId}
                    to={`/accounts/${acct.accountId}`}
                    className="grid grid-cols-1 md:grid-cols-5 gap-2 md:gap-4 items-center px-6 py-4 hover:bg-gray-50 transition-colors"
                  >
                    <div>
                      <p className="text-sm font-medium text-gray-900">{maskAccountNumber(acct.accountNumber)}</p>
                      <p className="text-xs text-gray-400">{acct.ifscCode}</p>
                    </div>
                    <div className="text-sm text-gray-700">{acct.customer?.fullName || '—'}</div>
                    <div><Badge variant={typeBadge.variant}>{typeBadge.label}</Badge></div>
                    <div className="text-sm font-semibold text-gray-900">{formatCurrency(acct.balance)}</div>
                    <div className="flex items-center justify-between">
                      <Badge variant={statusBadge.variant} dot>{statusBadge.label}</Badge>
                      <ChevronRight className="h-4 w-4 text-gray-300 hidden md:block" />
                    </div>
                  </Link>
                )
              })}
            </div>
          </>
        )}
      </Card>
    </div>
  )
}
