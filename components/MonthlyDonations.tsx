'use client'

import { useEffect, useState } from 'react'
import { HeartHandshake, Loader2 } from 'lucide-react'
import toast from 'react-hot-toast'
import { Button } from '@/components/ui/button'
import api from '@/lib/api'
import { useAuth } from '@/contexts/AuthContext'

export interface MonthlyDonation {
  _id: string
  amount: number
  currency: string
  status: 'active' | 'cancelled'
  startedAt: string
  cancelledAt: string | null
}

function formatMoney(amount: number, currency: string) {
  try {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: currency || 'USD' }).format(amount)
  } catch {
    return `$${Number(amount).toFixed(2)}`
  }
}

// The logged-in member's monthly donations; nothing for members who never gave monthly
export function useMonthlyDonations() {
  const { user } = useAuth()
  const [donations, setDonations] = useState<MonthlyDonation[]>([])
  const [canManage, setCanManage] = useState(false)

  useEffect(() => {
    if (!user) {
      setDonations([])
      setCanManage(false)
      return
    }
    let cancelled = false
    api
      .get('/form-submissions/donate/mine')
      .then((response) => {
        if (cancelled) return
        setDonations(response.data.donations || [])
        setCanManage(!!response.data.canManage)
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id])

  return { donations, canManage }
}

// Opens Stripe's page where the donor can cancel, change their card, or see receipts
export function ManageDonationButton({ className = '', variant = 'default' }: { className?: string; variant?: 'default' | 'outline' }) {
  const [opening, setOpening] = useState(false)
  const open = async () => {
    setOpening(true)
    try {
      const response = await api.post('/form-submissions/donate/manage')
      window.location.href = response.data.url
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Could not open donation settings')
      setOpening(false)
    }
  }
  return (
    <Button
      type="button"
      onClick={open}
      disabled={opening}
      variant={variant}
      className={variant === 'default' ? `bg-red-600 hover:bg-red-700 text-white ${className}` : className}
    >
      {opening ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <HeartHandshake className="h-4 w-4 mr-2" />}
      Manage donation
    </Button>
  )
}

// A box listing monthly donations with the Manage button. Renders nothing if there are none.
export default function MonthlyDonations({ className = '' }: { className?: string }) {
  const { donations, canManage } = useMonthlyDonations()
  if (!donations.length || !canManage) return null

  return (
    <div className={`rounded-lg border border-gray-200 bg-gray-50 p-4 ${className}`}>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="font-semibold text-gray-900">Your monthly donations</p>
          <ul className="mt-1 space-y-1 text-sm text-gray-700">
            {donations.map((d) => (
              <li key={d._id}>
                {formatMoney(d.amount, d.currency)} / month ·{' '}
                {d.status === 'active'
                  ? `active since ${new Date(d.startedAt).toLocaleDateString()}`
                  : `cancelled${d.cancelledAt ? ` ${new Date(d.cancelledAt).toLocaleDateString()}` : ''}`}
              </li>
            ))}
          </ul>
          <p className="mt-2 text-xs text-gray-500">Cancel, change your card, or download receipts.</p>
        </div>
        <ManageDonationButton className="shrink-0" />
      </div>
    </div>
  )
}
