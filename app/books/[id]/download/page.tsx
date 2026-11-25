'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useParams, useRouter } from 'next/navigation'
import { Download, Loader2 } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import Navbar from '@/components/Navbar'
import Footer from '@/components/Footer'
import api from '@/lib/api'
import { useAuth } from '@/contexts/AuthContext'

// A permanent download address for a product the member owns. The address never
// expires; each visit asks the server for a fresh file link, which only works for the owner.
export default function DownloadPage() {
  const params = useParams()
  const router = useRouter()
  const { user, loading } = useAuth()
  const [error, setError] = useState('')
  const [fileUrl, setFileUrl] = useState('')
  const bookId = params.id as string

  useEffect(() => {
    if (loading) return
    if (!user) {
      router.replace(`/login?next=${encodeURIComponent(`/books/${bookId}/download`)}`)
      return
    }
    api
      .get(`/books/${bookId}/download`)
      .then((response) => {
        setFileUrl(response.data.url)
        window.location.href = response.data.url
      })
      .catch((err) => {
        setError(
          err.response?.status === 403
            ? "This download belongs to a product you haven't bought on this account."
            : err.response?.data?.message || 'The download could not be started. Please try again.'
        )
      })
  }, [loading, user, bookId, router])

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <Navbar />
      <main className="flex-1 max-w-lg mx-auto w-full px-4 py-16">
        <Card>
          <CardContent className="py-12 text-center space-y-4">
            {error ? (
              <>
                <p className="text-gray-700">{error}</p>
                <div className="flex flex-wrap justify-center gap-2">
                  <Button asChild variant="outline">
                    <Link href={`/books/${bookId}`}>View product</Link>
                  </Button>
                  <Button asChild variant="outline">
                    <Link href="/orders">My orders</Link>
                  </Button>
                </div>
              </>
            ) : fileUrl ? (
              <>
                <Download className="h-10 w-10 text-red-600 mx-auto" />
                <p className="text-gray-700">Your download should start automatically.</p>
                <Button asChild className="bg-red-600 hover:bg-red-700 text-white">
                  <a href={fileUrl}>Click here if it doesn&apos;t</a>
                </Button>
              </>
            ) : (
              <>
                <Loader2 className="h-8 w-8 animate-spin text-red-600 mx-auto" />
                <p className="text-gray-600">Preparing your download…</p>
              </>
            )}
          </CardContent>
        </Card>
      </main>
      <Footer />
    </div>
  )
}
