'use client'

import { useRef, useState } from 'react'
import { Film, Upload, X } from 'lucide-react'
import toast from 'react-hot-toast'
import { Button } from '@/components/ui/button'
import api from '@/lib/api'

const PART_SIZE = 8 * 1024 * 1024
const MAX_TRIES = 3

type Props = {
  value: string
  onChange: (url: string) => void
  onUploadingChange: (uploading: boolean) => void
  // Opens the saved video (edit page only)
  previewHref?: string
}

// Uploads a product video in small pieces, so long videos work on slow or patchy connections
export default function ProductVideoUpload({ value, onChange, onUploadingChange, previewHref }: Props) {
  const inputRef = useRef<HTMLInputElement>(null)
  const controller = useRef<AbortController | null>(null)
  const [progress, setProgress] = useState<number | null>(null)

  const upload = async (file: File) => {
    if (!/\.(mp4|m4v|webm)$/i.test(file.name)) {
      toast.error('Please choose an MP4 or WebM video')
      return
    }
    const abort = new AbortController()
    controller.current = abort
    setProgress(0)
    onUploadingChange(true)
    let started: { key: string; uploadId: string } | null = null
    try {
      const start = await api.post('/upload/product-video/start', { filename: file.name, size: file.size })
      const session: { key: string; uploadId: string } = start.data
      started = session

      const parts: { partNumber: number; etag: string }[] = []
      const total = Math.ceil(file.size / PART_SIZE)
      for (let i = 0; i < total; i++) {
        const body = file.slice(i * PART_SIZE, (i + 1) * PART_SIZE)
        for (let attempt = 1; ; attempt++) {
          try {
            const response = await api.put('/upload/product-video/part', body, {
              params: { ...session, partNumber: i + 1 },
              headers: { 'Content-Type': 'application/octet-stream' },
              signal: abort.signal,
            })
            parts.push({ partNumber: i + 1, etag: response.data.etag })
            break
          } catch (error) {
            if (abort.signal.aborted || attempt >= MAX_TRIES) throw error
            await new Promise((resolve) => setTimeout(resolve, 1500 * attempt))
          }
        }
        setProgress(Math.round(((i + 1) / total) * 100))
      }
      if (abort.signal.aborted) throw new Error('cancelled')
      const done = await api.post('/upload/product-video/complete', { ...session, parts })
      onChange(done.data.url)
      toast.success('Video uploaded. Save the product to keep it.')
    } catch (error: any) {
      if (started) api.post('/upload/product-video/abort', started).catch(() => {})
      if (abort.signal.aborted) toast('Upload cancelled')
      else toast.error(error.response?.data?.message || 'The video could not be uploaded. Please try again.')
    } finally {
      setProgress(null)
      onUploadingChange(false)
      if (inputRef.current) inputRef.current.value = ''
    }
  }

  return (
    <div>
      <label className="block text-sm font-medium text-gray-900 mb-2">Video File *</label>
      <input
        type="file"
        ref={inputRef}
        accept="video/mp4,video/webm,.mp4,.m4v,.webm"
        onChange={(e) => {
          const file = e.target.files?.[0]
          if (file) upload(file)
        }}
        className="hidden"
      />
      {progress !== null ? (
        <div className="rounded-md border border-gray-300 bg-gray-50 p-4">
          <div className="mb-2 flex items-center justify-between text-sm text-gray-700">
            <span>Uploading… {progress}%</span>
            <button type="button" onClick={() => controller.current?.abort()} className="font-medium text-red-600 hover:underline">
              Cancel
            </button>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-gray-200">
            <div className="h-full bg-red-600 transition-all" style={{ width: `${progress}%` }} />
          </div>
          <p className="mt-2 text-xs text-gray-500">Keep this page open until it finishes.</p>
        </div>
      ) : value ? (
        <div className="rounded-md border border-gray-300 bg-gray-50 p-4">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-2 text-sm text-gray-700">
              <Film className="h-5 w-5 text-red-600" />
              Video uploaded
            </span>
            <button type="button" onClick={() => onChange('')} aria-label="Remove video" className="text-red-600 hover:text-red-700">
              <X className="h-4 w-4" />
            </button>
          </div>
          {previewHref && (
            <a href={previewHref} target="_blank" rel="noopener noreferrer" className="mt-2 block text-xs text-blue-600 hover:underline">
              Watch the saved video
            </a>
          )}
        </div>
      ) : (
        <Button
          type="button"
          variant="outline"
          onClick={() => inputRef.current?.click()}
          className="w-full bg-white border-gray-300 text-gray-900 hover:bg-gray-100"
        >
          <Upload className="h-4 w-4 mr-2" />
          Upload Video
        </Button>
      )}
      <p className="mt-1 text-xs text-gray-500">
        MP4 or WebM, up to 5 GB. Stored privately: only buyers can watch it, on this site.
      </p>
    </div>
  )
}
