'use client'

import { useState } from 'react'
import Link from 'next/link'
import { BookOpen, Eye, PlayCircle, ShoppingCart, Star, Truck } from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { isFreeProduct, isPhysicalProduct, useBuy } from '@/lib/use-buy'
import type { Book } from '@/types/book'

export default function ProductCard({ book }: { book: Book }) {
  const { buyNow, addItem, busyId } = useBuy()
  const [owned, setOwned] = useState(!!book.isPurchased)
  const physical = isPhysicalProduct(book)
  const free = isFreeProduct(book)
  const isVideo = book.productType === 'video'

  return (
    <Card className="flex flex-col hover:shadow-lg transition-shadow">
      <CardHeader>
        <Link href={`/books/${book._id}`} className="block aspect-[3/4] bg-gray-200 rounded-lg mb-4">
          <img
            src={book.coverImage || '/book-default.jpeg'}
            alt={book.title}
            className="w-full h-full object-cover rounded-lg"
          />
        </Link>
        <div className="flex items-center justify-between mb-2">
          {book.isFeatured && <Badge className="bg-red-600 text-white">Featured</Badge>}
          <div className="flex items-center text-sm text-gray-600">
            <Star className="h-4 w-4 text-yellow-400 mr-1" />
            {book.rating.average.toFixed(1)} ({book.rating.count})
          </div>
        </div>
        <CardTitle className="text-lg line-clamp-2">{book.title}</CardTitle>
        {book.author && <CardDescription className="line-clamp-2">by {book.author}</CardDescription>}
      </CardHeader>
      <CardContent className="mt-auto">
        <div className="space-y-2 mb-4">
          {isVideo && (
            <div className="flex items-center text-sm text-gray-600">
              <PlayCircle className="h-4 w-4 mr-2" />
              Video
            </div>
          )}
          {physical && (
            <div className="flex items-center text-sm text-gray-600">
              <Truck className="h-4 w-4 mr-2" />
              Ships to you
            </div>
          )}
          {book.pages ? (
            <div className="flex items-center text-sm text-gray-600">
              <BookOpen className="h-4 w-4 mr-2" />
              {book.pages} pages
            </div>
          ) : null}
          <div className="flex items-center text-sm text-gray-600">
            <span className="bg-red-100 text-red-600 px-2 py-1 rounded-full text-xs">{book.category}</span>
          </div>
        </div>

        <div className="flex items-center justify-between mb-4">
          <span className="text-2xl font-bold text-red-600">{free ? 'Free' : `$${book.price}`}</span>
          {!physical && !isVideo && <span className="text-sm text-gray-500">{book.downloads} downloads</span>}
        </div>

        {owned && !physical ? (
          <Button asChild size="sm" className="w-full">
            <Link href={isVideo ? `/books/${book._id}/watch` : `/books/${book._id}`}>
              {isVideo ? <PlayCircle className="h-4 w-4 mr-2" /> : <BookOpen className="h-4 w-4 mr-2" />}
              {isVideo ? 'Watch video' : 'You own this – open'}
            </Link>
          </Button>
        ) : (
          <div className="space-y-2">
            <div className="flex space-x-2">
              <Button asChild variant="outline" size="sm" className="flex-1">
                <Link href={`/books/${book._id}`}>
                  <Eye className="h-4 w-4 mr-2" />
                  View Details
                </Link>
              </Button>
              <Button
                size="sm"
                onClick={async () => {
                  if (await buyNow(book)) setOwned(true)
                }}
                disabled={busyId === book._id}
                className="flex-1"
              >
                {busyId === book._id ? 'Please wait...' : free ? 'Get for free' : 'Buy Now'}
              </Button>
            </div>
            {!free && (
              <Button variant="outline" size="sm" onClick={() => addItem(book)} className="w-full">
                <ShoppingCart className="h-4 w-4 mr-2" />
                Add to cart
              </Button>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
