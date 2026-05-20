import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from 'recharts'
import {
  Wallet, CreditCard, TrendingUp, Landmark, ArrowUpRight,
  ArrowDownLeft, Plus, ChevronRight,
} from 'lucide-react'
import { Card, CardHeader, CardContent } from '@/components/ui/Card'
import { Badge, getStatusBadge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { StatCard } from '@/components/ui/StatCard'
import { EmptyState } from '@/components/ui/EmptyState'
import { getAllAccounts } from '@/services/accountService'
import { getAllTransactions } from '@/services/transactionService'
import { getAllLoans } from '@/services/loanService'
import { formatCurrency, formatDateTime, maskAccountNumber } from '@/utils/formatters'
import { cn } from '@/lib/cn'

const COLORS = ['#3b82f6', '#10b981', '#8b5cf6', '#f59e0b']

export default function Portfolio() {
  const [accounts, setAccounts] = useState([])
  const [transactions, setTransactions] = useState([])
  const [loans, setLoans] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([getAllAccounts(), getAllTransactions(), getAllLoans()])
      .then(([a, t, l]) => { setAccounts(a); setTransactions(t); setLoans(l) })
      .finally(() => setLoading(false))
  }, [])

  const totalBalance = accounts.reduce((s, a) => s + (a.balance || 0), 0)
  const totalLoans = loans.filter((l) => l.status === 'active').reduce((s, l) => s + (l.remainingAmount || l.amount || 0), 0)
  const activeLoans = loans.filter((l) => l.status === 'active').length
  const totalCredits = transactions.filter((t) => t.direction === 'credit').reduce((s, t) => s + (t.amount || 0), 0)

  const pieData = accounts.map((a, i) => ({
    name: maskAccountNumber(a.accountNumber),
    value: a.balance,
  })).filter((d) => d.value > 0)

  const recentTxns = transactions.slice(0, 5)

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 className="text-xl font-semibold text-gray-900">My Portfolio</h2>
          <p className="text-sm text-gray-500 mt-0.5">Overview of your accounts, loans, and activity</p>
        </div>
        <div className="flex gap-2">
          <Link to="/loans/apply">
            <Button variant="outline" size="sm"><Landmark className="h-4 w-4" /> Apply Loan</Button>
          </Link>
          <Link to="/accounts/new">
            <Button size="sm"><Plus className="h-4 w-4" /> New Account</Button>
          </Link>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard loading={loading} title="Total Balance" value={formatCurrency(totalBalance)} icon={<Wallet className="h-5 w-5" />} iconBg="bg-blue-50" iconColor="text-blue-600" />
        <StatCard loading={loading} title="Total Accounts" value={accounts.length.toString()} icon={<CreditCard className="h-5 w-5" />} iconBg="bg-emerald-50" iconColor="text-emerald-600" />
        <StatCard loading={loading} title="Total Credits" value={formatCurrency(totalCredits)} icon={<TrendingUp className="h-5 w-5" />} iconBg="bg-purple-50" iconColor="text-purple-600" />
        <StatCard loading={loading} title="Active Loans" value={activeLoans.toString()} icon={<Landmark className="h-5 w-5" />} iconBg="bg-amber-50" iconColor="text-amber-600" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Balance Distribution */}
        <Card>
          <CardHeader>
            <h3 className="font-semibold text-gray-900">Balance Distribution</h3>
          </CardHeader>
          <CardContent>
            {pieData.length === 0 ? (
              <EmptyState title="No accounts" description="Open an account to see your portfolio." />
            ) : (
              <>
                <ResponsiveContainer width="100%" height={180}>
                  <PieChart>
                    <Pie data={pieData} cx="50%" cy="50%" innerRadius={50} outerRadius={80} paddingAngle={3} dataKey="value">
                      {pieData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                    </Pie>
                    <Tooltip formatter={(v) => formatCurrency(v)} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="space-y-2 mt-2">
                  {pieData.map((d, i) => (
                    <div key={i} className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className="h-2.5 w-2.5 rounded-full" style={{ background: COLORS[i % COLORS.length] }} />
                        <span className="text-xs text-gray-600">{d.name}</span>
                      </div>
                      <span className="text-xs font-semibold text-gray-900">{formatCurrency(d.value)}</span>
                    </div>
                  ))}
                </div>
              </>
            )}
          </CardContent>
        </Card>

        {/* Accounts */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-gray-900">Accounts</h3>
              <Link to="/accounts" className="text-xs text-blue-600 flex items-center gap-1">View all <ChevronRight className="h-3 w-3" /></Link>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            {accounts.length === 0 ? (
              <EmptyState title="No accounts" action={<Link to="/accounts/new"><Button size="sm"><Plus className="h-4 w-4" /> Open Account</Button></Link>} />
            ) : (
              <div className="divide-y divide-gray-50">
                {accounts.map((a) => (
                  <Link key={a.accountId} to={`/accounts/${a.accountId}`} className="flex items-center gap-3 px-5 py-3.5 hover:bg-gray-50 transition-colors">
                    <div className="h-8 w-8 rounded-full bg-blue-50 flex items-center justify-center text-xs font-bold text-blue-600 flex-shrink-0">
                      {a.accountType?.charAt(0)?.toUpperCase()}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900">{maskAccountNumber(a.accountNumber)}</p>
                      <p className="text-xs text-gray-400 capitalize">{a.accountType}</p>
                    </div>
                    <p className="text-sm font-semibold text-gray-900">{formatCurrency(a.balance)}</p>
                  </Link>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Active Loans */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-gray-900">Loans</h3>
              <Link to="/loans/apply" className="text-xs text-blue-600 flex items-center gap-1">Apply <ChevronRight className="h-3 w-3" /></Link>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            {loans.length === 0 ? (
              <EmptyState title="No loans" description="Apply for a personal, home or vehicle loan." />
            ) : (
              <div className="divide-y divide-gray-50">
                {loans.slice(0, 5).map((loan) => {
                  const statusBadge = getStatusBadge(loan.status)
                  return (
                    <div key={loan.loanId} className="flex items-center gap-3 px-5 py-3.5">
                      <div className="h-8 w-8 rounded-full bg-amber-50 flex items-center justify-center flex-shrink-0">
                        <Landmark className="h-4 w-4 text-amber-600" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-900 capitalize">{loan.loanType} Loan</p>
                        <p className="text-xs text-gray-400">EMI: {formatCurrency(loan.emiAmount)}/mo</p>
                      </div>
                      <Badge variant={statusBadge.variant}>{statusBadge.label}</Badge>
                    </div>
                  )
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Recent Transactions */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-gray-900">Recent Activity</h3>
            <Link to="/transactions" className="text-xs text-blue-600 flex items-center gap-1">View all <ChevronRight className="h-3 w-3" /></Link>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {recentTxns.length === 0 ? (
            <EmptyState title="No transactions yet" />
          ) : (
            <div className="divide-y divide-gray-50">
              {recentTxns.map((txn) => {
                const isCredit = txn.direction === 'credit'
                return (
                  <div key={txn.transactionId} className="flex items-center gap-3 px-5 py-3.5">
                    <div className={cn('h-9 w-9 rounded-xl flex items-center justify-center flex-shrink-0', isCredit ? 'bg-emerald-50' : 'bg-red-50')}>
                      {isCredit ? <ArrowDownLeft className="h-4 w-4 text-emerald-600" /> : <ArrowUpRight className="h-4 w-4 text-red-500" />}
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-medium text-gray-900">{isCredit ? `Received from ${txn.fromBankId}` : `Sent to ${txn.toBankId}`}</p>
                      <p className="text-xs text-gray-400">{formatDateTime(txn.createdAt)}</p>
                    </div>
                    <p className={cn('text-sm font-semibold', isCredit ? 'text-emerald-600' : 'text-gray-900')}>
                      {isCredit ? '+' : '-'}{formatCurrency(txn.amount)}
                    </p>
                  </div>
                )
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
