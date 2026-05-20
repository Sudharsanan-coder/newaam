import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Upload, CheckCircle, Building2, FileText, X, ArrowLeft } from 'lucide-react'
import { toast } from 'sonner'
import { Input } from '@/components/ui/Input'
import { Select } from '@/components/ui/Select'
import { Button } from '@/components/ui/Button'
import { Card, CardContent } from '@/components/ui/Card'
import { submitRegistration } from '@/services/registrationService'
import { BANK_NAME, IFSC_CODE, theme } from '@/config/constants'
import { cn } from '@/lib/cn'

const schema = z.object({
  fullName: z.string().min(2, 'Enter full name'),
  email: z.string().email('Invalid email'),
  phone: z.string().regex(/^[6-9]\d{9}$/, 'Enter valid 10-digit mobile number'),
  pan: z.string().regex(/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/, 'Enter valid PAN'),
  aadhaarLast4: z.string().regex(/^\d{4}$/, 'Enter last 4 digits of Aadhaar'),
  dob: z.string().min(1, 'Enter date of birth'),
  address: z.string().min(10, 'Enter full address'),
  accountType: z.enum(['savings', 'current']),
})

export default function CustomerRegistration() {
  const [step, setStep] = useState(0)
  const [files, setFiles] = useState([])
  const [submitted, setSubmitted] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [regId, setRegId] = useState('')

  const { register, handleSubmit, trigger, formState: { errors } } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { accountType: 'savings' },
  })

  const handleFile = (e) => {
    const newFiles = Array.from(e.target.files || [])
    setFiles((prev) => [...prev, ...newFiles].slice(0, 5))
  }

  const removeFile = (i) => setFiles((prev) => prev.filter((_, idx) => idx !== i))

  const goNext = async () => {
    const fields = step === 0
      ? ['fullName', 'email', 'phone', 'pan', 'aadhaarLast4']
      : ['dob', 'address', 'accountType']
    const valid = await trigger(fields)
    if (valid) setStep((s) => s + 1)
  }

  const onSubmit = async (data) => {
    setIsLoading(true)
    try {
      const id = await submitRegistration(data, files)
      setRegId(id)
      setSubmitted(true)
      toast.success('Registration submitted successfully!')
    } catch (err) {
      toast.error(err.message || 'Submission failed')
    } finally {
      setIsLoading(false)
    }
  }

  if (submitted) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-6">
        <Card className="max-w-md w-full">
          <CardContent>
            <div className="text-center py-6">
              <div className="h-16 w-16 rounded-full bg-emerald-50 flex items-center justify-center mx-auto mb-4">
                <CheckCircle className="h-9 w-9 text-emerald-500" />
              </div>
              <h2 className="text-xl font-semibold text-gray-900">Application Submitted!</h2>
              <p className="text-sm text-gray-500 mt-2 mb-4">
                Your account application has been received. Our team will review it and notify you via email within 3-5 business days.
              </p>
              <div className="bg-gray-50 rounded-xl p-3 text-left mb-6">
                <p className="text-xs text-gray-400">Application Reference</p>
                <p className="text-sm font-mono font-semibold text-gray-800">{regId}</p>
              </div>
              <Link to="/login">
                <Button variant="outline" fullWidth>
                  <ArrowLeft className="h-4 w-4" /> Back to Login
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-6">
      <div className="w-full max-w-2xl">
        {/* Header */}
        <div className="flex items-center gap-3 mb-6">
          <div className={cn('h-10 w-10 rounded-xl flex items-center justify-center', theme.primary)}>
            <Building2 className="h-6 w-6 text-white" />
          </div>
          <div>
            <h1 className="text-lg font-semibold text-gray-900">{BANK_NAME}</h1>
            <p className="text-xs text-gray-400">Open a New Account · IFSC: {IFSC_CODE}</p>
          </div>
        </div>

        {/* Step indicator */}
        <div className="flex items-center gap-2 mb-6">
          {['Personal Details', 'Address & Account', 'Documents'].map((s, i) => (
            <div key={s} className="flex items-center gap-2">
              <div className={cn(
                'h-6 w-6 rounded-full flex items-center justify-center text-xs font-semibold',
                i <= step ? `${theme.primary} text-white` : 'bg-gray-200 text-gray-400'
              )}>{i < step ? '✓' : i + 1}</div>
              <span className={cn('text-xs font-medium hidden sm:block', i <= step ? 'text-gray-800' : 'text-gray-400')}>{s}</span>
              {i < 2 && <div className="w-6 h-px bg-gray-200 mx-1" />}
            </div>
          ))}
        </div>

        <form onSubmit={handleSubmit(onSubmit)}>
          <Card>
            <CardContent className="space-y-4">
              {step === 0 && (
                <>
                  <h3 className="font-semibold text-gray-900">Personal Details</h3>
                  <Input label="Full Name" placeholder="Arjun Sharma" error={errors.fullName?.message} {...register('fullName')} />
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <Input label="Email" type="email" placeholder="you@email.com" error={errors.email?.message} {...register('email')} />
                    <Input label="Mobile Number" placeholder="9876543210" error={errors.phone?.message} {...register('phone')} />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <Input label="PAN Number" placeholder="ABCDE1234F" error={errors.pan?.message} {...register('pan')} />
                    <Input label="Aadhaar Last 4 Digits" placeholder="1234" maxLength={4} error={errors.aadhaarLast4?.message} {...register('aadhaarLast4')} />
                  </div>
                  <Button type="button" fullWidth onClick={goNext}>Continue</Button>
                </>
              )}

              {step === 1 && (
                <>
                  <h3 className="font-semibold text-gray-900">Address & Account</h3>
                  <Input label="Date of Birth" type="date" error={errors.dob?.message} {...register('dob')} />
                  <div className="space-y-1.5">
                    <label className="block text-sm font-medium text-gray-700">Full Address</label>
                    <textarea
                      rows={3}
                      placeholder="House No, Street, City, State, PIN"
                      className="block w-full rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                      {...register('address')}
                    />
                    {errors.address && <p className="text-xs text-red-500">{errors.address.message}</p>}
                  </div>
                  <Select
                    label="Account Type"
                    options={[
                      { value: 'savings', label: 'Savings Account' },
                      { value: 'current', label: 'Current Account' },
                    ]}
                    error={errors.accountType?.message}
                    {...register('accountType')}
                  />
                  <div className="bg-blue-50 rounded-xl p-3">
                    <p className="text-xs text-blue-700">Initial deposit of <strong>₹1,000</strong> will be credited on account approval.</p>
                  </div>
                  <div className="flex gap-3">
                    <Button type="button" variant="outline" onClick={() => setStep(0)}>Back</Button>
                    <Button type="button" fullWidth onClick={goNext}>Continue</Button>
                  </div>
                </>
              )}

              {step === 2 && (
                <>
                  <h3 className="font-semibold text-gray-900">Upload Documents</h3>
                  <p className="text-sm text-gray-500">Upload Aadhaar, PAN card, photo, and any other required documents (max 5 files).</p>

                  <label className="flex flex-col items-center gap-3 p-6 border-2 border-dashed border-gray-200 rounded-xl cursor-pointer hover:border-blue-400 hover:bg-blue-50 transition-colors">
                    <Upload className="h-8 w-8 text-gray-300" />
                    <span className="text-sm text-gray-500">Click to upload files (PDF, JPG, PNG)</span>
                    <input type="file" multiple accept=".pdf,.jpg,.jpeg,.png" onChange={handleFile} className="hidden" />
                  </label>

                  {files.length > 0 && (
                    <div className="space-y-2">
                      {files.map((f, i) => (
                        <div key={i} className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl">
                          <FileText className="h-4 w-4 text-gray-400 flex-shrink-0" />
                          <span className="text-sm text-gray-700 flex-1 truncate">{f.name}</span>
                          <button type="button" onClick={() => removeFile(i)} className="text-gray-400 hover:text-red-500">
                            <X className="h-4 w-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="flex gap-3">
                    <Button type="button" variant="outline" onClick={() => setStep(1)}>Back</Button>
                    <Button type="submit" fullWidth loading={isLoading}>
                      {isLoading ? 'Submitting…' : 'Submit Application'}
                    </Button>
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        </form>

        <p className="text-center text-xs text-gray-400 mt-4">
          Already have an account? <Link to="/login" className="text-blue-600 hover:underline">Sign in</Link>
        </p>
      </div>
    </div>
  )
}
