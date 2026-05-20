import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import {
  Copy, ArrowLeft, Snowflake, PlayCircle, ArrowUpRight,
  ArrowDownLeft, User, Hash, Calendar, Building2,
} from 'lucide-react'
import { toast } from 'sonner'
import { Card, CardHeader, CardContent } from '@/components/ui/Card'
import { Badge, getStatusBadge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { TableSkeleton } from '@/components/ui/Skeleton'
import { EmptyState } from '@/components/ui/EmptyState'
import { getAccountById, getCustomerById, updateAccountStatus } from '@/services/accountService'
import { getAccountTransactions } from '@/services/transactionService'
import { auditService } from '@/services/auditService'
import { useAuth } from '@/context/AuthContext'
import { formatCurrency, formatDateTime, maskAccountNumber } from '@/utils/formatters'
import { cn } from '@/lib/cn'

export default function AccountDetails() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { staff, isManager } = useAuth()
  const [account, setAccount] = useState(null)
  const [customer, setCustomer] = useState(null)
  const [transactions, setTransactions] = useState([])
  const [loading, setLoading] = useState(true)
  const [freezing, setFreezing] = useState(false)

  useEffect(() => {
    async function load() {
      try {
        const [acct, txns] = await Promise.all([
          getAccountById(id),
          getAccountTransactions(id),
        ])
        if (!acct) { navigate('/accounts'); return }
        setAccount(acct)
        setTransactions(txns)
        if (acct.customerId) {
          const cust = await getCustomerById(acct.customerId)
          setCustomer(cust)
        }
      } catch (e) {
        toast.error('Failed to load account details')
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [id, navigate])

  const copyAccountNumber = () => {
    navigator.clipboard.writeText(account.accountNumber)
    toast.success('Account number copied!')
  }

  const toggleFreeze = async () => {
    const newStatus = account.status === 'active' ? 'frozen' : 'active'
    setFreezing(true)
    try {
      await updateAccountStatus(id, newStatus)
      await auditService.log({
        staffId: staff.uid,
        action: newStatus === 'frozen' ? 'freeze_account' : 'unfreeze_account',
        targetId: id,
        targetType: 'account',
      })
      setAccount((prev) => ({ ...prev, status: newStatus }))
      toast.success(`Account ${newStatus === 'frozen' ? 'frozen' : 'unfrozen'} successfully`)
    } catch (e) {
      toast.error('Failed to update account status')
    } finally {
      setFreezing(false)
    }
  }

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto space-y-5">
        <div className="skeleton h-8 w-32 rounded-lg" />
        <div className="skeleton h-40 rounded-2xl" />
        <div className="skeleton h-64 rounded-2xl" />
      </div>
    )
  }

  if (!account) return null

  const statusBadge = getStatusBadge(account.status)

  return (
    <div className="max-w-4xl mx-auto space-y-5 animate-fade-in">
      {/* Back */}
      <button
        onClick={() => navigate('/accounts')}
        className="flex items-center gap-2 text-sm text-gray-500 hover:text-gray-700 transition-colors"
      >
        <ArrowLeft className="h-4 w-4" /> Back to Accounts
      </button>

      {/* Account Hero Card */}
      <Card>
        <CardContent>
          <div className="flex flex-col sm:flex-row sm:items-start gap-4 justify-between">
            <div className="flex-1 space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <Badge variant={statusBadge.variant} dot>{statusBadge.label}</Badge>
                <Badge variant={getStatusBadge(account.accountType).variant}>
                  {getStatusBadge(account.accountType).label}
                </Badge>
              </div>
              <div className="flex items-center gap-2 mt-3">
                <h2 className="text-2xl font-mono font-semibold text-gray-900">{account.accountNumber}</h2>
                <button
                  onClick={copyAccountNumber}
                  className="p-1.5 rounded-lg text-gray-400 hover:text-blue-600 hover:bg-blue-50 transition-colors"
                  title="Copy account number"
                >
                  <Copy className="h-4 w-4" />
                </button>
              </div>
              <p className="text-xs text-gray-400">IFSC: {account.ifscCode}</p>
            </div>

            <div className="text-left sm:text-right">
              <p className="text-sm text-gray-500">Available Balance</p>
              <p className="text-3xl font-semibold text-gray-900 mt-1">
                {formatCurrency(account.balance)}
              </p>
              {isManager && (
                <Button
                  variant={account.status === 'active' ? 'outline' : 'success'}
                  size="sm"
                  loading={freezing}
                  onClick={toggleFreeze}
                  className="mt-3"
                >
                  {account.status === 'active'
                    ? <><Snowflake className="h-3.5 w-3.5" /> Freeze</>
                    : <><PlayCircle className="h-3.5 w-3.5" /> Unfreeze</>
                  }
                </Button>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {/* Customer Info */}
        <Card>
          <CardHeader>
            <h3 className="font-semibold text-gray-900 text-sm">Account Holder</h3>
          </CardHeader>
          <CardContent className="space-y-3">
            <Info icon={<User />} label="Name" value={customer?.fullName || '—'} />
            <Info icon={<Hash />} label="Email" value={customer?.email || '—'} />
            <Info icon={<Hash />} label="Phone" value={customer?.phone || '—'} />
            <Info icon={<Hash />} label="PAN" value={customer?.pan || '—'} />
            <Info icon={<Hash />} label="Aadhaar" value={customer?.aadhaarLast4 ? `•••• •••• ${customer.aadhaarLast4}` : '—'} />
          </CardContent>
        </Card>

        {/* Account Meta */}
        <Card className="md:col-span-2">
          <CardHeader>
            <h3 className="font-semibold text-gray-900 text-sm">Account Information</h3>
          </CardHeader>
          <CardContent className="grid grid-cols-2 gap-3">
            <Info icon={<Building2 />} label="Bank" value={account.bankId} />
            <Info icon={<Hash />} label="IFSC" value={account.ifscCode} />
            <Info icon={<Calendar />} label="Opened" value={formatDateTime(account.createdAt)} />
            <Info icon={<Calendar />} label="Last Updated" value={formatDateTime(account.updatedAt)} />
          </CardContent>
        </Card>
      </div>

      {/* Transaction History */}
      <Card>
        <CardHeader>
          <h3 className="font-semibold text-gray-900">Transaction History</h3>
          <p className="text-xs text-gray-400 mt-0.5">{transactions.length} total transactions</p>
        </CardHeader>
        <CardContent className="p-0">
          {transactions.length === 0 ? (
            <EmptyState
              title="No transactions"
              description="Transactions for this account will appear here."
            />
          ) : (
            <div className="divide-y divide-gray-50">
              {transactions.map((txn) => {
                const isCredit = txn.direction === 'credit'
                const statusBadge = getStatusBadge(txn.status)
                return (
                  <div key={txn.transactionId} className="flex items-center gap-4 px-5 py-3.5">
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
                      <p className="text-sm font-medium text-gray-900">
                        {isCredit ? `Received from ${txn.fromBankId}` : `Sent to ${txn.toBankId}`}
                      </p>
                      <p className="text-xs text-gray-400">{formatDateTime(txn.createdAt)} · {txn.mode?.toUpperCase()}</p>
                    </div>
                    <div className="text-right">
                      <p className={cn('text-sm font-semibold', isCredit ? 'text-emerald-600' : 'text-gray-900')}>
                        {isCredit ? '+' : '-'}{formatCurrency(txn.amount)}
                      </p>
                      <Badge variant={statusBadge.variant} className="text-xs">{statusBadge.label}</Badge>
                    </div>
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

function Info({ icon, label, value }) {
  return (
    <div className="space-y-0.5">
      <p className="text-xs text-gray-400">{label}</p>
      <p className="text-sm font-medium text-gray-900 truncate">{value}</p>
    </div>
  )
}
