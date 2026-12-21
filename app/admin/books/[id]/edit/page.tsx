'use client'

import { useState, useEffect, useRef } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { useRouter, useParams } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { ArrowLeft, Save, Loader2, Upload, X, FileText } from 'lucide-react'
import Link from 'next/link'
import AdminSidebar from '@/components/AdminSidebar'
import ProductVideoUpload from '@/components/admin/ProductVideoUpload'
import api from '@/lib/api'
import { useCategoryNames, withCurrentCategory } from '@/lib/use-categories'
import toast from 'react-hot-toast'
import { Book, ProductType } from '@/types/book'

interface BookForm {
  title: string
  author: string
  description: string
  category: string
  price: number
  currency: string
  language: string
  pages: number | ''
  isbn: string
  publisher: string
  publicationYear: number | ''
  coverImage: string
  productType: ProductType
  shippingPrice: number | ''
  shippingPriceWithOthers: number | ''
  pdfFile: string
  tags: string
  isPublished: boolean
  isFeatured: boolean
}

export default function EditBookPage() {
  const categoryNames = useCategoryNames()
  const { user, loading } = useAuth()
  const router = useRouter()
  const params = useParams()
  const bookId = params.id as string
  const [submitting, setSubmitting] = useState(false)
  const [loadingBook, setLoadingBook] = useState(true)
  const [coverImage, setCoverImage] = useState('')
  const [uploadingCover, setUploadingCover] = useState(false)
  const [pdfFile, setPdfFile] = useState('')
  const [uploadingPdf, setUploadingPdf] = useState(false)
  const [videoFile, setVideoFile] = useState('')
  const [uploadingVideo, setUploadingVideo] = useState(false)
  const coverInputRef = useRef<HTMLInputElement>(null)
  const pdfInputRef = useRef<HTMLInputElement>(null)

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
    watch
  } = useForm<BookForm>({
    defaultValues: {
      productType: 'digital',
      currency: 'USD',
      language: 'English',
      isPublished: false,
      isFeatured: false,
      tags: ''
    }
  })

  // react-hook-form gives '' until a number is typed
  const hasOwnShipping = `${watch('shippingPrice') ?? ''}` !== ''
  const categoryOptions = withCurrentCategory(categoryNames, watch('category'))

  useEffect(() => {
    if (user?.role === 'admin' && bookId) {
      fetchBook()
    }
  }, [user, bookId])

  const fetchBook = async () => {
    try {
      setLoadingBook(true)
      const response = await api.get(`/books/${bookId}`)
      const book: Book = response.data
      
      setCoverImage(book.coverImage || '')
      setPdfFile(book.pdfFile || '')
      setVideoFile(book.videoFile || '')
      reset({
        title: book.title || '',
        author: book.author || '',
        description: book.description || '',
        category: book.category || '',
        price: book.price || 0,
        currency: book.currency || 'USD',
        language: book.language || 'English',
        pages: book.pages || '',
        isbn: book.isbn || '',
        publisher: book.publisher || '',
        publicationYear: book.publicationYear || '',
        coverImage: book.coverImage || '',
        productType: book.productType || 'digital',
        shippingPrice: book.shippingPrice ?? '',
        shippingPriceWithOthers: book.shippingPriceWithOthers ?? '',
        pdfFile: book.pdfFile || '',
        tags: book.tags?.join(', ') || '',
        isPublished: book.isPublished || false,
        isFeatured: book.isFeatured || false
      })
    } catch (error: any) {
      console.error('Failed to fetch book:', error)
      toast.error(error.response?.data?.message || 'Failed to load book')
      router.push('/admin/books')
    } finally {
      setLoadingBook(false)
    }
  }

  const handleCoverImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    if (!file.type.startsWith('image/')) {
      toast.error('Please upload an image file')
      return
    }

    setUploadingCover(true)
    try {
      const formData = new FormData()
      formData.append('image', file)

      const response = await api.post('/upload/image', formData)
      setCoverImage(response.data.url)
      toast.success('Cover image uploaded successfully!')
    } catch (error: any) {
      console.error('Failed to upload cover image:', error)
      toast.error(error.response?.data?.message || 'Failed to upload cover image')
    } finally {
      setUploadingCover(false)
      if (coverInputRef.current) {
        coverInputRef.current.value = ''
      }
    }
  }

  const handleRemoveCover = () => {
    setCoverImage('')
    if (coverInputRef.current) {
      coverInputRef.current.value = ''
    }
  }

  const handlePdfUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    if (file.type !== 'application/pdf') {
      toast.error('Please upload a PDF file')
      return
    }

    setUploadingPdf(true)
    try {
      const formData = new FormData()
      formData.append('pdf', file)

      const response = await api.post('/upload/pdf?purpose=product', formData)
      setPdfFile(response.data.url)
      toast.success('PDF uploaded successfully!')
    } catch (error: any) {
      console.error('Failed to upload PDF:', error)
      toast.error(error.response?.data?.message || 'Failed to upload PDF')
    } finally {
      setUploadingPdf(false)
      if (pdfInputRef.current) {
        pdfInputRef.current.value = ''
      }
    }
  }

  // Product PDFs are private, so preview through a short-lived link (saved PDFs only)
  const previewPdf = async () => {
    const newWindow = window.open('', '_blank')
    try {
      const response = await api.get(`/books/${bookId}/download`)
      if (newWindow) newWindow.location.href = response.data.url
    } catch (error: any) {
      newWindow?.close()
      toast.error(error.response?.data?.message || 'Save the product first, then preview the PDF')
    }
  }

  const handleRemovePdf = () => {
    setPdfFile('')
    if (pdfInputRef.current) {
      pdfInputRef.current.value = ''
    }
  }

  const onSubmit = async (data: BookForm) => {
    if (data.productType === 'video' && data.isPublished && !videoFile) {
      toast.error('Upload the video before publishing, or save it as a draft')
      return
    }
    const shippingPrice = data.productType === 'physical' && data.shippingPrice !== '' ? Number(data.shippingPrice) : null
    setSubmitting(true)
    try {
      const bookData = {
        ...data,
        coverImage: coverImage || data.coverImage, // Use uploaded cover if available, otherwise use URL
        pdfFile: pdfFile || data.pdfFile, // Use uploaded PDF if available, otherwise use URL
        videoFile,
        // Blank shipping prices fall back to Settings → Shipping
        shippingPrice,
        shippingPriceWithOthers:
          shippingPrice !== null && data.shippingPriceWithOthers !== '' ? Number(data.shippingPriceWithOthers) : null,
        tags: data.tags ? data.tags.split(',').map(tag => tag.trim()) : [],
        // Leave ISBN out when blank: the database requires unique ISBNs, and an empty one counts as a value
        isbn: data.isbn?.trim() || undefined,
        // Optional number fields: send null when left blank
        pages: data.pages ? Number(data.pages) : null,
        publicationYear: data.publicationYear ? Number(data.publicationYear) : null
      }
      await api.put(`/books/${bookId}`, bookData)
      toast.success('Product updated successfully!')
      router.push('/admin/books')
    } catch (error: any) {
      console.error('Failed to update book:', error)
      toast.error(error.response?.data?.message || 'Failed to update book')
    } finally {
      setSubmitting(false)
    }
  }

  if (loading || loadingBook) {
    return (
      <div className="min-h-screen bg-white flex flex-col lg:flex-row">
        <AdminSidebar />
        <div className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8">
          <div className="animate-pulse">
            <div className="h-8 bg-gray-100 rounded w-1/3 mb-8"></div>
            <div className="h-96 bg-gray-100 rounded"></div>
          </div>
        </div>
      </div>
    )
  }

  if (!user || user.role !== 'admin') {
    return null
  }

  return (
    <div className="min-h-screen bg-white flex flex-col lg:flex-row">
      <AdminSidebar />
      
      <div className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8">
        <div className="mb-8">
          <div className="flex items-center space-x-4 mb-4">
            <Link href="/admin/books">
              <Button variant="outline" className="bg-white border-gray-300 text-gray-900 hover:bg-gray-100">
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back to Products
              </Button>
            </Link>
          </div>
          <h1 className="text-3xl font-bold text-gray-900">Edit Product</h1>
          <p className="text-gray-600">Update product information</p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          <Card className="bg-white border-gray-200">
            <CardHeader>
              <CardTitle className="text-gray-900">Product Information</CardTitle>
              <CardDescription className="text-gray-600">
                Update the book details
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-900 mb-2">
                    Title *
                  </label>
                  <Input
                    {...register('title', { required: 'Title is required' })}
                    placeholder="Enter book title"
                    className="bg-white border-gray-300 text-gray-900 placeholder-gray-400"
                  />
                  {errors.title && (
                    <p className="mt-1 text-sm text-red-400">{errors.title.message}</p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-900 mb-2">
                    Author
                  </label>
                  <Input
                    {...register('author')}
                    placeholder="Enter author name"
                    className="bg-white border-gray-300 text-gray-900 placeholder-gray-400"
                  />
                  {errors.author && (
                    <p className="mt-1 text-sm text-red-400">{errors.author.message}</p>
                  )}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-900 mb-2">
                  Description *
                </label>
                <textarea
                  {...register('description', { required: 'Description is required' })}
                  placeholder="Enter book description"
                  rows={4}
                  className="w-full px-3 py-2 bg-white border border-gray-300 rounded-md text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-red-500"
                />
                {errors.description && (
                  <p className="mt-1 text-sm text-red-400">{errors.description.message}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-900 mb-2">
                  Product type *
                </label>
                <select
                  {...register('productType')}
                  className="w-full px-3 py-2 bg-white border border-gray-300 rounded-md text-gray-900 focus:outline-none focus:ring-2 focus:ring-red-500"
                >
                  <option value="digital">Digital (PDF download)</option>
                  <option value="video">Video (watched on this site)</option>
                  <option value="physical">Physical item (shipped to the buyer)</option>
                </select>
                <p className="mt-1 text-xs text-gray-500">
                  {watch('productType') === 'physical'
                    ? 'Buyers enter a shipping address at checkout.'
                    : watch('productType') === 'video'
                    ? 'Buyers watch it on this site from their account after paying.'
                    : 'Buyers download the PDF after paying (free products: after logging in).'}
                </p>
              </div>

              {watch('productType') === 'physical' && (
                <div className="rounded-lg border border-gray-200 bg-gray-50 p-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-900 mb-2">Shipping when bought alone ($)</label>
                      <Input
                        type="number"
                        step="0.01"
                        min="0"
                        {...register('shippingPrice', { min: { value: 0, message: 'Shipping can’t be negative' } })}
                        placeholder="Use store setting"
                        className="bg-white border-gray-300 text-gray-900 placeholder-gray-400"
                      />
                      {errors.shippingPrice && <p className="mt-1 text-sm text-red-400">{errors.shippingPrice.message}</p>}
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-900 mb-2">
                        Shipping with other items ($ each)
                      </label>
                      <Input
                        type="number"
                        step="0.01"
                        min="0"
                        disabled={!hasOwnShipping}
                        {...register('shippingPriceWithOthers', { min: { value: 0, message: 'Shipping can’t be negative' } })}
                        placeholder={hasOwnShipping ? 'Same as alone' : 'Set the first price to use this'}
                        className="bg-white border-gray-300 text-gray-900 placeholder-gray-400"
                      />
                      {errors.shippingPriceWithOthers && (
                        <p className="mt-1 text-sm text-red-400">{errors.shippingPriceWithOthers.message}</p>
                      )}
                    </div>
                  </div>
                  <p className="mt-2 text-xs text-gray-500">
                    The item in an order with the highest shipping pays its full price; every other item, including extra
                    copies, pays its “with other items” price. Enter 0 for free. Leave both blank to use Settings → Shipping.
                  </p>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-900 mb-2">
                    Category *
                  </label>
                  <select
                    key={categoryOptions.join('|')}
                    {...register('category', { required: 'Category is required' })}
                    className="w-full px-3 py-2 bg-white border border-gray-300 rounded-md text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-red-500"
                  >
                    <option value="">Select category</option>
                    {categoryOptions.map((category) => (
                      <option key={category} value={category}>
                        {category}
                      </option>
                    ))}
                  </select>
                  {errors.category && (
                    <p className="mt-1 text-sm text-red-400">{errors.category.message}</p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-900 mb-2">
                    Price *
                  </label>
                  <Input
                    type="number"
                    step="0.01"
                    {...register('price', {
                      required: 'Price is required',
                      min: 0,
                      validate: (v, values) =>
                        values.productType !== 'physical' || Number(v) >= 0.5 || 'Physical items need a price of at least $0.50'
                    })}
                    placeholder="0.00"
                    className="bg-white border-gray-300 text-gray-900 placeholder-gray-400"
                  />
                  {errors.price && (
                    <p className="mt-1 text-sm text-red-400">{errors.price.message}</p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-900 mb-2">
                    Currency
                  </label>
                  <Input
                    {...register('currency')}
                    placeholder="USD"
                    className="bg-white border-gray-300 text-gray-900 placeholder-gray-400"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-900 mb-2">
                    Language
                  </label>
                  <Input
                    {...register('language')}
                    placeholder="English"
                    className="bg-white border-gray-300 text-gray-900 placeholder-gray-400"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-900 mb-2">
                    Pages
                  </label>
                  <Input
                    type="number"
                    {...register('pages', { validate: (v) => !v || Number(v) >= 1 || 'Pages must be at least 1' })}
                    placeholder="Number of pages"
                    className="bg-white border-gray-300 text-gray-900 placeholder-gray-400"
                  />
                  {errors.pages && (
                    <p className="mt-1 text-sm text-red-400">{errors.pages.message}</p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-900 mb-2">
                    ISBN
                  </label>
                  <Input
                    {...register('isbn')}
                    placeholder="ISBN number"
                    className="bg-white border-gray-300 text-gray-900 placeholder-gray-400"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-900 mb-2">
                    Publisher
                  </label>
                  <Input
                    {...register('publisher')}
                    placeholder="Publisher name"
                    className="bg-white border-gray-300 text-gray-900 placeholder-gray-400"
                  />
                  {errors.publisher && (
                    <p className="mt-1 text-sm text-red-400">{errors.publisher.message}</p>
                  )}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-900 mb-2">
                  Publication Year
                </label>
                <Input
                  type="number"
                  {...register('publicationYear', { validate: (v) => !v || (Number(v) >= 1000 && Number(v) <= new Date().getFullYear() + 1) || 'Enter a valid year' })}
                  placeholder="2024"
                  className="bg-white border-gray-300 text-gray-900 placeholder-gray-400"
                />
                {errors.publicationYear && (
                  <p className="mt-1 text-sm text-red-400">{errors.publicationYear.message}</p>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-900 mb-2">
                    Cover Image
                  </label>
                  <div className="space-y-2">
                    <input
                      type="file"
                      ref={coverInputRef}
                      accept="image/*"
                      onChange={handleCoverImageUpload}
                      className="hidden"
                    />
                    {coverImage ? (
                      <div className="relative">
                        <img 
                          src={coverImage} 
                          alt="Cover" 
                          className="w-full h-64 object-cover rounded-md border border-gray-300"
                        />
                        <button
                          type="button"
                          onClick={handleRemoveCover}
                          className="absolute top-2 right-2 bg-red-600 text-white p-1 rounded-full hover:bg-red-700"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    ) : (
                      <Button
                        type="button"
                        variant="outline"
                        onClick={(e) => {
                          e.preventDefault()
                          e.stopPropagation()
                          coverInputRef.current?.click()
                        }}
                        disabled={uploadingCover}
                        className="w-full cursor-pointer bg-white border-gray-300 text-gray-900 hover:bg-gray-100"
                      >
                        {uploadingCover ? (
                          <>
                            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                            Uploading...
                          </>
                        ) : (
                          <>
                            <Upload className="h-4 w-4 mr-2" />
                            Upload Cover Image
                          </>
                        )}
                      </Button>
                    )}
                  </div>
                  <p className="mt-1 text-xs text-gray-500">Upload a cover image for the book (recommended)</p>
                  
                  <div className="mt-4">
                    <label className="block text-sm font-medium text-gray-900 mb-2">
                      Cover Image URL (Alternative)
                    </label>
                    <Input
                      {...register('coverImage')}
                      placeholder="https://example.com/image.jpg"
                      className="bg-white border-gray-300 text-gray-900 placeholder-gray-400"
                    />
                    <p className="mt-1 text-xs text-gray-500">Or enter a URL for the cover image</p>
                  </div>
                </div>

                {watch('productType') === 'video' && (
                  <ProductVideoUpload
                    value={videoFile}
                    onChange={setVideoFile}
                    onUploadingChange={setUploadingVideo}
                    previewHref={`/books/${bookId}/watch`}
                  />
                )}

                {watch('productType') === 'digital' && (
                <div>
                  <label className="block text-sm font-medium text-gray-900 mb-2">
                    PDF File
                  </label>
                  <div className="space-y-2">
                    <input
                      type="file"
                      ref={pdfInputRef}
                      accept="application/pdf"
                      onChange={handlePdfUpload}
                      className="hidden"
                    />
                    {pdfFile ? (
                      <div className="relative p-4 border border-gray-300 rounded-md bg-gray-50">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center space-x-2">
                            <FileText className="h-5 w-5 text-red-600" />
                            <span className="text-sm text-gray-700">PDF uploaded</span>
                          </div>
                          <button
                            type="button"
                            onClick={handleRemovePdf}
                            className="text-red-600 hover:text-red-700"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={previewPdf}
                          className="text-xs text-blue-600 hover:underline mt-2 block"
                        >
                          View PDF
                        </button>
                      </div>
                    ) : (
                      <Button
                        type="button"
                        variant="outline"
                        onClick={(e) => {
                          e.preventDefault()
                          e.stopPropagation()
                          pdfInputRef.current?.click()
                        }}
                        disabled={uploadingPdf}
                        className="w-full cursor-pointer bg-white border-gray-300 text-gray-900 hover:bg-gray-100"
                      >
                        {uploadingPdf ? (
                          <>
                            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                            Uploading...
                          </>
                        ) : (
                          <>
                            <Upload className="h-4 w-4 mr-2" />
                            Upload PDF
                          </>
                        )}
                      </Button>
                    )}
                  </div>
                  <p className="mt-1 text-xs text-gray-500">Upload the book PDF file (recommended)</p>
                  
                  <div className="mt-4">
                    <label className="block text-sm font-medium text-gray-900 mb-2">
                      PDF File URL (Alternative)
                    </label>
                    <Input
                      {...register('pdfFile')}
                      placeholder="https://example.com/book.pdf"
                      className="bg-white border-gray-300 text-gray-900 placeholder-gray-400"
                    />
                    <p className="mt-1 text-xs text-gray-500">Or enter a URL for the PDF file</p>
                  </div>
                </div>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-900 mb-2">
                  Tags (comma-separated)
                </label>
                <Input
                  {...register('tags')}
                  placeholder="tag1, tag2, tag3"
                  className="bg-white border-gray-300 text-gray-900 placeholder-gray-400"
                />
              </div>

            </CardContent>
          </Card>

          <Card className="bg-white border-gray-200">
            <CardHeader>
              <CardTitle className="text-gray-900">Publish Settings</CardTitle>
              <CardDescription className="text-gray-600">
                Control when your book is visible to users
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="p-4 border-2 rounded-lg" style={{ borderColor: watch('isPublished') ? '#16a34a' : '#6b7280' }}>
                <div className="flex items-center justify-between">
                  <div>
                    <div className="flex items-center space-x-2 mb-2">
                      <input
                        type="checkbox"
                        {...register('isPublished')}
                        className="rounded border-gray-300 bg-white text-gray-900 focus:ring-red-500 w-5 h-5"
                      />
                      <label className="text-gray-900 font-semibold text-lg">
                        {watch('isPublished') ? 'Published' : 'Draft'}
                      </label>
                    </div>
                    <p className="text-sm text-gray-600 ml-7">
                      {watch('isPublished') 
                        ? '✓ Book will be visible to all users immediately' 
                        : '⚠ Book will be saved as draft - only admins can view it for testing'}
                    </p>
                  </div>
                  <div className={`px-3 py-1 rounded-full text-sm font-medium ${
                    watch('isPublished') 
                      ? 'bg-green-100 text-green-800' 
                      : 'bg-gray-100 text-gray-800'
                  }`}>
                    {watch('isPublished') ? 'Live' : 'Draft'}
                  </div>
                </div>
              </div>
              <div className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  {...register('isFeatured')}
                  className="rounded border-gray-300 bg-white text-gray-900 focus:ring-red-500"
                />
                <label className="text-gray-900">Feature this book on homepage</label>
              </div>
              <p className="text-xs text-gray-500">
                💡 Tip: Save as draft to test your book before making it public. You can publish it later from the books list.
              </p>
            </CardContent>
          </Card>

          <div className="flex justify-end space-x-4">
            <Link href="/admin/books">
              <Button type="button" variant="outline" className="bg-white border-gray-300 text-gray-900 hover:bg-gray-100">
                Cancel
              </Button>
            </Link>
            <Button 
              type="submit" 
              disabled={submitting || uploadingVideo}
              className="bg-red-600 text-white hover:bg-red-700"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Updating...
                </>
              ) : (
                <>
                  <Save className="h-4 w-4 mr-2" />
                  Update Product
                </>
              )}
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}

