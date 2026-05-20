import { useState, useEffect } from 'react'
import { UserCheck, UserX, Clock, Search, Eye, ExternalLink } from 'lucide-react'
import { toast } from 'sonner'
import { Card, CardHeader, CardContent } from '@/components/ui/Card'
import { Badge, getStatusBadge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { EmptyState } from '@/components/ui/EmptyState'
import { TableSkeleton } from '@/components/ui/Skeleton'
import { getRegistrations, reviewRegistration } from '@/services/registrationService'
import { sendAccountStatusEmail } from '@/services/emailService'
import { auditService } from '@/services/auditService'
import { useAuth } from '@/context/AuthContext'
import { BANK_NAME } from '@/config/constants'
import { formatDateTime } from '@/utils/formatters'
import { cn } from '@/lib/cn'

const FILTERS = ['all', 'pending', 'approved', 'hold', 'rejected']

export default function RegistrationRequests() {
  const { staff } = useAuth()
  const [registrations, setRegistrations] = useState([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('pending')
  const [search, setSearch] = useState('')
  const [selected, setSelected] = useState(null)
  const [note, setNote] = useState('')
  const [processing, setProcessing] = useState(false)

  const load = async () => {
    setLoading(true)
    const regs = await getRegistrations(filter)
    setRegistrations(regs)
    setLoading(false)
  }

  useEffect(() => { load() }, [filter])

  const handleAction = async (action) => {
    if (!selected) return
    setProcessing(true)
    try {
      const result = await reviewRegistration(selected.regId, action, note, staff.uid)

      // Send email notification
      await sendAccountStatusEmail(action, {
        customerName: selected.fullName,
        customerEmail: selected.email,
        accountNumber: result.accountNumber || '',
        bankName: BANK_NAME,
        reason: note,
      })

      await auditService.log({
        staffId: staff.uid,
        action: `registration_${action}`,
        targetId: selected.regId,
        targetType: 'registration',
      })

      toast.success(`Application ${action}. Email sent to ${selected.email}.`)
      setSelected(null)
      setNote('')
      await load()
    } catch (err) {
      toast.error(err.message || 'Action failed')
    } finally {
      setProcessing(false)
    }
  }

  const filtered = registrations.filter((r) => {
    const q = search.toLowerCase()
    return !q || r.fullName?.toLowerCase().includes(q) || r.email?.toLowerCase().includes(q) || r.pan?.toLowerCase().includes(q)
  })

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 className="text-xl font-semibold text-gray-900">Account Requests</h2>
          <p className="text-sm text-gray-500 mt-0.5">Review and approve customer registration applications</p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
          <input
            type="text"
            placeholder="Search by name, email, PAN…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-gray-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <div className="flex gap-2 overflow-x-auto">
          {FILTERS.map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={cn(
                'px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap capitalize transition-colors',
                filter === f ? 'bg-blue-600 text-white' : 'bg-white border border-gray-200 text-gray-600 hover:bg-gray-50'
              )}
            >{f}</button>
          ))}
        </div>
      </div>

      <Card>
        {loading ? (
          <div className="p-6"><TableSkeleton rows={5} cols={5} /></div>
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={<UserCheck className="h-8 w-8" />}
            title="No applications found"
            description={filter === 'pending' ? 'No pending applications to review.' : 'No applications match this filter.'}
          />
        ) : (
          <>
            <div className="hidden md:grid grid-cols-5 gap-4 px-6 py-3 border-b border-gray-50 text-xs font-semibold text-gray-400 uppercase tracking-wider">
              <span className="col-span-2">Applicant</span>
              <span>Account Type</span>
              <span>Submitted</span>
              <span>Status</span>
            </div>
            <div className="divide-y divide-gray-50">
              {filtered.map((reg) => {
                const statusBadge = getStatusBadge(reg.status)
                return (
                  <div key={reg.regId} className="grid grid-cols-1 md:grid-cols-5 gap-2 md:gap-4 items-center px-6 py-4">
                    <div className="col-span-1 md:col-span-2">
                      <p className="text-sm font-medium text-gray-900">{reg.fullName}</p>
                      <p className="text-xs text-gray-400">{reg.email}</p>
                    </div>
                    <div className="text-sm text-gray-700 capitalize">{reg.accountType}</div>
                    <div className="text-xs text-gray-500">{formatDateTime(reg.createdAt)}</div>
                    <div className="flex items-center justify-between gap-2">
                      <Badge variant={statusBadge.variant} dot>{statusBadge.label}</Badge>
                      <Button size="icon-sm" variant="ghost" onClick={() => { setSelected(reg); setNote('') }}>
                        <Eye className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                )
              })}
            </div>
          </>
        )}
      </Card>

      {/* Review Modal */}
      <Modal open={!!selected} onClose={() => setSelected(null)} title="Review Application" size="lg">
        {selected && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              {[
                ['Full Name', selected.fullName],
                ['Email', selected.email],
                ['Phone', selected.phone],
                ['PAN', selected.pan],
                ['Aadhaar Last 4', `••••${selected.aadhaarLast4}`],
                ['Account Type', selected.accountType],
                ['Date of Birth', selected.dob],
                ['Address', selected.address],
              ].map(([label, value]) => (
                <div key={label} className="bg-gray-50 rounded-xl p-3">
                  <p className="text-xs text-gray-400">{label}</p>
                  <p className="text-sm font-medium text-gray-900 mt-0.5">{value || '—'}</p>
                </div>
              ))}
            </div>

            {/* Documents */}
            {selected.documents?.length > 0 && (
              <div>
                <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Documents</p>
                <div className="space-y-2">
                  {selected.documents.map((d, i) => (
                    <a
                      key={i}
                      href={d.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-2 p-2.5 rounded-xl border border-gray-100 hover:bg-gray-50 text-sm text-blue-600"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      {d.name}
                    </a>
                  ))}
                </div>
              </div>
            )}

            {/* Admin Note */}
            {selected.status === 'pending' && (
              <>
                <div className="space-y-1.5">
                  <label className="block text-sm font-medium text-gray-700">Note / Reason (optional)</label>
                  <textarea
                    rows={2}
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Add a reason for hold or rejection…"
                    className="block w-full rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div className="flex gap-3">
                  <Button variant="success" fullWidth loading={processing} onClick={() => handleAction('approved')}>
                    <UserCheck className="h-4 w-4" /> Approve
                  </Button>
                  <Button variant="outline" fullWidth loading={processing} onClick={() => handleAction('hold')}>
                    <Clock className="h-4 w-4" /> Hold
                  </Button>
                  <Button variant="danger" fullWidth loading={processing} onClick={() => handleAction('rejected')}>
                    <UserX className="h-4 w-4" /> Reject
                  </Button>
                </div>
                <p className="text-xs text-gray-400 text-center">An email notification will be automatically sent to the applicant.</p>
              </>
            )}

            {selected.status !== 'pending' && (
              <div className="p-3 bg-gray-50 rounded-xl">
                <p className="text-xs text-gray-400">Admin Note</p>
                <p className="text-sm text-gray-700">{selected.adminNote || 'No note added'}</p>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  )
}
