'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Package, Truck } from 'lucide-react'
import toast from 'react-hot-toast'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import AdminSidebar from '@/components/AdminSidebar'
import RefundNote, { CheckRefundButton } from '@/components/admin/RefundNote'
import api from '@/lib/api'
import { useAuth } from '@/contexts/AuthContext'
import {
  ORDER_STATUS_CLASSES,
  ORDER_STATUS_LABELS,
  Order,
  OrderStatus,
  formatAddress,
  formatMoney,
  orderNumber,
} from '@/lib/orders'

const FILTERS: { value: string; label: string }[] = [
  { value: '', label: 'All paid orders' },
  { value: 'paid', label: 'Paid' },
  { value: 'shipped', label: 'Shipped' },
  { value: 'delivered', label: 'Delivered' },
  { value: 'cancelled', label: 'Cancelled' },
  { value: 'refunded', label: 'Refunded' },
  { value: 'pending', label: 'Unfinished checkouts' },
]

export default function AdminOrdersPage() {
  const { user, loading } = useAuth()
  const router = useRouter()
  const [orders, setOrders] = useState<Order[]>([])
  const [loadingOrders, setLoadingOrders] = useState(true)
  const [filter, setFilter] = useState('')
  const [shippingFor, setShippingFor] = useState<string | null>(null)
  const [carrier, setCarrier] = useState('')
  const [tracking, setTracking] = useState('')

  useEffect(() => {
    if (!loading && (!user || user.role !== 'admin')) router.push('/')
  }, [user, loading, router])

  const fetchOrders = async () => {
    setLoadingOrders(true)
    try {
      const response = await api.get('/orders/admin', { params: filter ? { status: filter } : {} })
      setOrders(response.data)
    } catch {
      toast.error('Failed to load orders')
    } finally {
      setLoadingOrders(false)
    }
  }

  useEffect(() => {
    if (user?.role === 'admin') fetchOrders()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, filter])

  const updateStatus = async (order: Order, status: OrderStatus, extra: Record<string, string> = {}) => {
    try {
      await api.put(`/orders/${order._id}/status`, { status, ...extra })
      toast.success(status === 'shipped' ? 'Marked shipped. The buyer has been emailed.' : `Marked ${ORDER_STATUS_LABELS[status].toLowerCase()}`)
      setShippingFor(null)
      fetchOrders()
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to update the order')
    }
  }

  const setAccess = async (order: Order, item: Order['items'][number], hasAccess: boolean) => {
    if (!hasAccess && !confirm(`Remove "${item.title}" from ${order.customerName || 'this buyer'}'s account?`)) return
    try {
      const response = await api.put(`/orders/${order._id}/access`, { bookId: item.book, hasAccess })
      toast.success(response.data.message)
      fetchOrders()
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to update access')
    }
  }

  const startShipping = (order: Order) => {
    setShippingFor(order._id)
    setCarrier(order.carrier || '')
    setTracking(order.trackingNumber || '')
  }

  if (loading || !user || user.role !== 'admin') return null

  return (
    <div className="min-h-screen bg-white flex flex-col lg:flex-row">
      <AdminSidebar />
      <div className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8">
        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Orders</h1>
            <p className="text-gray-600">Product purchases. Ship physical items and add tracking here.</p>
          </div>
          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            aria-label="Filter orders"
            className="h-10 px-3 bg-white border border-gray-200 rounded-md text-gray-900"
          >
            {FILTERS.map((f) => (
              <option key={f.value} value={f.value}>{f.label}</option>
            ))}
          </select>
        </div>

        <Card className="bg-white border-gray-200">
          <CardHeader>
            <CardTitle className="text-gray-900">{orders.length} order{orders.length === 1 ? '' : 's'}</CardTitle>
            <RefundNote />
          </CardHeader>
          <CardContent>
            {loadingOrders ? (
              <div className="space-y-3">
                {[0, 1, 2].map((i) => <div key={i} className="h-24 rounded bg-gray-100 animate-pulse" />)}
              </div>
            ) : orders.length === 0 ? (
              <div className="py-12 text-center text-gray-600">
                <Package className="h-12 w-12 text-gray-400 mx-auto mb-3" />
                No orders here yet.
              </div>
            ) : (
              <div className="divide-y divide-gray-200">
                {orders.map((order) => {
                  const address = formatAddress(order.shippingAddress)
                  return (
                    <div key={order._id} className="py-5 space-y-3">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="min-w-0 break-words">
                          <p className="font-semibold text-gray-900">
                            #{orderNumber(order)} · {formatMoney(order.total, order.currency)}
                          </p>
                          <p className="text-sm text-gray-600">
                            {order.customerName} · {order.customerEmail} · {new Date(order.createdAt).toLocaleString()}
                          </p>
                        </div>
                        <span className={`rounded-full px-3 py-1 text-xs font-medium ${ORDER_STATUS_CLASSES[order.status]}`}>
                          {ORDER_STATUS_LABELS[order.status]}
                        </span>
                      </div>

                      <div className="grid gap-3 md:grid-cols-2 text-sm">
                        <ul className="text-gray-700 space-y-1">
                          {order.items.map((item) => (
                            <li key={item.book}>
                              {item.title} × {item.quantity}{' '}
                              <span className="text-gray-500">
                                ({item.productType === 'physical' ? 'ships' : item.productType === 'video' ? 'video' : 'PDF'})
                              </span>
                            </li>
                          ))}
                          {order.requiresShipping && (
                            <li className="text-gray-500">
                              Shipping: {order.shippingCost ? formatMoney(order.shippingCost, order.currency) : 'free'}
                            </li>
                          )}
                        </ul>
                        {address.length > 0 && (
                          <div className="text-gray-700">
                            <p className="font-medium text-gray-900">Ship to</p>
                            {address.map((line) => <p key={line}>{line}</p>)}
                          </div>
                        )}
                      </div>

                      {((order.refundedAmount || 0) > 0 || order.status === 'refunded') && (
                        <div className="rounded-lg border border-purple-200 bg-purple-50 p-3 text-sm">
                          <p className="font-medium text-purple-900">
                            {order.status === 'refunded' ? 'Refunded' : 'Partly refunded'} in Stripe
                            {order.refundedAmount ? `: ${formatMoney(order.refundedAmount, order.currency)}` : ''}
                            {order.refundedAt ? ` on ${new Date(order.refundedAt).toLocaleDateString()}` : ''}
                          </p>
                          {order.items.filter((item) => item.productType !== 'physical').map((item) => (
                            <div key={item.book} className="mt-2 flex flex-wrap items-center justify-between gap-2 text-gray-700">
                              <span>
                                {item.accessRemovedAt ? `Access removed: ${item.title}` : `Buyer can still open: ${item.title}`}
                              </span>
                              <Button size="sm" variant="outline" onClick={() => setAccess(order, item, !!item.accessRemovedAt)} className="bg-white">
                                {item.accessRemovedAt ? 'Give access back' : 'Remove access'}
                              </Button>
                            </div>
                          ))}
                        </div>
                      )}

                      {order.trackingNumber && (
                        <p className="text-sm text-gray-700">
                          Tracking{order.carrier ? ` (${order.carrier})` : ''}: <span className="font-medium">{order.trackingNumber}</span>
                        </p>
                      )}

                      {shippingFor === order._id ? (
                        <div className="flex flex-col gap-2 rounded-lg border border-gray-200 bg-gray-50 p-3 sm:flex-row sm:items-end">
                          <div className="flex-1">
                            <label className="block text-xs font-medium text-gray-600 mb-1">Carrier</label>
                            <Input value={carrier} onChange={(e) => setCarrier(e.target.value)} placeholder="USPS" className="bg-white" />
                          </div>
                          <div className="flex-1">
                            <label className="block text-xs font-medium text-gray-600 mb-1">Tracking number (optional)</label>
                            <Input value={tracking} onChange={(e) => setTracking(e.target.value)} className="bg-white" />
                          </div>
                          <div className="flex gap-2">
                            <Button
                              size="sm"
                              onClick={() => updateStatus(order, 'shipped', { carrier, trackingNumber: tracking })}
                              className="bg-red-600 text-white hover:bg-red-700"
                            >
                              Save &amp; email buyer
                            </Button>
                            <Button size="sm" variant="outline" onClick={() => setShippingFor(null)}>Cancel</Button>
                          </div>
                        </div>
                      ) : (
                        order.status !== 'pending' && (
                          <div className="flex flex-wrap gap-2">
                            {order.requiresShipping && order.status === 'paid' && (
                              <Button size="sm" onClick={() => startShipping(order)} className="bg-red-600 text-white hover:bg-red-700">
                                <Truck className="h-4 w-4 mr-1" />
                                Mark shipped
                              </Button>
                            )}
                            {order.requiresShipping && order.status === 'shipped' && (
                              <>
                                <Button size="sm" variant="outline" onClick={() => updateStatus(order, 'delivered')}>
                                  Mark delivered
                                </Button>
                                <Button size="sm" variant="outline" onClick={() => startShipping(order)}>
                                  Edit tracking
                                </Button>
                              </>
                            )}
                            {(order.status === 'paid' || order.status === 'shipped') && (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => confirm('Mark this order cancelled? This does not refund the payment.') && updateStatus(order, 'cancelled')}
                              >
                                Cancel order
                              </Button>
                            )}
                            {order.status !== 'refunded' && (
                              <CheckRefundButton paymentIntentId={order.stripePaymentIntentId} onFound={fetchOrders} />
                            )}
                          </div>
                        )
                      )}
                    </div>
                  )
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
