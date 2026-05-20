import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useNavigate, useLocation } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Eye, EyeOff, Building2, Lock, Mail, AlertCircle } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { loginSchema } from '@/utils/validators'
import { Input } from '@/components/ui/Input'
import { Button } from '@/components/ui/Button'
import { BANK_NAME, BANK_ID, IFSC_CODE, theme } from '@/config/constants'
import { cn } from '@/lib/cn'

export default function Login() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [showPassword, setShowPassword] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [serverError, setServerError] = useState('')

  const from = location.state?.from?.pathname || '/dashboard'

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({ resolver: zodResolver(loginSchema) })

  const onSubmit = async (data) => {
    setIsLoading(true)
    setServerError('')
    const result = await login(data.email, data.password)
    setIsLoading(false)
    if (result.success) {
      navigate(from, { replace: true })
    } else {
      setServerError(result.error)
    }
  }

  return (
    <div className="min-h-screen flex">
      {/* Left panel — branding */}
      <div className={cn(
        'hidden lg:flex flex-col justify-between w-1/2 p-12 bg-gradient-to-br',
        theme.gradient,
      )}>
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-white/20 flex items-center justify-center">
            <Building2 className="h-6 w-6 text-white" />
          </div>
          <span className="text-white text-xl font-semibold">{BANK_NAME}</span>
        </div>

        <div>
          <blockquote className="text-white/90 text-3xl font-light leading-relaxed mb-8">
            "Secure, fast, and reliable banking for the modern world."
          </blockquote>
          <div className="flex gap-6">
            <div>
              <p className="text-white text-2xl font-semibold">₹∞</p>
              <p className="text-white/60 text-sm">Transactions processed</p>
            </div>
            <div>
              <p className="text-white text-2xl font-semibold">99.9%</p>
              <p className="text-white/60 text-sm">System uptime</p>
            </div>
            <div>
              <p className="text-white text-2xl font-semibold">&lt;2s</p>
              <p className="text-white/60 text-sm">Transfer time</p>
            </div>
          </div>
        </div>

        <div className="text-white/40 text-sm">
          {BANK_NAME} · IFSC: {IFSC_CODE} · Bank ID: {BANK_ID}
        </div>
      </div>

      {/* Right panel — login form */}
      <div className="flex-1 flex items-center justify-center p-6 bg-gray-50">
        <div className="w-full max-w-md">
          {/* Mobile logo */}
          <div className="lg:hidden flex items-center gap-3 mb-8">
            <div className={cn('h-10 w-10 rounded-xl flex items-center justify-center', theme.primary)}>
              <Building2 className="h-6 w-6 text-white" />
            </div>
            <span className="text-xl font-semibold text-gray-900">{BANK_NAME}</span>
          </div>

          <div className="bg-white rounded-3xl border border-gray-100 shadow-modal p-8">
            <div className="mb-8">
              <h1 className="text-2xl font-semibold text-gray-900">Welcome back</h1>
              <p className="text-sm text-gray-500 mt-1">Sign in to your staff account</p>
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
              <Input
                label="Email address"
                type="email"
                placeholder="admin@sribank.com"
                leftIcon={<Mail className="h-4 w-4" />}
                error={errors.email?.message}
                autoComplete="email"
                {...register('email')}
              />

              <Input
                label="Password"
                type={showPassword ? 'text' : 'password'}
                placeholder="Enter your password"
                leftIcon={<Lock className="h-4 w-4" />}
                error={errors.password?.message}
                autoComplete="current-password"
                rightElement={
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="p-1 text-gray-400 hover:text-gray-600 transition-colors"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                }
                {...register('password')}
              />

              {serverError && (
                <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-red-50 border border-red-100">
                  <AlertCircle className="h-4 w-4 text-red-500 mt-0.5 flex-shrink-0" />
                  <p className="text-sm text-red-600">{serverError}</p>
                </div>
              )}

              <Button
                type="submit"
                fullWidth
                size="lg"
                loading={isLoading}
              >
                {isLoading ? 'Signing in…' : 'Sign In'}
              </Button>
            </form>

            <p className="mt-6 text-center text-xs text-gray-400">
              New customer? <a href="/register" style={{color:"#2563eb"}}>Open an account</a>
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
