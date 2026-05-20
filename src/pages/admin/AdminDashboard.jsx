import { useState, useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import {
  ShieldCheck, Plus, Users, ToggleLeft, ToggleRight,
  RefreshCw, CheckCircle, CreditCard, History, UserPlus,
  Building2, Wifi,
} from 'lucide-react'
import { toast } from 'sonner'
import { Card, CardHeader, CardContent } from '@/components/ui/Card'
import { Badge, getStatusBadge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Select } from '@/components/ui/Select'
import { Modal } from '@/components/ui/Modal'
import { StatCard } from '@/components/ui/StatCard'
import { TableSkeleton } from '@/components/ui/Skeleton'
import { EmptyState } from '@/components/ui/EmptyState'
import { createStaff, getAllStaff, toggleStaffActive, getSystemStats } from '@/services/staffService'
import { hubService } from '@/services/hubService'
import { auditService } from '@/services/auditService'
import { createStaffSchema } from '@/utils/validators'
import { useAuth } from '@/context/AuthContext'
import { BANK_NAME, BANK_ID, IFSC_CODE } from '@/config/constants'
import { formatDate } from '@/utils/formatters'
import { cn } from '@/lib/cn'

export default function AdminDashboard() {
  const { staff: currentStaff } = useAuth()
  const [staffList, setStaffList] = useState([])
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)
  const [showAddStaff, setShowAddStaff] = useState(false)
  const [syncing, setSyncing] = useState(false)
  const [syncDone, setSyncDone] = useState(false)
  const [togglingId, setTogglingId] = useState(null)

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(createStaffSchema) })

  const load = async () => {
    setLoading(true)
    try {
      const [s, st] = await Promise.all([getAllStaff(), getSystemStats()])
      setStaffList(s.sort((a, b) => (b.createdAt?.toMillis?.() || 0) - (a.createdAt?.toMillis?.() || 0)))
      setStats(st)
    } catch (e) {
      toast.error('Failed to load admin data')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  const onCreateStaff = async (data) => {
    try {
      const uid = await createStaff(data)
      await auditService.log({
        staffId: currentStaff.uid,
        action: 'create_staff',
        targetId: uid,
        targetType: 'staff',
      })
      toast.success(`Staff member ${data.name} created successfully`)
      setShowAddStaff(false)
      reset()
      await load()
    } catch (err) {
      toast.error(err.message || 'Failed to create staff member')
    }
  }

  const handleToggleActive = async (uid, currentStatus) => {
    setTogglingId(uid)
    try {
      await toggleStaffActive(uid, !currentStatus)
      await auditService.log({
        staffId: currentStaff.uid,
        action: currentStatus ? 'deactivate_staff' : 'activate_staff',
        targetId: uid,
        targetType: 'staff',
      })
      setStaffList((prev) =>
        prev.map((s) => (s.uid === uid ? { ...s, isActive: !currentStatus } : s))
      )
      toast.success(`Staff ${currentStatus ? 'deactivated' : 'activated'}`)
    } catch {
      toast.error('Failed to update staff status')
    } finally {
      setTogglingId(null)
    }
  }

  const handleSyncHub = async () => {
    setSyncing(true)
    try {
      await hubService.syncBankToHub()
      await auditService.log({
        staffId: currentStaff.uid,
        action: 'sync_bank_hub',
        targetId: BANK_ID,
        targetType: 'bank',
      })
      setSyncDone(true)
      toast.success(`${BANK_NAME} registered in shared hub`)
      setTimeout(() => setSyncDone(false), 4000)
    } catch (err) {
      toast.error('Hub sync failed: ' + err.message)
    } finally {
      setSyncing(false)
    }
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 className="text-xl font-semibold text-gray-900">Admin Dashboard</h2>
          <p className="text-sm text-gray-500 mt-0.5">{BANK_NAME} — System Administration</p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant={syncDone ? 'success' : 'outline'}
            size="sm"
            loading={syncing}
            onClick={handleSyncHub}
          >
            {syncDone
              ? <><CheckCircle className="h-4 w-4" /> Synced!</>
              : <><Wifi className="h-4 w-4" /> Sync Bank to Hub</>
            }
          </Button>
          <Button size="sm" onClick={() => setShowAddStaff(true)}>
            <UserPlus className="h-4 w-4" /> Add Staff
          </Button>
        </div>
      </div>

      {/* System Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          loading={loading}
          title="Total Accounts"
          value={stats?.totalAccounts?.toLocaleString() || '0'}
          icon={<CreditCard className="h-5 w-5" />}
          iconBg="bg-blue-50"
          iconColor="text-blue-600"
        />
        <StatCard
          loading={loading}
          title="Total Customers"
          value={stats?.totalCustomers?.toLocaleString() || '0'}
          icon={<Users className="h-5 w-5" />}
          iconBg="bg-emerald-50"
          iconColor="text-emerald-600"
        />
        <StatCard
          loading={loading}
          title="Total Transactions"
          value={stats?.totalTransactions?.toLocaleString() || '0'}
          icon={<History className="h-5 w-5" />}
          iconBg="bg-purple-50"
          iconColor="text-purple-600"
        />
        <StatCard
          loading={loading}
          title="Staff Members"
          value={staffList.length.toLocaleString()}
          icon={<ShieldCheck className="h-5 w-5" />}
          iconBg="bg-amber-50"
          iconColor="text-amber-600"
        />
      </div>

      {/* Bank Identity Card */}
      <Card>
        <CardHeader>
          <h3 className="font-semibold text-gray-900 flex items-center gap-2">
            <Building2 className="h-4 w-4 text-gray-400" /> Bank Identity
          </h3>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {[
              { label: 'Bank Name', value: BANK_NAME },
              { label: 'Bank ID', value: BANK_ID },
              { label: 'IFSC Code', value: IFSC_CODE },
              { label: 'Hub Status', value: syncDone ? 'Synced' : 'Click Sync', badge: syncDone ? 'success' : 'warning' },
            ].map(({ label, value, badge }) => (
              <div key={label} className="space-y-1">
                <p className="text-xs text-gray-400">{label}</p>
                {badge
                  ? <Badge variant={badge}>{value}</Badge>
                  : <p className="text-sm font-semibold text-gray-900 font-mono">{value}</p>
                }
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Staff Table */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-gray-900">Staff Members</h3>
            <button
              onClick={load}
              className="p-1.5 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors"
            >
              <RefreshCw className="h-4 w-4" />
            </button>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {loading ? (
            <div className="p-6"><TableSkeleton rows={4} cols={4} /></div>
          ) : staffList.length === 0 ? (
            <EmptyState
              icon={<Users className="h-8 w-8" />}
              title="No staff members"
              description="Add your first staff member to get started."
              action={
                <Button size="sm" onClick={() => setShowAddStaff(true)}>
                  <UserPlus className="h-4 w-4" /> Add Staff
                </Button>
              }
            />
          ) : (
            <>
              <div className="hidden md:grid grid-cols-5 gap-4 px-6 py-3 border-b border-gray-50 text-xs font-semibold text-gray-400 uppercase tracking-wider">
                <span className="col-span-2">Staff Member</span>
                <span>Role</span>
                <span>Joined</span>
                <span>Status</span>
              </div>
              <div className="divide-y divide-gray-50">
                {staffList.map((s) => {
                  const roleBadge = getStatusBadge(s.role)
                  const isSelf = s.uid === currentStaff.uid
                  return (
                    <div
                      key={s.uid}
                      className="grid grid-cols-1 md:grid-cols-5 gap-2 md:gap-4 items-center px-6 py-4"
                    >
                      <div className="col-span-1 md:col-span-2 flex items-center gap-3">
                        <div className="h-9 w-9 rounded-full bg-gradient-to-br from-blue-400 to-blue-600 flex items-center justify-center flex-shrink-0">
                          <span className="text-sm font-semibold text-white">
                            {s.name?.charAt(0)?.toUpperCase() || '?'}
                          </span>
                        </div>
                        <div>
                          <p className="text-sm font-medium text-gray-900">
                            {s.name} {isSelf && <span className="text-xs text-gray-400">(you)</span>}
                          </p>
                          <p className="text-xs text-gray-400">{s.email}</p>
                        </div>
                      </div>
                      <div><Badge variant={roleBadge.variant}>{roleBadge.label}</Badge></div>
                      <div className="text-sm text-gray-500">{formatDate(s.createdAt)}</div>
                      <div className="flex items-center justify-between">
                        <Badge variant={s.isActive ? 'success' : 'neutral'} dot>
                          {s.isActive ? 'Active' : 'Inactive'}
                        </Badge>
                        {!isSelf && (
                          <button
                            onClick={() => handleToggleActive(s.uid, s.isActive)}
                            disabled={togglingId === s.uid}
                            className={cn(
                              'p-1.5 rounded-lg transition-colors',
                              s.isActive
                                ? 'text-emerald-500 hover:bg-emerald-50'
                                : 'text-gray-400 hover:bg-gray-100'
                            )}
                            title={s.isActive ? 'Deactivate' : 'Activate'}
                          >
                            {togglingId === s.uid ? (
                              <div className="h-5 w-5 border-2 border-current border-t-transparent rounded-full animate-spin" />
                            ) : s.isActive ? (
                              <ToggleRight className="h-5 w-5" />
                            ) : (
                              <ToggleLeft className="h-5 w-5" />
                            )}
                          </button>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {/* Add Staff Modal */}
      <Modal
        open={showAddStaff}
        onClose={() => { setShowAddStaff(false); reset() }}
        title="Add Staff Member"
        size="md"
      >
        <form onSubmit={handleSubmit(onCreateStaff)} className="space-y-4">
          <Input
            label="Full Name"
            placeholder="Jane Doe"
            error={errors.name?.message}
            {...register('name')}
          />
          <Input
            label="Email Address"
            type="email"
            placeholder="jane@sribank.com"
            error={errors.email?.message}
            {...register('email')}
          />
          <Input
            label="Password"
            type="password"
            placeholder="Minimum 8 chars, 1 uppercase, 1 number"
            error={errors.password?.message}
            {...register('password')}
          />
          <Select
            label="Role"
            placeholder="Select a role"
            options={[
              { value: 'teller', label: 'Teller — Basic operations' },
              { value: 'manager', label: 'Manager — Account management + KYC' },
              { value: 'admin', label: 'Admin — Full system access' },
            ]}
            error={errors.role?.message}
            {...register('role')}
          />
          <div className="flex gap-3 pt-2">
            <Button
              type="button"
              variant="outline"
              fullWidth
              onClick={() => { setShowAddStaff(false); reset() }}
            >
              Cancel
            </Button>
            <Button type="submit" fullWidth loading={isSubmitting}>
              {isSubmitting ? 'Creating…' : 'Create Staff'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
