import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { CheckCircle, Calculator } from 'lucide-react'
import { toast } from 'sonner'
import { Card, CardHeader, CardContent } from '@/components/ui/Card'
import { Input } from '@/components/ui/Input'
import { Select } from '@/components/ui/Select'
import { Button } from '@/components/ui/Button'
import { getAllAccounts, getCustomerById } from '@/services/accountService'
import { applyForLoan, calculateEMI, LOAN_TYPES } from '@/services/loanService'
import { useAuth } from '@/context/AuthContext'
import { formatCurrency, rupeesToPaise } from '@/utils/formatters'
import { cn } from '@/lib/cn'

const schema = z.object({
  accountId: z.string().min(1, 'Select an account'),
  loanType: z.string().min(1, 'Select loan type'),
  amountRupees: z.string().refine((v) => parseFloat(v) > 0, 'Enter a valid amount'),
  tenureMonths: z.string().refine((v) => parseInt(v) >= 3, 'Minimum 3 months'),
  purpose: z.string().min(5, 'Describe the purpose'),
})

export default function ApplyLoan() {
  const { staff } = useAuth()
  const navigate = useNavigate()
  const [accounts, setAccounts] = useState([])
  const [loading, setLoading] = useState(true)
  const [submitted, setSubmitted] = useState(false)
  const [emiPreview, setEmiPreview] = useState(null)

  const { register, handleSubmit, watch, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { loanType: 'personal', tenureMonths: '12' },
  })

  const watchAmount = watch('amountRupees')
  const watchTenure = watch('tenureMonths')
  const watchType = watch('loanType')

  useEffect(() => {
    getAllAccounts().then((a) => {
      setAccounts(a.filter((acc) => acc.status === 'active'))
      setLoading(false)
    })
  }, [])

  useEffect(() => {
    const loanTypeDef = LOAN_TYPES.find((lt) => lt.value === watchType)
    const amount = parseFloat(watchAmount)
    const tenure = parseInt(watchTenure)
    if (amount > 0 && tenure >= 3 && loanTypeDef) {
      const emi = calculateEMI(rupeesToPaise(amount), loanTypeDef.interestRate, tenure)
      setEmiPreview({ emi, rate: loanTypeDef.interestRate, total: emi * tenure })
    } else {
      setEmiPreview(null)
    }
  }, [watchAmount, watchTenure, watchType])

  const onSubmit = async (data) => {
    const account = accounts.find((a) => a.accountId === data.accountId)
    try {
      await applyForLoan(data, account?.customerId || staff.uid, data.accountId)
      setSubmitted(true)
      toast.success('Loan application submitted successfully!')
    } catch (err) {
      toast.error(err.message || 'Application failed')
    }
  }

  if (submitted) {
    return (
      <div className="max-w-lg mx-auto animate-fade-in">
        <Card>
          <CardContent>
            <div className="text-center py-8">
              <div className="h-16 w-16 rounded-full bg-emerald-50 flex items-center justify-center mx-auto mb-4">
                <CheckCircle className="h-9 w-9 text-emerald-500" />
              </div>
              <h2 className="text-xl font-semibold text-gray-900">Application Submitted!</h2>
              <p className="text-sm text-gray-500 mt-2 mb-6">Your loan application is under review. You will receive an email notification once it is processed.</p>
              <div className="flex gap-3">
                <Button variant="outline" fullWidth onClick={() => navigate('/portfolio')}>View Portfolio</Button>
                <Button fullWidth onClick={() => navigate('/dashboard')}>Dashboard</Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="max-w-2xl mx-auto space-y-5 animate-fade-in">
      <div>
        <h2 className="text-xl font-semibold text-gray-900">Apply for a Loan</h2>
        <p className="text-sm text-gray-500 mt-0.5">Fill in the details below to submit your loan application</p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)}>
        <Card>
          <CardHeader>
            <h3 className="font-semibold text-gray-900">Loan Details</h3>
          </CardHeader>
          <CardContent className="space-y-4">
            <Select
              label="Debit Account"
              placeholder="Select account"
              options={accounts.map((a) => ({ value: a.accountId, label: `${a.accountNumber} — ${formatCurrency(a.balance)}` }))}
              error={errors.accountId?.message}
              {...register('accountId')}
            />
            <Select
              label="Loan Type"
              options={LOAN_TYPES.map((lt) => ({
                value: lt.value,
                label: `${lt.label} — ${lt.interestRate}% p.a. (max ${formatCurrency(rupeesToPaise(lt.maxAmount))})`,
              }))}
              error={errors.loanType?.message}
              {...register('loanType')}
            />
            <div className="grid grid-cols-2 gap-4">
              <Input label="Loan Amount (₹)" type="number" min="1000" step="1000" placeholder="100000" error={errors.amountRupees?.message} {...register('amountRupees')} />
              <Input label="Tenure (Months)" type="number" min="3" max="360" placeholder="12" error={errors.tenureMonths?.message} {...register('tenureMonths')} />
            </div>
            <Input label="Purpose" placeholder="Describe the purpose of the loan" error={errors.purpose?.message} {...register('purpose')} />

            {/* EMI Preview */}
            {emiPreview && (
              <div className="bg-blue-50 rounded-xl p-4 space-y-2">
                <div className="flex items-center gap-2 mb-2">
                  <Calculator className="h-4 w-4 text-blue-600" />
                  <span className="text-sm font-semibold text-blue-900">EMI Preview</span>
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <p className="text-xs text-blue-600">Monthly EMI</p>
                    <p className="text-sm font-bold text-blue-900">{formatCurrency(emiPreview.emi)}</p>
                  </div>
                  <div>
                    <p className="text-xs text-blue-600">Interest Rate</p>
                    <p className="text-sm font-bold text-blue-900">{emiPreview.rate}% p.a.</p>
                  </div>
                  <div>
                    <p className="text-xs text-blue-600">Total Payable</p>
                    <p className="text-sm font-bold text-blue-900">{formatCurrency(emiPreview.total)}</p>
                  </div>
                </div>
              </div>
            )}

            <Button type="submit" fullWidth size="lg" loading={isSubmitting}>
              Submit Application
            </Button>
          </CardContent>
        </Card>
      </form>
    </div>
  )
}
