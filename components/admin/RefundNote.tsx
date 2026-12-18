'use client'

import { useState } from 'react'
import toast from 'react-hot-toast'
import { Button } from '@/components/ui/button'
import api from '@/lib/api'

// Tells admins where refunds happen, on every page that lists payments
export default function RefundNote({ donations = false }: { donations?: boolean }) {
  return (
    <p className="mb-4 rounded-lg border border-gray-200 bg-gray-50 p-3 text-sm text-gray-700">
      <strong>Refunds are made in Stripe, not here.</strong> Once a payment is refunded in Stripe, it shows as refunded on
      this page.{' '}
      {donations
        ? 'Refunding a monthly donation doesn’t stop future payments. Cancel the subscription in Stripe too.'
        : 'You can then remove the buyer’s access.'}
    </p>
  )
}

// For a refund that hasn't shown up by itself
export function CheckRefundButton({
  paymentIntentId,
  onFound,
  className = '',
}: {
  paymentIntentId?: string
  onFound: () => void
  className?: string
}) {
  const [checking, setChecking] = useState(false)
  if (!paymentIntentId?.startsWith('pi_')) return null

  const check = async () => {
    setChecking(true)
    try {
      const response = await api.post('/payments/stripe/check-refund', { paymentIntentId })
      if (response.data.refunded > 0) {
        toast.success('Refund found in Stripe')
        onFound()
      } else {
        toast('No refund found in Stripe for this payment')
      }
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Stripe could not be checked')
    } finally {
      setChecking(false)
    }
  }

  return (
    <Button type="button" size="sm" variant="outline" onClick={check} disabled={checking} className={className}>
      {checking ? 'Checking…' : 'Check Stripe for refund'}
    </Button>
  )
}
