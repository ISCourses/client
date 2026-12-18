'use client'

import { useEffect, useState } from 'react'

// The shopping cart, kept in this browser so it survives logging in and closing the tab.
// Only product ids and quantities are stored; prices always come from the server.

export type CartItem = { bookId: string; quantity: number }

export const MAX_QUANTITY = 10
const CART_KEY = 'cart.items'
const CART_EVENT = 'cart:changed'

export function readCart(): CartItem[] {
  try {
    const items = JSON.parse(localStorage.getItem(CART_KEY) || '[]')
    if (!Array.isArray(items)) return []
    return items.filter((i) => typeof i?.bookId === 'string' && Number.isInteger(i.quantity) && i.quantity > 0)
  } catch {
    return []
  }
}

function writeCart(items: CartItem[]) {
  try {
    localStorage.setItem(CART_KEY, JSON.stringify(items))
  } catch {
    // Storage unavailable (private browsing): the cart can't be kept
  }
  window.dispatchEvent(new Event(CART_EVENT))
}

// Returns false when a download or video is already in the cart (they are bought once)
export function addToCart(bookId: string, { single = false } = {}): boolean {
  const items = readCart()
  const existing = items.find((i) => i.bookId === bookId)
  if (existing && single) return false
  if (existing) existing.quantity = Math.min(MAX_QUANTITY, existing.quantity + 1)
  else items.push({ bookId, quantity: 1 })
  writeCart(items)
  return true
}

export function setCartQuantity(bookId: string, quantity: number) {
  const clean = Math.min(MAX_QUANTITY, Math.max(1, Math.floor(quantity) || 1))
  writeCart(readCart().map((i) => (i.bookId === bookId ? { ...i, quantity: clean } : i)))
}

export function removeFromCart(bookIds: string[]) {
  const items = readCart()
  const remaining = items.filter((i) => !bookIds.includes(i.bookId))
  if (remaining.length !== items.length) writeCart(remaining)
}

// The cart, updating whenever it changes (in this tab or another). null until it has loaded.
export function useCart() {
  const [items, setItems] = useState<CartItem[] | null>(null)

  useEffect(() => {
    const refresh = () => setItems(readCart())
    refresh()
    window.addEventListener(CART_EVENT, refresh)
    window.addEventListener('storage', refresh)
    return () => {
      window.removeEventListener(CART_EVENT, refresh)
      window.removeEventListener('storage', refresh)
    }
  }, [])

  return { items, count: (items ?? []).reduce((sum, i) => sum + i.quantity, 0) }
}
