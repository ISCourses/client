'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Eye, EyeOff, KeyRound } from 'lucide-react'
import toast from 'react-hot-toast'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { useAuth } from '@/contexts/AuthContext'
import api from '@/lib/api'
import Navbar from '@/components/Navbar'
import Footer from '@/components/Footer'
import { nextFromLocation } from '@/lib/safe-next'

const RESEND_SECONDS = 60
const linkClass = 'font-semibold text-red-600 hover:text-red-700 underline-offset-4 hover:underline'
const labelClass = 'block text-sm font-semibold text-gray-700'
const submitClass =
  'w-full h-12 bg-gradient-to-r from-red-600 to-red-700 hover:from-red-700 hover:to-red-800 text-white font-semibold'

export default function ForgotPasswordPage() {
  const router = useRouter()
  const { completeLogin } = useAuth()
  const [step, setStep] = useState<'email' | 'reset'>('email')
  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [busy, setBusy] = useState(false)
  const [resendIn, setResendIn] = useState(0)

  useEffect(() => {
    if (resendIn <= 0) return
    const id = setTimeout(() => setResendIn((s) => s - 1), 1000)
    return () => clearTimeout(id)
  }, [resendIn])

  const sendCode = async () => {
    setBusy(true)
    try {
      const response = await api.post('/auth/forgot-password', { email })
      toast.success(response.data.message)
      setStep('reset')
      setResendIn(RESEND_SECONDS)
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Could not send a code. Please try again later.')
    } finally {
      setBusy(false)
    }
  }

  const resetPassword = async () => {
    if (code.replace(/\D/g, '').length !== 6) {
      toast.error('Enter the 6-digit code from your email.')
      return
    }
    if (password !== confirmPassword) {
      toast.error('The passwords do not match.')
      return
    }
    setBusy(true)
    try {
      const response = await api.post('/auth/reset-password', { email, code, password })
      completeLogin(response.data.token, response.data.user)
      toast.success('Password changed. You are logged in.')
      router.push(nextFromLocation() || (response.data.user?.role === 'admin' ? '/admin' : '/'))
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Could not change your password. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    if (step === 'email') sendCode()
    else resetPassword()
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-gray-100 flex flex-col">
      <Navbar />
      <div className="flex-1 flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
        <div className="w-full max-w-md">
          <div className="flex justify-center mb-4">
            <div className="bg-gradient-to-br from-red-600 to-red-700 p-4 rounded-full shadow-lg">
              <KeyRound className="h-10 w-10 text-white" />
            </div>
          </div>
          <h1 className="mb-8 text-center text-4xl font-bold text-gray-900">Reset your password</h1>

          <Card className="border-0 shadow-2xl bg-white/80 backdrop-blur-sm">
            <CardHeader className="space-y-1 pb-4">
              <CardTitle className="text-2xl font-bold text-gray-900 text-center">
                {step === 'email' ? 'Forgot your password?' : 'Choose a new password'}
              </CardTitle>
              <CardDescription className="text-center text-gray-600">
                {step === 'email' ? (
                  'Enter the email you signed up with and we will send you a 6-digit code.'
                ) : (
                  <>
                    If there is an account for <span className="font-semibold text-gray-900 break-all">{email}</span>, we
                    emailed it a 6-digit code. It expires in 15 minutes.
                  </>
                )}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={submit} className="space-y-5">
                {step === 'email' ? (
                  <div className="space-y-2">
                    <label htmlFor="email" className={labelClass}>
                      Email Address
                    </label>
                    <Input
                      id="email"
                      type="email"
                      autoComplete="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="h-12 border-gray-300 bg-white"
                    />
                  </div>
                ) : (
                  <>
                    <div className="space-y-2">
                      <label htmlFor="code" className={labelClass}>
                        6-digit code
                      </label>
                      <Input
                        id="code"
                        inputMode="numeric"
                        autoComplete="one-time-code"
                        autoFocus
                        required
                        maxLength={7}
                        value={code}
                        onChange={(e) => setCode(e.target.value.replace(/[^\d ]/g, ''))}
                        className="h-14 text-center text-2xl tracking-[0.5em] font-semibold border-gray-300 bg-white"
                      />
                    </div>
                    <div className="space-y-2">
                      <label htmlFor="password" className={labelClass}>
                        New password
                      </label>
                      <div className="relative">
                        <Input
                          id="password"
                          type={showPassword ? 'text' : 'password'}
                          autoComplete="new-password"
                          required
                          minLength={6}
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          className="h-12 pr-10 border-gray-300 bg-white"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          aria-label={showPassword ? 'Hide password' : 'Show password'}
                          className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:opacity-70"
                        >
                          {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                        </button>
                      </div>
                    </div>
                    <div className="space-y-2">
                      <label htmlFor="confirmPassword" className={labelClass}>
                        Confirm new password
                      </label>
                      <Input
                        id="confirmPassword"
                        type={showPassword ? 'text' : 'password'}
                        autoComplete="new-password"
                        required
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        className="h-12 border-gray-300 bg-white"
                      />
                    </div>
                  </>
                )}
                <Button type="submit" disabled={busy} className={submitClass}>
                  {busy ? 'Please wait…' : step === 'email' ? 'Send code' : 'Change password'}
                </Button>
              </form>

              <div className="mt-6 space-y-2 text-center text-sm text-gray-600">
                {step === 'reset' && (
                  <p>
                    Didn&apos;t get it? Check your spam folder,{' '}
                    <button
                      type="button"
                      onClick={sendCode}
                      disabled={busy || resendIn > 0}
                      className={`${linkClass} disabled:text-gray-400 disabled:no-underline disabled:cursor-not-allowed`}
                    >
                      {resendIn > 0 ? `send a new code in ${resendIn}s` : 'send a new code'}
                    </button>
                    , or{' '}
                    <button type="button" onClick={() => setStep('email')} className={linkClass}>
                      use a different email
                    </button>
                    .
                  </p>
                )}
                <p>
                  <Link href="/login" className={linkClass}>
                    Back to login
                  </Link>
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
      <Footer />
    </div>
  )
}
