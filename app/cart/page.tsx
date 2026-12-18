'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Loader2, Lock, Minus, Plus, ShoppingCart, Trash2 } from 'lucide-react'
import toast from 'react-hot-toast'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import Navbar from '@/components/Navbar'
import Footer from '@/components/Footer'
import api from '@/lib/api'
import { MAX_QUANTITY, removeFromCart, setCartQuantity, useCart } from '@/lib/cart'
import { PRODUCT_TYPE_LABELS, formatMoney } from '@/lib/orders'
import { useAuth } from '@/contexts/AuthContext'
import type { ProductType } from '@/types/book'

type Quote = {
  items: {
    bookId: string
    title: string
    coverImage?: string
    productType: ProductType
    unitPrice: number
    quantity: number
  }[]
  unavailable: { bookId: string; title: string; reason: string }[]
  currency: string
  mixedCurrency: boolean
  requiresShipping: boolean
  subtotal: number
  shipping: number
  total: number
}

export default function CartPage() {
  const { items } = useCart()
  const { user, loading } = useAuth()
  const router = useRouter()
  const [quote, setQuote] = useState<Quote | null>(null)
  const [updating, setUpdating] = useState(false)
  const [error, setError] = useState('')
  const [checkingOut, setCheckingOut] = useState(false)

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get('checkout') === 'cancelled') {
      toast('Checkout cancelled. You have not been charged.')
      window.history.replaceState(null, '', '/cart')
    }
  }, [])

  // Prices, shipping and availability come from the server each time the cart changes
  useEffect(() => {
    if (!items || loading) return
    if (items.length === 0) {
      setQuote(null)
      setError('')
      setUpdating(false)
      return
    }
    let cancelled = false
    setUpdating(true)
    api
      .post('/orders/quote', { items })
      .then((response) => {
        if (cancelled) return
        setQuote(response.data)
        setError('')
      })
      .catch((err) => {
        if (!cancelled) setError(err.response?.data?.message || 'Your cart could not be loaded. Please try again shortly.')
      })
      .finally(() => {
        if (!cancelled) setUpdating(false)
      })
    return () => {
      cancelled = true
    }
  }, [items, loading, user?.id])

  const checkout = async () => {
    if (!quote) return
    if (!user) {
      router.push(`/login?next=${encodeURIComponent('/cart')}`)
      return
    }
    setCheckingOut(true)
    try {
      const response = await api.post('/orders/checkout', {
        items: quote.items.map(({ bookId, quantity }) => ({ bookId, quantity })),
      })
      window.location.href = response.data.url
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Could not start checkout')
      setCheckingOut(false)
    }
  }

  const isEmpty = items !== null && items.length === 0

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <Navbar />
      <main className="flex-1 max-w-5xl mx-auto w-full px-4 py-12">
        <h1 className="text-3xl font-bold text-gray-900 mb-8">Your cart</h1>

        {isEmpty ? (
          <Card>
            <CardContent className="py-12 text-center">
              <ShoppingCart className="h-12 w-12 text-gray-400 mx-auto mb-3" />
              <p className="text-gray-600 mb-4">Your cart is empty.</p>
              <Button asChild className="bg-red-600 hover:bg-red-700 text-white">
                <Link href="/books">Browse products</Link>
              </Button>
            </CardContent>
          </Card>
        ) : error ? (
          <p className="rounded-lg bg-red-50 p-4 text-red-700">{error}</p>
        ) : !quote ? (
          <div className="h-64 rounded-xl bg-gray-100 animate-pulse" />
        ) : (
          <div className="grid gap-6 lg:grid-cols-3 lg:items-start">
            <div className="space-y-4 lg:col-span-2">
              {quote.unavailable.length > 0 && (
                <div className="space-y-2 rounded-lg border border-amber-200 bg-amber-50 p-4">
                  {quote.unavailable.map((item) => (
                    <div key={item.bookId} className="flex items-center justify-between gap-3 text-sm text-amber-900">
                      <span>
                        <span className="font-medium">{item.title}:</span> {item.reason}
                      </span>
                      <button
                        type="button"
                        onClick={() => removeFromCart([item.bookId])}
                        className="shrink-0 font-semibold underline"
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {quote.items.length > 0 && (
                <Card>
                  <CardContent className="p-0 divide-y divide-gray-200">
                    {quote.items.map((item) => (
                      <div key={item.bookId} className="flex gap-4 p-4">
                        <Link href={`/books/${item.bookId}`} className="shrink-0">
                          <img
                            src={item.coverImage || '/book-default.jpeg'}
                            alt=""
                            className="h-24 w-[4.5rem] rounded object-cover bg-gray-200"
                          />
                        </Link>
                        <div className="flex min-w-0 flex-1 flex-col justify-between gap-2">
                          <div className="flex justify-between gap-3">
                            <div className="min-w-0">
                              <Link
                                href={`/books/${item.bookId}`}
                                className="font-medium text-gray-900 hover:text-red-600 line-clamp-2"
                              >
                                {item.title}
                              </Link>
                              <p className="text-sm text-gray-500">{PRODUCT_TYPE_LABELS[item.productType]}</p>
                            </div>
                            <p className="shrink-0 font-semibold text-gray-900">
                              {formatMoney(item.unitPrice * item.quantity, quote.currency)}
                            </p>
                          </div>
                          <div className="flex items-center justify-between">
                            {item.productType === 'physical' ? (
                              <div className="inline-flex items-center rounded-md border border-gray-300 bg-white">
                                <button
                                  type="button"
                                  aria-label={`One fewer ${item.title}`}
                                  disabled={item.quantity <= 1 || updating}
                                  onClick={() => setCartQuantity(item.bookId, item.quantity - 1)}
                                  className="flex h-9 w-9 items-center justify-center text-gray-700 hover:bg-gray-100 disabled:opacity-40"
                                >
                                  <Minus className="h-4 w-4" />
                                </button>
                                <span className="w-8 text-center text-sm tabular-nums text-gray-900">{item.quantity}</span>
                                <button
                                  type="button"
                                  aria-label={`One more ${item.title}`}
                                  disabled={item.quantity >= MAX_QUANTITY || updating}
                                  onClick={() => setCartQuantity(item.bookId, item.quantity + 1)}
                                  className="flex h-9 w-9 items-center justify-center text-gray-700 hover:bg-gray-100 disabled:opacity-40"
                                >
                                  <Plus className="h-4 w-4" />
                                </button>
                              </div>
                            ) : (
                              <span />
                            )}
                            <button
                              type="button"
                              onClick={() => removeFromCart([item.bookId])}
                              className="flex items-center gap-1 text-sm text-gray-500 hover:text-red-600"
                            >
                              <Trash2 className="h-4 w-4" />
                              Remove
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </CardContent>
                </Card>
              )}
            </div>

            <Card>
              <CardContent className="space-y-4 p-5">
                <h2 className="text-lg font-bold text-gray-900">Order summary</h2>
                <dl className={`space-y-2 text-sm text-gray-700 ${updating ? 'opacity-50' : ''}`}>
                  <div className="flex justify-between">
                    <dt>Subtotal</dt>
                    <dd>{formatMoney(quote.subtotal, quote.currency)}</dd>
                  </div>
                  {quote.requiresShipping && (
                    <div className="flex justify-between">
                      <dt>Shipping</dt>
                      <dd>{quote.shipping ? formatMoney(quote.shipping, quote.currency) : 'Free'}</dd>
                    </div>
                  )}
                  <div className="flex justify-between border-t border-gray-200 pt-2 text-base font-semibold text-gray-900">
                    <dt>Total</dt>
                    <dd>{formatMoney(quote.total, quote.currency)}</dd>
                  </div>
                </dl>
                {quote.mixedCurrency && (
                  <p className="text-sm text-red-700">
                    These products are priced in different currencies. Please buy them separately.
                  </p>
                )}
                <Button
                  onClick={checkout}
                  disabled={checkingOut || updating || quote.items.length === 0 || quote.mixedCurrency}
                  className="w-full bg-red-600 hover:bg-red-700 text-white"
                >
                  {checkingOut ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <>
                      <Lock className="h-4 w-4 mr-2" />
                      {user ? 'Checkout' : 'Log in to check out'}
                    </>
                  )}
                </Button>
                <p className="text-xs text-gray-500">
                  {quote.requiresShipping
                    ? 'You’ll enter your shipping address and card on Stripe’s secure checkout page.'
                    : 'You’ll pay on Stripe’s secure checkout page.'}
                </p>
              </CardContent>
            </Card>
          </div>
        )}
      </main>
      <Footer />
    </div>
  )
}
