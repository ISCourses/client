'use client'

import { Suspense, useEffect, useState } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { CheckCircle2, Loader2 } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import Navbar from '@/components/Navbar'
import Footer from '@/components/Footer'
import api from '@/lib/api'
import { removeFromCart } from '@/lib/cart'
import { useAuth } from '@/contexts/AuthContext'
import { Order, formatAddress, formatMoney, orderNumber } from '@/lib/orders'

function OrderSuccess() {
  const searchParams = useSearchParams()
  const { user, loading } = useAuth()
  const [order, setOrder] = useState<Order | null>(null)
  const [error, setError] = useState('')
  const sessionId = searchParams.get('session_id') || ''

  useEffect(() => {
    if (loading) return
    if (!user) {
      setError('Please log in to see your order.')
      return
    }
    if (!sessionId) {
      setError('No order to show.')
      return
    }
    let cancelled = false
    // Payment can take a moment to register; retry a few times
    const confirm = async (attempt: number) => {
      try {
        const response = await api.post('/orders/confirm', { sessionId })
        removeFromCart(response.data.order.items.map((item: { book: string }) => item.book))
        if (!cancelled) setOrder(response.data.order)
      } catch (err: any) {
        if (cancelled) return
        if (err.response?.status === 402 && attempt < 5) {
          setTimeout(() => confirm(attempt + 1), 2000)
        } else {
          setError(err.response?.data?.message || 'We could not load your order. It will appear under My orders shortly.')
        }
      }
    }
    confirm(1)
    return () => {
      cancelled = true
    }
  }, [loading, user, sessionId])

  if (error) {
    return (
      <Card>
        <CardContent className="py-12 text-center space-y-4">
          <p className="text-gray-700">{error}</p>
          <Button asChild variant="outline">
            <Link href="/orders">Go to My orders</Link>
          </Button>
        </CardContent>
      </Card>
    )
  }

  if (!order) {
    return (
      <Card>
        <CardContent className="py-16 text-center text-gray-600">
          <Loader2 className="h-8 w-8 animate-spin mx-auto mb-3 text-red-600" />
          Confirming your payment…
        </CardContent>
      </Card>
    )
  }

  const address = formatAddress(order.shippingAddress)
  const onlineItems = order.items.filter((item) => item.productType !== 'physical')

  return (
    <Card>
      <CardContent className="py-10 space-y-6">
        <div className="text-center">
          <CheckCircle2 className="h-14 w-14 text-green-600 mx-auto mb-3" />
          <h1 className="text-3xl font-bold text-gray-900">Thank you for your order!</h1>
          <p className="text-gray-600 mt-1">
            Order #{orderNumber(order)} · A receipt is on its way to {order.customerEmail}
          </p>
        </div>

        <div className="rounded-lg border border-gray-200 divide-y divide-gray-200">
          {order.items.map((item) => (
            <div key={item.book} className="flex justify-between gap-4 p-4">
              <span className="text-gray-900">
                {item.title} <span className="text-gray-500">× {item.quantity}</span>
              </span>
              <span className="text-gray-900">{formatMoney(item.unitPrice * item.quantity, order.currency)}</span>
            </div>
          ))}
          {order.requiresShipping && (
            <div className="flex justify-between p-4 text-gray-700">
              <span>Shipping</span>
              <span>{order.shippingCost ? formatMoney(order.shippingCost, order.currency) : 'Free'}</span>
            </div>
          )}
          <div className="flex justify-between p-4 font-semibold text-gray-900">
            <span>Total</span>
            <span>{formatMoney(order.total, order.currency)}</span>
          </div>
        </div>

        {address.length > 0 && (
          <div>
            <p className="font-semibold text-gray-900 mb-1">Shipping to</p>
            <p className="text-gray-700 leading-relaxed">
              {address.map((line) => (
                <span key={line} className="block">{line}</span>
              ))}
            </p>
            <p className="text-sm text-gray-500 mt-2">We&apos;ll email you when it ships.</p>
          </div>
        )}

        <div className="flex flex-wrap justify-center gap-3">
          {onlineItems.length === 1 && (
            <Button asChild className="bg-red-600 hover:bg-red-700 text-white">
              {onlineItems[0].productType === 'video' ? (
                <Link href={`/books/${onlineItems[0].book}/watch`}>Watch now</Link>
              ) : (
                <Link href={`/books/${onlineItems[0].book}/download`}>Download now</Link>
              )}
            </Button>
          )}
          {onlineItems.length > 1 && (
            <Button asChild className="bg-red-600 hover:bg-red-700 text-white">
              <Link href="/orders">Open my downloads and videos</Link>
            </Button>
          )}
          <Button asChild variant="outline">
            <Link href="/orders">View my orders</Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/books">Keep shopping</Link>
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}

export default function OrderSuccessPage() {
  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <Navbar />
      <main className="flex-1 max-w-2xl mx-auto w-full px-4 py-12">
        <Suspense fallback={<div className="h-64 rounded-xl bg-gray-100 animate-pulse" />}>
          <OrderSuccess />
        </Suspense>
      </main>
      <Footer />
    </div>
  )
}
