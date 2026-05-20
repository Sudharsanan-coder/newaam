import { useState, useEffect, useRef } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import {
  Send, Building2, CheckCircle, Clock, AlertCircle,
  ArrowRight, Loader2, ChevronDown,
} from 'lucide-react'
import { toast } from 'sonner'
import { Input } from '@/components/ui/Input'
import { Select } from '@/components/ui/Select'
import { Button } from '@/components/ui/Button'
import { Card, CardHeader, CardContent } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { getAllAccounts, getAccountByNumber } from '@/services/accountService'
import { executeInternalTransfer, debitForInterbankTransfer, updateOutgoingTransactionStatus } from '@/services/transactionService'
import { hubService } from '@/services/hubService'
import { sendMoneySchema } from '@/utils/validators'
import { classifyTransfer, validateTransferMode } from '@/utils/transferRouter'
import { useAuth } from '@/context/AuthContext'
import { BANK_ID, TRANSFER_STATUS } from '@/config/constants'
import { formatCurrency, rupeesToPaise } from '@/utils/formatters'
import { cn } from '@/lib/cn'

const STEPS = [
  { id: 'debit', label: 'Balance deducted' },
  { id: 'hub', label: 'Sent to hub' },
  { id: 'processing', label: 'Destination processing' },
  { id: 'complete', label: 'Settlement complete' },
]

export default function SendMoney() {
  const { staff } = useAuth()
  const [accounts, setAccounts] = useState([])
  const [banks, setBanks] = useState([])
  const [loading, setLoading] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [transferState, setTransferState] = useState(null) // null | 'progress' | 'done' | 'error'
  const [currentStep, setCurrentStep] = useState(0)
  const [transferError, setTransferError] = useState('')
  const [selectedAccount, setSelectedAccount] = useState(null)
  const unsubRef = useRef(null)

  const { register, handleSubmit, watch, setValue, reset, formState: { errors } } = useForm({
    resolver: zodResolver(sendMoneySchema),
    defaultValues: { destinationBankId: BANK_ID, mode: 'imps' },
  })

  const watchFrom = watch('fromAccountId')
  const watchDestBank = watch('destinationBankId')
  const watchAmount = watch('amount')

  const { isInternal, availableModes } = classifyTransfer(watchDestBank)

  useEffect(() => {
    async function load() {
      const [accts, b] = await Promise.all([getAllAccounts(), hubService.getHubBanks()])
      setAccounts(accts.filter((a) => a.status === 'active'))
      setBanks(b)
      setLoading(false)
    }
    load()
  }, [])

  useEffect(() => {
    if (watchFrom) {
      const acct = accounts.find((a) => a.accountId === watchFrom)
      setSelectedAccount(acct || null)
    }
  }, [watchFrom, accounts])

  // Auto-set mode when transfer type changes
  useEffect(() => {
    if (isInternal) setValue('mode', 'internal')
    else setValue('mode', 'imps')
  }, [isInternal, setValue])

  const onSubmit = async (data) => {
    const amountPaise = rupeesToPaise(data.amount)

    // Validate balance
    if (!selectedAccount || selectedAccount.balance < amountPaise) {
      toast.error('Insufficient balance')
      return
    }

    // Validate mode
    const modeCheck = validateTransferMode(data.mode, isInternal)
    if (!modeCheck.valid) {
      toast.error(modeCheck.error)
      return
    }

    setIsSubmitting(true)
    setTransferError('')

    try {
      if (isInternal) {
        // Internal transfer
        const destAccount = await getAccountByNumber(data.toAccountNumber)
        if (!destAccount) throw new Error('Destination account not found in this bank')

        await executeInternalTransfer({
          fromAccountId: data.fromAccountId,
          toAccountId: destAccount.accountId,
          amount: amountPaise,
          mode: data.mode,
          staffId: staff.uid,
          remarks: data.remarks,
        })
        toast.success(`₹${data.amount} transferred successfully!`)
        reset()
        setSelectedAccount(null)
      } else {
        // Interbank transfer
        setTransferState('progress')
        setCurrentStep(0)

        // Step 1: Debit sender
        let toAccountId = data.toAccountNumber // We use account number as ID for interbank
        const transferId = await debitForInterbankTransfer({
          fromAccountId: data.fromAccountId,
          toAccountId: data.toAccountNumber, // stored as account number for interbank lookup
          toBankId: data.destinationBankId,
          amount: amountPaise,
          mode: data.mode,
          staffId: staff.uid,
          remarks: data.remarks,
        })
        setCurrentStep(1)

        // Step 2: Write to hub
        await hubService.writeHubTransfer({
          transferId,
          fromBankId: BANK_ID,
          toBankId: data.destinationBankId,
          fromAccountId: data.fromAccountId,
          toAccountId: data.toAccountNumber,
          amount: amountPaise,
          mode: data.mode,
        })
        setCurrentStep(2)

        // Step 3: Watch hub for status updates
        unsubRef.current = hubService.listenTransferStatus(transferId, async (t) => {
          if (t.status === TRANSFER_STATUS.COMPLETED) {
            unsubRef.current?.()
            await updateOutgoingTransactionStatus(transferId, TRANSFER_STATUS.COMPLETED)
            setCurrentStep(3)
            setTransferState('done')
          } else if (t.status === TRANSFER_STATUS.FAILED) {
            unsubRef.current?.()
            await updateOutgoingTransactionStatus(transferId, TRANSFER_STATUS.FAILED, t.failureReason)
            setTransferError(t.failureReason || 'Transfer failed at destination')
            setTransferState('error')
          }
        })
      }
    } catch (err) {
      setTransferError(err.message || 'Transfer failed')
      setTransferState('error')
      toast.error(err.message || 'Transfer failed')
    } finally {
      setIsSubmitting(false)
    }
  }

  // Cleanup listener on unmount
  useEffect(() => () => unsubRef.current?.(), [])

  const bankOptions = [
    { value: BANK_ID, label: `${BANK_ID} (This Bank — Internal)` },
    ...banks.filter((b) => b.bankId !== BANK_ID).map((b) => ({
      value: b.bankId,
      label: `${b.bankName} (${b.bankId})`,
    })),
  ]

  const modeOptions = availableModes.map((m) => ({
    value: m,
    label: m === 'internal' ? 'Internal (same bank)' : m.toUpperCase(),
  }))

  return (
    <div className="max-w-2xl mx-auto space-y-5 animate-fade-in">
      <div>
        <h2 className="text-xl font-semibold text-gray-900">Send Money</h2>
        <p className="text-sm text-gray-500 mt-0.5">Transfer funds instantly via IMPS or NEFT</p>
      </div>

      {/* Progress Tracker */}
      {transferState && (
        <Card className="border-0 bg-gradient-to-br from-blue-50 to-indigo-50">
          <CardContent>
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-gray-900">Transfer Progress</h3>
              {transferState === 'done' && <Badge variant="success" dot>Completed</Badge>}
              {transferState === 'error' && <Badge variant="danger">Failed</Badge>}
              {transferState === 'progress' && <Badge variant="warning" dot>In Progress</Badge>}
            </div>

            <div className="space-y-3">
              {STEPS.map((step, i) => {
                const isDone = i < currentStep || transferState === 'done'
                const isActive = i === currentStep && transferState === 'progress'
                const isFailed = transferState === 'error' && i === currentStep

                return (
                  <div key={step.id} className="flex items-center gap-3">
                    <div className={cn(
                      'h-7 w-7 rounded-full flex items-center justify-center flex-shrink-0 transition-all',
                      isDone ? 'bg-emerald-500' : isActive ? 'bg-blue-500' : isFailed ? 'bg-red-500' : 'bg-gray-200'
                    )}>
                      {isDone ? <CheckCircle className="h-4 w-4 text-white" /> :
                       isActive ? <Loader2 className="h-4 w-4 text-white animate-spin" /> :
                       isFailed ? <AlertCircle className="h-4 w-4 text-white" /> :
                       <Clock className="h-3.5 w-3.5 text-gray-400" />}
                    </div>
                    <span className={cn(
                      'text-sm',
                      isDone ? 'text-emerald-700 font-medium' :
                      isActive ? 'text-blue-700 font-medium' :
                      isFailed ? 'text-red-600 font-medium' :
                      'text-gray-400'
                    )}>
                      {step.label}
                    </span>
                  </div>
                )
              })}
            </div>

            {transferError && (
              <div className="mt-4 p-3 rounded-xl bg-red-50 border border-red-100">
                <p className="text-sm text-red-600">{transferError}</p>
              </div>
            )}

            {(transferState === 'done' || transferState === 'error') && (
              <Button
                variant="outline"
                fullWidth
                className="mt-4"
                onClick={() => {
                  setTransferState(null)
                  setCurrentStep(0)
                  setTransferError('')
                  reset()
                  setSelectedAccount(null)
                }}
              >
                New Transfer
              </Button>
            )}
          </CardContent>
        </Card>
      )}

      {/* Transfer Form */}
      {!transferState && (
        <form onSubmit={handleSubmit(onSubmit)}>
          <Card>
            <CardHeader>
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-xl bg-blue-50">
                  <Send className="h-5 w-5 text-blue-600" />
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900">Transfer Details</h3>
                  <p className="text-xs text-gray-500">
                    {isInternal ? 'Internal (same bank) transfer' : 'Interbank transfer via hub'}
                  </p>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Source Account */}
              <Select
                label="From Account"
                placeholder="Select source account"
                options={loading ? [] : accounts.map((a) => ({
                  value: a.accountId,
                  label: `${a.accountNumber} — ${formatCurrency(a.balance)}`,
                }))}
                error={errors.fromAccountId?.message}
                {...register('fromAccountId')}
              />

              {selectedAccount && (
                <div className="flex items-center gap-3 p-3 rounded-xl bg-blue-50 border border-blue-100">
                  <div className="h-8 w-8 rounded-full bg-blue-100 flex items-center justify-center">
                    <Building2 className="h-4 w-4 text-blue-600" />
                  </div>
                  <div>
                    <p className="text-xs text-blue-600 font-medium">Available Balance</p>
                    <p className="text-sm font-semibold text-blue-900">{formatCurrency(selectedAccount.balance)}</p>
                  </div>
                </div>
              )}

              {/* Destination */}
              <Select
                label="Destination Bank"
                options={bankOptions}
                error={errors.destinationBankId?.message}
                {...register('destinationBankId')}
              />

              <Input
                label="Recipient Account Number"
                placeholder="Enter destination account number"
                error={errors.toAccountNumber?.message}
                {...register('toAccountNumber')}
              />

              <div className="grid grid-cols-2 gap-4">
                <Input
                  label="Amount (₹)"
                  type="number"
                  min="1"
                  step="0.01"
                  placeholder="0.00"
                  error={errors.amount?.message}
                  {...register('amount')}
                />
                <Select
                  label="Transfer Mode"
                  options={modeOptions}
                  error={errors.mode?.message}
                  {...register('mode')}
                />
              </div>

              <Input
                label="Remarks (optional)"
                placeholder="Add a note for this transfer"
                error={errors.remarks?.message}
                {...register('remarks')}
              />

              {/* Amount summary */}
              {watchAmount && parseFloat(watchAmount) > 0 && (
                <div className="p-3 rounded-xl bg-gray-50 border border-gray-100">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-500">Transfer Amount</span>
                    <span className="font-semibold">{formatCurrency(rupeesToPaise(watchAmount))}</span>
                  </div>
                  <div className="flex justify-between text-sm mt-1">
                    <span className="text-gray-500">Mode</span>
                    <Badge variant="info">{watch('mode')?.toUpperCase()}</Badge>
                  </div>
                </div>
              )}

              <Button type="submit" fullWidth size="lg" loading={isSubmitting}>
                <Send className="h-4 w-4" />
                {isSubmitting ? 'Processing…' : 'Send Money'}
              </Button>
            </CardContent>
          </Card>
        </form>
      )}
    </div>
  )
}
