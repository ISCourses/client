// 'digital' = PDF download; 'video' = watched on the site; 'physical' = shipped to the buyer
export type ProductType = 'digital' | 'video' | 'physical'

// Shared Book type definition
export interface Book {
  _id: string
  title: string
  author?: string
  description?: string
  category: string
  price: number
  currency?: string
  language?: string
  pages?: number
  isbn?: string
  publisher?: string
  publicationYear?: number
  coverImage?: string
  productType?: ProductType
  // Only sent to admins; visitors get hasPdf and download through /books/:id/download
  pdfFile?: string
  hasPdf?: boolean
  // Only sent to admins; visitors get hasVideo and watch through /books/:id/watch
  videoFile?: string
  hasVideo?: boolean
  // Shipping when bought alone, and per unit with other items; null uses the store setting
  shippingPrice?: number | null
  shippingPriceWithOthers?: number | null
  isPurchased?: boolean
  isPublished: boolean
  isFeatured?: boolean
  tags?: string[]
  downloads?: number
  rating: {
    average: number
    count: number
  }
  purchasedBy?: Array<{
    user: string
    purchasedAt: string
  }>
  createdAt?: string
  updatedAt?: string
}

