import { useState, useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { Building, Plus, Edit2, Trash2, Save, X, Settings } from 'lucide-react'
import { toast } from 'sonner'
import { Card, CardHeader, CardContent } from '@/components/ui/Card'
import { Input } from '@/components/ui/Input'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { EmptyState } from '@/components/ui/EmptyState'
import { TableSkeleton } from '@/components/ui/Skeleton'
import { getOtherBanks, upsertOtherBank, deleteOtherBank, setTransferLimit } from '@/services/bankManagementService'
import { getAllAccounts } from '@/services/accountService'
import { auditService } from '@/services/auditService'
import { useAuth } from '@/context/AuthContext'
import { formatCurrency } from '@/utils/formatters'

export default function BankManagement() {
  const { staff } = useAuth()
  const [banks, setBanks] = useState([])
  const [accounts, setAccounts] = useState([])
  const [loading, setLoading] = useState(true)
  const [showBankModal, setShowBankModal] = useState(false)
  const [showLimitModal, setShowLimitModal] = useState(false)
  const [editBank, setEditBank] = useState(null)
  const [selectedAccount, setSelectedAccount] = useState(null)
  const [limitValue, setLimitValue] = useState('')
  const [saving, setSaving] = useState(false)

  const { register, handleSubmit, reset, setValue, formState: { errors, isSubmitting } } = useForm()

  const load = async () => {
    setLoading(true)
    const [b, a] = await Promise.all([getOtherBanks(), getAllAccounts()])
    setBanks(b)
    setAccounts(a)
    setLoading(false)
  }

  useEffect(() => { load() }, [])

  const openEdit = (bank) => {
    setEditBank(bank)
    setValue('bankName', bank.bankName)
    setValue('ifscCode', bank.ifscCode)
    setValue('address', bank.address)
    setValue('city', bank.city)
    setValue('phone', bank.phone)
    setShowBankModal(true)
  }

  const openAdd = () => {
    setEditBank(null)
    reset()
    setShowBankModal(true)
  }

  const onSaveBank = async (data) => {
    try {
      await upsertOtherBank({ ...data, id: editBank?.id })
      await auditService.log({ staffId: staff.uid, action: editBank ? 'update_bank' : 'add_bank', targetId: data.ifscCode, targetType: 'bank' })
      toast.success(`Bank ${editBank ? 'updated' : 'added'} successfully`)
      setShowBankModal(false)
      reset()
      await load()
    } catch (err) {
      toast.error(err.message || 'Failed to save bank')
    }
  }

  const handleDelete = async (id, bankName) => {
    if (!window.confirm(`Delete ${bankName}?`)) return
    await deleteOtherBank(id)
    await auditService.log({ staffId: staff.uid, action: 'delete_bank', targetId: id, targetType: 'bank' })
    toast.success('Bank removed')
    await load()
  }

  const handleSetLimit = async () => {
    if (!selectedAccount || !limitValue) return
    setSaving(true)
    try {
      await setTransferLimit(selectedAccount.accountId, parseFloat(limitValue))
      await auditService.log({ staffId: staff.uid, action: 'set_transfer_limit', targetId: selectedAccount.accountId, targetType: 'account' })
      toast.success(`Transfer limit set to ₹${limitValue} for account ${selectedAccount.accountNumber}`)
      setShowLimitModal(false)
      setLimitValue('')
      setSelectedAccount(null)
      await load()
    } catch (err) {
      toast.error(err.message || 'Failed to set limit')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 className="text-xl font-semibold text-gray-900">Bank Management</h2>
          <p className="text-sm text-gray-500 mt-0.5">Manage other banks and customer transfer limits</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => setShowLimitModal(true)}>
            <Settings className="h-4 w-4" /> Transfer Limits
          </Button>
          <Button size="sm" onClick={openAdd}>
            <Plus className="h-4 w-4" /> Add Bank
          </Button>
        </div>
      </div>

      {/* Banks Table */}
      <Card>
        <CardHeader>
          <h3 className="font-semibold text-gray-900">Other Banks Directory</h3>
          <p className="text-xs text-gray-400 mt-0.5">IFSC codes, addresses and contact details</p>
        </CardHeader>
        <CardContent className="p-0">
          {loading ? <div className="p-6"><TableSkeleton rows={4} cols={4} /></div> :
           banks.length === 0 ? (
            <EmptyState icon={<Building className="h-8 w-8" />} title="No banks added" description="Add other bank details for reference and routing."
              action={<Button size="sm" onClick={openAdd}><Plus className="h-4 w-4" /> Add Bank</Button>} />
          ) : (
            <>
              <div className="hidden md:grid grid-cols-5 gap-4 px-6 py-3 border-b border-gray-50 text-xs font-semibold text-gray-400 uppercase tracking-wider">
                <span className="col-span-2">Bank Name</span>
                <span>IFSC Code</span>
                <span>City</span>
                <span>Actions</span>
              </div>
              <div className="divide-y divide-gray-50">
                {banks.map((bank) => (
                  <div key={bank.id} className="grid grid-cols-1 md:grid-cols-5 gap-2 md:gap-4 items-center px-6 py-4">
                    <div className="col-span-2">
                      <p className="text-sm font-medium text-gray-900">{bank.bankName}</p>
                      <p className="text-xs text-gray-400">{bank.address}</p>
                    </div>
                    <p className="text-sm font-mono text-gray-700">{bank.ifscCode}</p>
                    <p className="text-sm text-gray-700">{bank.city || '—'}</p>
                    <div className="flex items-center gap-2">
                      <Button size="icon-sm" variant="ghost" onClick={() => openEdit(bank)}>
                        <Edit2 className="h-3.5 w-3.5" />
                      </Button>
                      <Button size="icon-sm" variant="ghost" onClick={() => handleDelete(bank.id, bank.bankName)}>
                        <Trash2 className="h-3.5 w-3.5 text-red-400" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {/* Transfer Limits Table */}
      <Card>
        <CardHeader>
          <h3 className="font-semibold text-gray-900">Transfer Limits by Account</h3>
        </CardHeader>
        <CardContent className="p-0">
          <div className="divide-y divide-gray-50">
            {accounts.map((a) => (
              <div key={a.accountId} className="flex items-center gap-4 px-6 py-3.5">
                <div className="flex-1">
                  <p className="text-sm font-medium text-gray-900">{a.accountNumber}</p>
                  <p className="text-xs text-gray-400 capitalize">{a.accountType}</p>
                </div>
                <div className="text-right">
                  <p className="text-xs text-gray-400">Limit</p>
                  <p className="text-sm font-semibold text-gray-900">
                    {a.transferLimit ? formatCurrency(a.transferLimit) : 'Not set'}
                  </p>
                </div>
                <Button size="sm" variant="outline" onClick={() => { setSelectedAccount(a); setLimitValue(a.transferLimit ? (a.transferLimit / 100).toString() : ''); setShowLimitModal(true) }}>
                  <Edit2 className="h-3.5 w-3.5" /> Set
                </Button>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Add/Edit Bank Modal */}
      <Modal open={showBankModal} onClose={() => { setShowBankModal(false); reset() }} title={editBank ? 'Edit Bank' : 'Add Bank'} size="md">
        <form onSubmit={handleSubmit(onSaveBank)} className="space-y-4">
          <Input label="Bank Name" placeholder="State Bank of India" error={errors.bankName?.message} {...register('bankName', { required: 'Required' })} />
          <Input label="IFSC Code" placeholder="SBIN0001234" error={errors.ifscCode?.message} {...register('ifscCode', { required: 'Required' })} />
          <Input label="Address" placeholder="Branch address" {...register('address')} />
          <div className="grid grid-cols-2 gap-4">
            <Input label="City" placeholder="Mumbai" {...register('city')} />
            <Input label="Phone" placeholder="022-12345678" {...register('phone')} />
          </div>
          <div className="flex gap-3">
            <Button type="button" variant="outline" fullWidth onClick={() => { setShowBankModal(false); reset() }}>Cancel</Button>
            <Button type="submit" fullWidth loading={isSubmitting}><Save className="h-4 w-4" /> Save</Button>
          </div>
        </form>
      </Modal>

      {/* Transfer Limit Modal */}
      <Modal open={showLimitModal && !showBankModal} onClose={() => { setShowLimitModal(false); setSelectedAccount(null); setLimitValue('') }} title="Set Transfer Limit" size="sm">
        <div className="space-y-4">
          {selectedAccount && (
            <div className="bg-gray-50 rounded-xl p-3">
              <p className="text-xs text-gray-400">Account</p>
              <p className="text-sm font-semibold text-gray-900">{selectedAccount.accountNumber}</p>
            </div>
          )}
          <Input
            label="Transfer Limit (₹)"
            type="number"
            min="1000"
            step="1000"
            placeholder="50000"
            value={limitValue}
            onChange={(e) => setLimitValue(e.target.value)}
            hint="Maximum amount allowed per transfer"
          />
          <div className="flex gap-3">
            <Button variant="outline" fullWidth onClick={() => setShowLimitModal(false)}>Cancel</Button>
            <Button fullWidth loading={saving} onClick={handleSetLimit}>Set Limit</Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
