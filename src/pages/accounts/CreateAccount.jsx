import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { CheckCircle, User, CreditCard, ArrowLeft } from 'lucide-react'
import { toast } from 'sonner'
import { createCustomerAndAccount } from '@/services/accountService'
import { auditService } from '@/services/auditService'
import { createAccountSchema } from '@/utils/validators'
import { Input } from '@/components/ui/Input'
import { Select } from '@/components/ui/Select'
import { Button } from '@/components/ui/Button'
import { Card, CardHeader, CardContent } from '@/components/ui/Card'
import { useAuth } from '@/context/AuthContext'
import { cn } from '@/lib/cn'

const steps = ['Customer Info', 'Account Details']

export default function CreateAccount() {
  const { staff } = useAuth()
  const navigate = useNavigate()
  const [step, setStep] = useState(0)
  const [isLoading, setIsLoading] = useState(false)
  const [created, setCreated] = useState(null)

  const {
    register,
    handleSubmit,
    trigger,
    getValues,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(createAccountSchema),
    defaultValues: { accountType: 'savings', initialDeposit: '0' },
  })

  const goNext = async () => {
    const fields = ['fullName', 'email', 'phone', 'pan', 'aadhaarLast4']
    const valid = await trigger(fields)
    if (valid) setStep(1)
  }

  const onSubmit = async (data) => {
    setIsLoading(true)
    try {
      const result = await createCustomerAndAccount(data, staff.uid)
      await auditService.log({
        staffId: staff.uid,
        action: 'create_account',
        targetId: result.account.accountId,
        targetType: 'account',
      })
      setCreated(result)
      toast.success('Account created successfully!')
    } catch (err) {
      toast.error(err.message || 'Failed to create account')
    } finally {
      setIsLoading(false)
    }
  }

  if (created) {
    return (
      <div className="max-w-lg mx-auto animate-fade-in">
        <Card>
          <CardContent>
            <div className="flex flex-col items-center text-center py-6">
              <div className="h-16 w-16 rounded-full bg-emerald-50 flex items-center justify-center mb-4">
                <CheckCircle className="h-9 w-9 text-emerald-500" />
              </div>
              <h2 className="text-xl font-semibold text-gray-900 mb-1">Account Created!</h2>
              <p className="text-sm text-gray-500 mb-6">The account has been successfully created.</p>
              <div className="w-full bg-gray-50 rounded-xl p-4 text-left space-y-2 mb-6">
                <Detail label="Account Number" value={created.account.accountNumber} mono />
                <Detail label="Account Type" value={created.account.accountType} />
                <Detail label="Customer" value={getValues('fullName')} />
                <Detail label="Initial Balance" value={`₹${parseFloat(getValues('initialDeposit') || 0).toFixed(2)}`} />
              </div>
              <div className="flex gap-3 w-full">
                <Button variant="outline" fullWidth onClick={() => navigate('/accounts')}>
                  View All Accounts
                </Button>
                <Button fullWidth onClick={() => navigate(`/accounts/${created.account.accountId}`)}>
                  View Account
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="max-w-2xl mx-auto animate-fade-in space-y-5">
      {/* Back */}
      <button
        onClick={() => navigate('/accounts')}
        className="flex items-center gap-2 text-sm text-gray-500 hover:text-gray-700 transition-colors"
      >
        <ArrowLeft className="h-4 w-4" /> Back to Accounts
      </button>

      {/* Step indicator */}
      <div className="flex items-center gap-3">
        {steps.map((s, i) => (
          <div key={s} className="flex items-center gap-2">
            <div className={cn(
              'h-7 w-7 rounded-full flex items-center justify-center text-xs font-semibold',
              i <= step ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-400'
            )}>
              {i < step ? <CheckCircle className="h-4 w-4" /> : i + 1}
            </div>
            <span className={cn('text-sm font-medium', i <= step ? 'text-gray-900' : 'text-gray-400')}>{s}</span>
            {i < steps.length - 1 && <div className="w-8 h-0.5 bg-gray-200 ml-1" />}
          </div>
        ))}
      </div>

      <form onSubmit={handleSubmit(onSubmit)}>
        {step === 0 && (
          <Card>
            <CardHeader>
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-xl bg-blue-50">
                  <User className="h-5 w-5 text-blue-600" />
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900">Customer Information</h3>
                  <p className="text-xs text-gray-500">Enter the customer's personal details</p>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <Input label="Full Name" placeholder="Arjun Sharma" error={errors.fullName?.message} {...register('fullName')} />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input label="Email Address" type="email" placeholder="arjun@example.com" error={errors.email?.message} {...register('email')} />
                <Input label="Mobile Number" type="tel" placeholder="9876543210" error={errors.phone?.message} {...register('phone')} />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input label="PAN Number" placeholder="ABCDE1234F" error={errors.pan?.message} {...register('pan')} />
                <Input label="Aadhaar Last 4 Digits" placeholder="1234" maxLength={4} error={errors.aadhaarLast4?.message} {...register('aadhaarLast4')} />
              </div>
              <Button type="button" fullWidth onClick={goNext}>
                Continue to Account Details
              </Button>
            </CardContent>
          </Card>
        )}

        {step === 1 && (
          <Card>
            <CardHeader>
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-xl bg-blue-50">
                  <CreditCard className="h-5 w-5 text-blue-600" />
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900">Account Details</h3>
                  <p className="text-xs text-gray-500">Configure the account settings</p>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <Select
                label="Account Type"
                options={[
                  { value: 'savings', label: 'Savings Account' },
                  { value: 'current', label: 'Current Account' },
                ]}
                error={errors.accountType?.message}
                {...register('accountType')}
              />
              <Input
                label="Initial Deposit (₹)"
                type="number"
                min="0"
                step="0.01"
                placeholder="0.00"
                hint="Enter 0 for a zero-balance account"
                error={errors.initialDeposit?.message}
                {...register('initialDeposit')}
              />
              <div className="flex gap-3">
                <Button type="button" variant="outline" onClick={() => setStep(0)}>
                  Back
                </Button>
                <Button type="submit" fullWidth loading={isLoading}>
                  {isLoading ? 'Creating Account…' : 'Create Account'}
                </Button>
              </div>
            </CardContent>
          </Card>
        )}
      </form>
    </div>
  )
}

function Detail({ label, value, mono }) {
  return (
    <div className="flex justify-between items-center">
      <span className="text-xs text-gray-500">{label}</span>
      <span className={cn('text-sm font-medium text-gray-900', mono && 'font-mono')}>{value}</span>
    </div>
  )
}
