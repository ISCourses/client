'use client'

import { Suspense, useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { MailCheck } from 'lucide-react'
import toast from 'react-hot-toast'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { useAuth } from '@/contexts/AuthContext'
import api from '@/lib/api'
import Navbar from '@/components/Navbar'
import Footer from '@/components/Footer'
import { safeNext } from '@/lib/safe-next'

const RESEND_SECONDS = 60

function VerifyEmailForm() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const { completeLogin } = useAuth()
  const [email, setEmail] = useState(searchParams.get('email') || '')
  const [code, setCode] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [resending, setResending] = useState(false)
  // A code was just sent when arriving here, so start with the resend wait
  const [resendIn, setResendIn] = useState(RESEND_SECONDS)

  useEffect(() => {
    if (resendIn <= 0) return
    const id = setTimeout(() => setResendIn((s) => s - 1), 1000)
    return () => clearTimeout(id)
  }, [resendIn])

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    const digits = code.replace(/\D/g, '')
    if (digits.length !== 6) {
      toast.error('Enter the 6-digit code from your email.')
      return
    }
    setSubmitting(true)
    try {
      const response = await api.post('/auth/verify-email', { email, code: digits })
      completeLogin(response.data.token, response.data.user)
      toast.success('Email confirmed. Welcome!')
      router.push(safeNext(searchParams.get('next')) || (response.data.user?.role === 'admin' ? '/admin' : '/'))
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Could not verify the code. Please try again.')
      if (error.response?.data?.expired) setCode('')
    } finally {
      setSubmitting(false)
    }
  }

  const resend = async () => {
    if (!email) {
      toast.error('Enter your email address first.')
      return
    }
    setResending(true)
    try {
      const response = await api.post('/auth/resend-code', { email })
      toast.success(response.data?.message || 'A new code is on its way.')
      setResendIn(RESEND_SECONDS)
    } catch (error: any) {
      const retryAfter = error.response?.data?.retryAfter
      if (retryAfter) setResendIn(retryAfter)
      toast.error(error.response?.data?.message || 'Could not send a new code. Please try again later.')
    } finally {
      setResending(false)
    }
  }

  return (
    <Card className="border-0 shadow-2xl bg-white/80 backdrop-blur-sm">
      <CardHeader className="space-y-1 pb-4">
        <CardTitle className="text-2xl font-bold text-gray-900 text-center">Enter your code</CardTitle>
        <CardDescription className="text-center text-gray-600">
          {email ? (
            <>
              We sent a 6-digit code to <span className="font-semibold text-gray-900 break-all">{email}</span>. It
              expires in 15 minutes.
            </>
          ) : (
            'Enter your email and the 6-digit code we sent you.'
          )}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={submit} className="space-y-5">
          {!searchParams.get('email') && (
            <div className="space-y-2">
              <label htmlFor="email" className="block text-sm font-semibold text-gray-700">
                Email
              </label>
              <Input
                id="email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="h-12 border-gray-300 bg-white"
              />
            </div>
          )}
          <div className="space-y-2">
            <label htmlFor="code" className="block text-sm font-semibold text-gray-700">
              Verification code
            </label>
            <Input
              id="code"
              inputMode="numeric"
              autoComplete="one-time-code"
              autoFocus
              maxLength={7}
              placeholder="123456"
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/[^\d ]/g, ''))}
              className="h-14 text-center text-2xl tracking-[0.5em] font-semibold border-gray-300 bg-white"
            />
          </div>
          <Button
            type="submit"
            disabled={submitting}
            className="w-full h-12 bg-gradient-to-r from-red-600 to-red-700 hover:from-red-700 hover:to-red-800 text-white font-semibold"
          >
            {submitting ? 'Checking…' : 'Confirm email'}
          </Button>
        </form>

        <div className="mt-6 space-y-2 text-center text-sm text-gray-600">
          <p>
            Didn&apos;t get it? Check your spam folder, or{' '}
            <button
              type="button"
              onClick={resend}
              disabled={resending || resendIn > 0}
              className="font-semibold text-red-600 hover:text-red-700 underline-offset-4 hover:underline disabled:text-gray-400 disabled:no-underline disabled:cursor-not-allowed"
            >
              {resendIn > 0 ? `send a new code in ${resendIn}s` : resending ? 'sending…' : 'send a new code'}
            </button>
            .
          </p>
          <p>
            Wrong email?{' '}
            <Link href="/register" className="font-semibold text-red-600 hover:text-red-700 underline-offset-4 hover:underline">
              Sign up again
            </Link>
          </p>
        </div>
      </CardContent>
    </Card>
  )
}

export default function VerifyEmailPage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-gray-100 flex flex-col">
      <Navbar />
      <div className="flex-1 flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
        <div className="w-full max-w-md">
          <div className="text-center mb-8">
            <div className="flex justify-center mb-4">
              <div className="relative">
                <div className="absolute inset-0 bg-red-600 rounded-full blur-xl opacity-20"></div>
                <div className="relative bg-gradient-to-br from-red-600 to-red-700 p-4 rounded-full shadow-lg">
                  <MailCheck className="h-10 w-10 text-white" />
                </div>
              </div>
            </div>
            <h1 className="text-4xl font-bold text-gray-900 mb-2">Check your email</h1>
            <p className="text-gray-600">One more step to finish creating your account</p>
          </div>
          <Suspense fallback={<div className="h-80 rounded-xl bg-gray-100 animate-pulse" />}>
            <VerifyEmailForm />
          </Suspense>
        </div>
      </div>
      <Footer />
    </div>
  )
}
