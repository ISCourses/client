'use client'

import { Suspense, useEffect, useState } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { Heart, Loader2 } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import Navbar from '@/components/Navbar'
import Footer from '@/components/Footer'
import api from '@/lib/api'
import { ManageDonationButton } from '@/components/MonthlyDonations'

interface Donation {
  amount: number
  currency: string
  frequency: 'one-time' | 'monthly'
  firstName: string
}

function formatMoney(amount: number, currency: string) {
  try {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: currency || 'USD' }).format(amount)
  } catch {
    return `$${Number(amount).toFixed(2)}`
  }
}

function DonationThankYou() {
  const searchParams = useSearchParams()
  const sessionId = searchParams.get('session_id') || ''
  const [donation, setDonation] = useState<Donation | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!sessionId) {
      setError('No donation to show.')
      return
    }
    let cancelled = false
    // Payment can take a moment to register; retry a few times
    const confirm = async (attempt: number) => {
      try {
        const response = await api.post('/form-submissions/donate/confirm', { sessionId })
        if (!cancelled) setDonation(response.data.donation)
      } catch (err: any) {
        if (cancelled) return
        if (err.response?.status === 402 && attempt < 5) {
          setTimeout(() => confirm(attempt + 1), 2000)
        } else {
          setError(
            err.response?.data?.message ||
              'We could not confirm your donation yet. If you were charged, Stripe will email you a receipt.'
          )
        }
      }
    }
    confirm(1)
    return () => {
      cancelled = true
    }
  }, [sessionId])

  if (error) {
    return (
      <Card>
        <CardContent className="py-12 text-center space-y-4">
          <p className="text-gray-700">{error}</p>
          <Button asChild variant="outline">
            <Link href="/donate">Back to Donate</Link>
          </Button>
        </CardContent>
      </Card>
    )
  }

  if (!donation) {
    return (
      <Card>
        <CardContent className="py-16 text-center text-gray-600">
          <Loader2 className="h-8 w-8 animate-spin mx-auto mb-3 text-red-600" />
          Confirming your donation…
        </CardContent>
      </Card>
    )
  }

  const amount = formatMoney(donation.amount, donation.currency)
  return (
    <Card>
      <CardContent className="py-12 text-center space-y-4">
        <Heart className="h-14 w-14 text-red-600 mx-auto" />
        <h1 className="text-3xl font-bold text-gray-900">Thank you, {donation.firstName}!</h1>
        <p className="text-gray-700">
          {donation.frequency === 'monthly'
            ? `Your monthly donation of ${amount} is set up. You'll be charged ${amount} each month.`
            : `We received your donation of ${amount}.`}
        </p>
        <p className="text-sm text-gray-500">
          Stripe will email you a receipt.
          {donation.frequency === 'monthly' && ' You can change or cancel your monthly donation anytime.'}
        </p>
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          {donation.frequency === 'monthly' && <ManageDonationButton variant="outline" />}
          <Button asChild variant="outline">
            <Link href="/">Back to home</Link>
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}

export default function DonationThankYouPage() {
  return (
    <div className="min-h-screen bg-white flex flex-col">
      <Navbar />
      <main className="flex-1 max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-12 w-full">
        <Suspense fallback={null}>
          <DonationThankYou />
        </Suspense>
      </main>
      <Footer />
    </div>
  )
}
