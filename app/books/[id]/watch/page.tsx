'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { useParams, useRouter } from 'next/navigation'
import { ArrowLeft, Loader2 } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import Navbar from '@/components/Navbar'
import Footer from '@/components/Footer'
import api from '@/lib/api'
import { useAuth } from '@/contexts/AuthContext'

// Plays a video the member owns. The page address never expires; the video link behind it
// does, so if playback stops working a fresh link is fetched and it carries on from there.
export default function WatchPage() {
  const params = useParams()
  const router = useRouter()
  const { user, loading } = useAuth()
  const videoRef = useRef<HTMLVideoElement>(null)
  const resumeAt = useRef(0)
  const lastRefresh = useRef(0)
  const [video, setVideo] = useState<{ url: string; title: string } | null>(null)
  const [error, setError] = useState('')
  const bookId = params.id as string
  const userId = user?.id

  const loadVideo = useCallback(async () => {
    try {
      const response = await api.get(`/books/${bookId}/watch`)
      setVideo(response.data)
    } catch (err: any) {
      setError(
        err.response?.status === 403
          ? "This video belongs to a product you haven't bought on this account."
          : err.response?.data?.message || 'The video could not be loaded. Please try again.'
      )
    }
  }, [bookId])

  useEffect(() => {
    if (loading) return
    if (!userId) {
      router.replace(`/login?next=${encodeURIComponent(`/books/${bookId}/watch`)}`)
      return
    }
    loadVideo()
  }, [loading, userId, bookId, router, loadVideo])

  const handlePlaybackError = () => {
    // Already tried a fresh link moments ago: the file itself is the problem
    if (Date.now() - lastRefresh.current < 30000) {
      setError('This video could not be played. Please check your connection and try again.')
      return
    }
    lastRefresh.current = Date.now()
    resumeAt.current = videoRef.current?.currentTime || 0
    loadVideo()
  }

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <Navbar />
      <main className="flex-1 max-w-5xl mx-auto w-full px-4 py-8">
        <Link href="/orders" className="mb-4 inline-flex items-center text-sm text-gray-600 hover:text-red-600">
          <ArrowLeft className="h-4 w-4 mr-1" />
          My orders
        </Link>
        {error ? (
          <Card>
            <CardContent className="py-12 text-center space-y-4">
              <p className="text-gray-700">{error}</p>
              <Button asChild variant="outline">
                <Link href={`/books/${bookId}`}>View product</Link>
              </Button>
            </CardContent>
          </Card>
        ) : (
          <>
            <div className="flex aspect-video w-full items-center justify-center overflow-hidden rounded-xl bg-black">
              {video ? (
                <video
                  ref={videoRef}
                  key={video.url}
                  src={video.url}
                  controls
                  controlsList="nodownload"
                  onContextMenu={(e) => e.preventDefault()}
                  playsInline
                  preload="metadata"
                  onLoadedMetadata={(e) => {
                    if (resumeAt.current > 0) {
                      e.currentTarget.currentTime = resumeAt.current
                      e.currentTarget.play().catch(() => {})
                      resumeAt.current = 0
                    }
                  }}
                  onError={handlePlaybackError}
                  className="h-full w-full"
                />
              ) : (
                <Loader2 className="h-8 w-8 animate-spin text-white" />
              )}
            </div>
            {video && <h1 className="mt-4 text-2xl font-bold text-gray-900">{video.title}</h1>}
          </>
        )}
      </main>
      <Footer />
    </div>
  )
}
