'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import toast from 'react-hot-toast'
import api from '@/lib/api'
import { addToCart } from '@/lib/cart'
import { useAuth } from '@/contexts/AuthContext'
import type { ProductType } from '@/types/book'

type Buyable = { _id: string; price: number; productType?: ProductType }

export const isPhysicalProduct = (book: Pick<Buyable, 'productType'>) => book.productType === 'physical'

// Free downloads and videos are added to the account without a checkout
export const isFreeProduct = (book: Buyable) => !isPhysicalProduct(book) && !(book.price > 0)

// Buying, shared by every product button on the site
export function useBuy() {
  const { user } = useAuth()
  const router = useRouter()
  const [busyId, setBusyId] = useState('')

  // Buy now: straight to Stripe's checkout page, or added to the account if it's free.
  // Returns true when a free product was added.
  const buyNow = async (book: Buyable) => {
    if (!user) {
      toast('Please log in to continue')
      router.push(`/login?next=${encodeURIComponent(`/books/${book._id}`)}`)
      return false
    }
    setBusyId(book._id)
    try {
      if (isFreeProduct(book)) {
        await api.post(`/books/${book._id}/purchase`)
        toast.success('Added to your account!')
        return true
      }
      const response = await api.post('/orders/checkout', { bookId: book._id })
      window.location.href = response.data.url
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Could not start checkout')
    } finally {
      setBusyId('')
    }
    return false
  }

  const addItem = (book: Buyable) => {
    const added = addToCart(book._id, { single: !isPhysicalProduct(book) })
    if (added) toast.success('Added to your cart')
    else toast('This is already in your cart')
  }

  return { buyNow, addItem, busyId }
}
