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
  // 'digital' = PDF download; 'physical' = printed and shipped
  productType?: 'digital' | 'physical'
  // Only sent to admins; visitors get hasPdf and download through /books/:id/download
  pdfFile?: string
  hasPdf?: boolean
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

