import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import {
  Wallet, Users, ArrowRightLeft, Clock, Plus, Send,
  History, TrendingUp, ArrowUpRight, ArrowDownLeft,
  RefreshCw, ChevronRight,
} from 'lucide-react'
import { StatCard } from '@/components/ui/StatCard'
import { Card, CardHeader, CardContent } from '@/components/ui/Card'
import { Badge, getStatusBadge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/EmptyState'
import { TableSkeleton } from '@/components/ui/Skeleton'
import { getAllAccounts } from '@/services/accountService'
import { getAllTransactions } from '@/services/transactionService'
import { useAuth } from '@/context/AuthContext'
import { BANK_NAME, theme } from '@/config/constants'
import { formatCurrency, formatDateTime, maskAccountNumber } from '@/utils/formatters'
import { cn } from '@/lib/cn'

export default function Dashboard() {
  const { staff } = useAuth()
  const [accounts, setAccounts] = useState([])
  const [transactions, setTransactions] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function load() {
      try {
        const [accts, txns] = await Promise.all([getAllAccounts(), getAllTransactions()])
        setAccounts(accts)
        setTransactions(txns)
      } catch (e) {
        console.error(e)
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [])

  const totalDeposits = accounts.reduce((sum, a) => sum + (a.balance || 0), 0)
  const activeAccounts = accounts.filter((a) => a.status === 'active').length
  const today = new Date().toDateString()
  const todayTxns = transactions.filter((t) => {
    const d = t.createdAt?.toDate?.()
    return d && d.toDateString() === today
  })
  const pendingTxns = transactions.filter((t) => t.status === 'pending')
  const recentTxns = transactions.slice(0, 8)

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Welcome */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold text-gray-900">
            Good {getGreeting()}, {staff?.name?.split(' ')[0]}
          </h2>
          <p className="text-sm text-gray-500 mt-0.5">{BANK_NAME} — Operations Overview</p>
        </div>
        <Button variant="outline" size="sm" onClick={() => window.location.reload()}>
          <RefreshCw className="h-3.5 w-3.5" />
          Refresh
        </Button>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          loading={loading}
          title="Total Deposits"
          value={formatCurrency(totalDeposits)}
          icon={<Wallet className="h-5 w-5" />}
          iconBg="bg-blue-50"
          iconColor="text-blue-600"
        />
        <StatCard
          loading={loading}
          title="Active Accounts"
          value={activeAccounts.toLocaleString()}
          icon={<Users className="h-5 w-5" />}
          iconBg="bg-emerald-50"
          iconColor="text-emerald-600"
        />
        <StatCard
          loading={loading}
          title="Today's Transfers"
          value={todayTxns.length.toLocaleString()}
          icon={<ArrowRightLeft className="h-5 w-5" />}
          iconBg="bg-purple-50"
          iconColor="text-purple-600"
        />
        <StatCard
          loading={loading}
          title="Pending Transfers"
          value={pendingTxns.length.toLocaleString()}
          icon={<Clock className="h-5 w-5" />}
          iconBg="bg-amber-50"
          iconColor="text-amber-600"
        />
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-3 gap-3">
        <QuickAction to="/accounts/new" icon={<Plus className="h-5 w-5" />} label="New Account" />
        <QuickAction to="/send-money" icon={<Send className="h-5 w-5" />} label="Send Money" />
        <QuickAction to="/transactions" icon={<History className="h-5 w-5" />} label="History" />
      </div>

      {/* Bottom row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Transactions */}
        <div className="lg:col-span-2">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <h3 className="font-semibold text-gray-900">Recent Transactions</h3>
                <Link to="/transactions" className="text-sm text-blue-600 hover:text-blue-700 flex items-center gap-1">
                  View all <ChevronRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              {loading ? (
                <div className="p-6">
                  <TableSkeleton rows={5} cols={4} />
                </div>
              ) : recentTxns.length === 0 ? (
                <EmptyState
                  icon={<History className="h-8 w-8" />}
                  title="No transactions yet"
                  description="Transactions will appear here once transfers are made."
                />
              ) : (
                <div className="divide-y divide-gray-50">
                  {recentTxns.map((txn) => (
                    <TxnRow key={txn.transactionId} txn={txn} />
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Recent Accounts */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-gray-900">Recent Accounts</h3>
              <Link to="/accounts" className="text-sm text-blue-600 hover:text-blue-700 flex items-center gap-1">
                View all <ChevronRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            {loading ? (
              <div className="p-6">
                <TableSkeleton rows={4} cols={2} />
              </div>
            ) : accounts.length === 0 ? (
              <EmptyState
                icon={<Users className="h-8 w-8" />}
                title="No accounts yet"
                description="Open your first account to get started."
                action={
                  <Link to="/accounts/new">
                    <Button size="sm"><Plus className="h-3.5 w-3.5" /> New Account</Button>
                  </Link>
                }
              />
            ) : (
              <div className="divide-y divide-gray-50">
                {accounts.slice(0, 6).map((acct) => (
                  <Link
                    key={acct.accountId}
                    to={`/accounts/${acct.accountId}`}
                    className="flex items-center gap-3 px-5 py-3.5 hover:bg-gray-50 transition-colors"
                  >
                    <div className="h-8 w-8 rounded-full bg-blue-50 flex items-center justify-center flex-shrink-0">
                      <span className="text-xs font-semibold text-blue-600">
                        {acct.accountType?.charAt(0)?.toUpperCase()}
                      </span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900 truncate">
                        {maskAccountNumber(acct.accountNumber)}
                      </p>
                      <p className="text-xs text-gray-400 capitalize">{acct.accountType}</p>
                    </div>
                    <div className="text-right flex-shrink-0">
                      <p className="text-sm font-semibold text-gray-900">{formatCurrency(acct.balance)}</p>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

function TxnRow({ txn }) {
  const isCredit = txn.direction === 'credit'
  const { variant, label } = getStatusBadge(txn.status)

  return (
    <div className="flex items-center gap-3 px-5 py-3.5 hover:bg-gray-50 transition-colors">
      <div className={cn(
        'h-9 w-9 rounded-xl flex items-center justify-center flex-shrink-0',
        isCredit ? 'bg-emerald-50' : 'bg-red-50'
      )}>
        {isCredit
          ? <ArrowDownLeft className="h-4 w-4 text-emerald-600" />
          : <ArrowUpRight className="h-4 w-4 text-red-500" />
        }
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-gray-900 truncate">
          {isCredit ? `From ${txn.fromBankId}` : `To ${txn.toBankId}`}
        </p>
        <p className="text-xs text-gray-400">{formatDateTime(txn.createdAt)}</p>
      </div>
      <div className="text-right flex-shrink-0">
        <p className={cn('text-sm font-semibold', isCredit ? 'text-emerald-600' : 'text-gray-900')}>
          {isCredit ? '+' : '-'}{formatCurrency(txn.amount)}
        </p>
        <Badge variant={variant} className="text-xs">{label}</Badge>
      </div>
    </div>
  )
}

function QuickAction({ to, icon, label }) {
  const { theme: t } = { theme }
  return (
    <Link
      to={to}
      className={cn(
        'flex flex-col items-center gap-2 p-4 rounded-2xl border border-gray-100 bg-white',
        'hover:shadow-card-hover hover:border-gray-200 transition-all duration-150',
        'text-center group',
      )}
    >
      <div className={cn('p-2.5 rounded-xl', theme.primaryLight, theme.primaryText, 'group-hover:scale-110 transition-transform')}>
        {icon}
      </div>
      <span className="text-xs font-medium text-gray-700">{label}</span>
    </Link>
  )
}

function getGreeting() {
  const h = new Date().getHours()
  if (h < 12) return 'morning'
  if (h < 17) return 'afternoon'
  return 'evening'
}
