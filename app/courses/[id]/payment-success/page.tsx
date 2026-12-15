'use client'

import { Suspense, useEffect, useState } from 'react'
import Link from 'next/link'
import { useParams, useSearchParams } from 'next/navigation'
import { CheckCircle2, Loader2 } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import Navbar from '@/components/Navbar'
import Footer from '@/components/Footer'
import api from '@/lib/api'
import { useAuth } from '@/contexts/AuthContext'

function CoursePaymentSuccess() {
  const params = useParams()
  const searchParams = useSearchParams()
  const { user, loading, refreshUser } = useAuth()
  const [done, setDone] = useState(false)
  const [error, setError] = useState('')
  const sessionId = searchParams.get('session_id') || ''
  const courseId = String(params.id || '')

  useEffect(() => {
    if (loading) return
    if (!user) {
      setError('Please log in to finish enrolling.')
      return
    }
    if (!sessionId) {
      setError('No payment to confirm.')
      return
    }
    let cancelled = false
    // Payment can take a moment to register; retry a few times
    const confirm = async (attempt: number) => {
      try {
        await api.post('/payments/stripe/confirm-session', { sessionId })
        await refreshUser()
        if (!cancelled) setDone(true)
      } catch (err: any) {
        if (cancelled) return
        if (err.response?.status === 402 && attempt < 5) {
          setTimeout(() => confirm(attempt + 1), 2000)
        } else {
          setError(
            err.response?.data?.message ||
              'We could not confirm your payment yet. If you were charged, you will be enrolled within a few minutes.'
          )
        }
      }
    }
    confirm(1)
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading, user?.id, sessionId])

  if (error) {
    return (
      <Card>
        <CardContent className="py-12 text-center space-y-4">
          <p className="text-gray-700">{error}</p>
          <Button asChild variant="outline">
            <Link href={user ? `/courses/${courseId}` : `/login?next=${encodeURIComponent(`/courses/${courseId}/payment-success?session_id=${sessionId}`)}`}>
              {user ? 'Back to the course' : 'Log in'}
            </Link>
          </Button>
        </CardContent>
      </Card>
    )
  }

  if (!done) {
    return (
      <Card>
        <CardContent className="py-16 text-center text-gray-600">
          <Loader2 className="h-8 w-8 animate-spin mx-auto mb-3 text-red-600" />
          Confirming your payment…
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardContent className="py-12 text-center space-y-4">
        <CheckCircle2 className="h-14 w-14 text-green-600 mx-auto" />
        <h1 className="text-3xl font-bold text-gray-900">You&apos;re enrolled!</h1>
        <p className="text-gray-600">Thank you for your payment. Stripe will email you a receipt.</p>
        <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2">
          <Button asChild className="bg-red-600 hover:bg-red-700 text-white">
            <Link href={`/courses/${courseId}/learn`}>Start learning</Link>
          </Button>
          <Button asChild variant="outline">
            <Link href={`/courses/${courseId}`}>Course page</Link>
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}

export default function CoursePaymentSuccessPage() {
  return (
    <div className="min-h-screen bg-white flex flex-col">
      <Navbar />
      <main className="flex-1 max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-12 w-full">
        <Suspense fallback={null}>
          <CoursePaymentSuccess />
        </Suspense>
      </main>
      <Footer />
    </div>
  )
}
