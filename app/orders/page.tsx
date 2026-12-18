'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Download, Package, PlayCircle } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import Navbar from '@/components/Navbar'
import Footer from '@/components/Footer'
import api from '@/lib/api'
import { useAuth } from '@/contexts/AuthContext'
import {
  ORDER_STATUS_CLASSES,
  ORDER_STATUS_LABELS,
  Order,
  formatAddress,
  formatMoney,
  orderNumber,
} from '@/lib/orders'
import type { Book } from '@/types/book'

export default function MyOrdersPage() {
  const { user, loading } = useAuth()
  const router = useRouter()
  const [orders, setOrders] = useState<Order[] | null>(null)
  // Every PDF and video the member owns, paid or free
  const [library, setLibrary] = useState<Book[]>([])

  useEffect(() => {
    if (loading) return
    if (!user) {
      router.push('/login')
      return
    }
    api
      .get('/orders/mine')
      .then((response) => setOrders(response.data))
      .catch(() => setOrders([]))
    api
      .get('/books/user/purchased')
      .then((response) => setLibrary(response.data.filter((book: Book) => (book.productType === 'video' ? book.hasVideo : book.hasPdf))))
      .catch(() => setLibrary([]))
  }, [loading, user, router])

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <Navbar />
      <main className="flex-1 max-w-3xl mx-auto w-full px-4 py-12">
        <h1 className="text-3xl font-bold text-gray-900 mb-8">My orders</h1>

        {library.length > 0 && (
          <section className="mb-10">
            <h2 className="text-2xl font-bold text-gray-900 mb-1">My downloads and videos</h2>
            <p className="text-sm text-gray-600 mb-4">Open them any time while logged in.</p>
            <Card>
              <CardContent className="p-0 divide-y divide-gray-200">
                {library.map((book) => (
                  <div key={book._id} className="flex flex-wrap items-center justify-between gap-3 p-4">
                    <div>
                      <Link href={`/books/${book._id}`} className="font-medium text-gray-900 hover:text-red-600">
                        {book.title}
                      </Link>
                      {book.author && <p className="text-sm text-gray-500">{book.author}</p>}
                    </div>
                    <Button asChild size="sm" className="bg-red-600 hover:bg-red-700 text-white">
                      {book.productType === 'video' ? (
                        <Link href={`/books/${book._id}/watch`}>
                          <PlayCircle className="h-4 w-4 mr-1.5" />
                          Watch
                        </Link>
                      ) : (
                        <Link href={`/books/${book._id}/download`}>
                          <Download className="h-4 w-4 mr-1.5" />
                          Download
                        </Link>
                      )}
                    </Button>
                  </div>
                ))}
              </CardContent>
            </Card>
          </section>
        )}

        <h2 className="text-2xl font-bold text-gray-900 mb-4">Order history</h2>

        {!orders ? (
          <div className="space-y-4">
            {[0, 1].map((i) => (
              <div key={i} className="h-32 rounded-xl bg-gray-100 animate-pulse" />
            ))}
          </div>
        ) : orders.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center">
              <Package className="h-12 w-12 text-gray-400 mx-auto mb-3" />
              <p className="text-gray-600 mb-4">
                {library.length > 0 ? 'No paid orders yet.' : 'You haven\u2019t ordered anything yet.'}
              </p>
              <Button asChild className="bg-red-600 hover:bg-red-700 text-white">
                <Link href="/books">Browse products</Link>
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {orders.map((order) => {
              const address = formatAddress(order.shippingAddress)
              return (
                <Card key={order._id}>
                  <CardContent className="p-5 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="font-semibold text-gray-900">Order #{orderNumber(order)}</p>
                        <p className="text-sm text-gray-500">{new Date(order.createdAt).toLocaleDateString()}</p>
                      </div>
                      <span className={`rounded-full px-3 py-1 text-xs font-medium ${ORDER_STATUS_CLASSES[order.status]}`}>
                        {ORDER_STATUS_LABELS[order.status]}
                      </span>
                    </div>
                    <ul className="text-sm text-gray-700 space-y-1">
                      {order.items.map((item) => (
                        <li key={item.book} className="flex justify-between gap-4">
                          <span>
                            {item.productType !== 'physical' ? (
                              <Link href={`/books/${item.book}`} className="text-red-600 hover:underline">
                                {item.title}
                              </Link>
                            ) : (
                              item.title
                            )}{' '}
                            × {item.quantity}
                          </span>
                          <span>{formatMoney(item.unitPrice * item.quantity, order.currency)}</span>
                        </li>
                      ))}
                    </ul>
                    <p className="text-sm font-semibold text-gray-900 text-right">
                      Total {formatMoney(order.total, order.currency)}
                      {order.requiresShipping && (
                        <span className="font-normal text-gray-500">
                          {' '}(shipping {order.shippingCost ? formatMoney(order.shippingCost, order.currency) : 'free'})
                        </span>
                      )}
                    </p>
                    {order.requiresShipping && address.length > 0 && (
                      <p className="text-sm text-gray-600">Ships to: {address.join(', ')}</p>
                    )}
                    {order.trackingNumber && (
                      <p className="text-sm text-gray-700">
                        Tracking{order.carrier ? ` (${order.carrier})` : ''}:{' '}
                        <span className="font-medium">{order.trackingNumber}</span>
                      </p>
                    )}
                  </CardContent>
                </Card>
              )
            })}
          </div>
        )}
      </main>
      <Footer />
    </div>
  )
}
