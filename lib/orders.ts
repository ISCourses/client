import type { ProductType } from '@/types/book'

export const PRODUCT_TYPE_LABELS: Record<ProductType, string> = {
  digital: 'PDF download',
  video: 'Video',
  physical: 'Ships to you',
}

export type OrderStatus = 'pending' | 'paid' | 'shipped' | 'delivered' | 'cancelled' | 'refunded'

export interface OrderItem {
  book: string
  title: string
  productType: ProductType
  unitPrice: number
  quantity: number
  accessRemovedAt?: string | null
}

export interface Order {
  _id: string
  user: string | { _id: string; name: string; email: string }
  items: OrderItem[]
  currency: string
  subtotal: number
  shippingCost: number
  total: number
  status: OrderStatus
  requiresShipping: boolean
  customerName: string
  customerEmail: string
  shippingAddress?: {
    name?: string
    line1?: string
    line2?: string
    city?: string
    state?: string
    postalCode?: string
    country?: string
  }
  carrier?: string
  trackingNumber?: string
  createdAt: string
  stripePaymentIntentId?: string
  refundedAmount?: number
  refundedAt?: string
  paidAt?: string
  shippedAt?: string
}

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  pending: 'Awaiting payment',
  paid: 'Paid',
  shipped: 'Shipped',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
  refunded: 'Refunded',
}

export const ORDER_STATUS_CLASSES: Record<OrderStatus, string> = {
  pending: 'bg-gray-100 text-gray-700',
  paid: 'bg-blue-100 text-blue-800',
  shipped: 'bg-amber-100 text-amber-800',
  delivered: 'bg-green-100 text-green-800',
  cancelled: 'bg-gray-200 text-gray-700',
  refunded: 'bg-purple-100 text-purple-800',
}

// Short number shown to buyers and in emails (matches the server's emails)
export function orderNumber(order: Pick<Order, '_id'>) {
  return order._id.slice(-8).toUpperCase()
}

export function formatMoney(amount: number, currency = 'USD') {
  try {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(amount)
  } catch {
    return `$${Number(amount).toFixed(2)}`
  }
}

export function formatAddress(address: Order['shippingAddress']): string[] {
  if (!address?.line1) return []
  return [
    address.name,
    address.line1,
    address.line2,
    [address.city, address.state, address.postalCode].filter(Boolean).join(', '),
    address.country,
  ].filter((line): line is string => !!line)
}
