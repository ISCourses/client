'use client'

import { useCallback, useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import api from '@/lib/api'

interface SentNotification {
  _id: string
  subject: string
  recipientType: 'all' | 'enrolled' | 'selected'
  courseTitle?: string
  createdAt: string
  sent: number
  waiting: number
  skipped: number
  cancelled: number
  failures: { _id: string; email: string; error: string }[]
}

interface History {
  notifications: SentNotification[]
  dailyLimit: number
  sentToday: number
  // Set while sending waits for the daily limit to free up
  resumesAt: string | null
  // True when the email provider itself refused, rather than the limit set here
  providerLimit: boolean
}

const audience = (n: SentNotification) =>
  n.recipientType === 'all' ? 'All users' : n.recipientType === 'enrolled' ? `Enrolled in ${n.courseTitle}` : 'Selected users'

// Recent messages and how their emails went. Give it a new refreshKey after sending one.
export default function NotificationHistory({ refreshKey }: { refreshKey: number }) {
  const [history, setHistory] = useState<History | null>(null)
  const [limit, setLimit] = useState<string | null>(null)
  const items = history?.notifications
  const [failed, setFailed] = useState(false)

  const load = useCallback(async () => {
    try {
      const response = await api.get('/notifications')
      setHistory(response.data)
      setFailed(false)
    } catch {
      setFailed(true)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load, refreshKey])

  // Keep the numbers current while emails are still going out
  const sending = !!items?.some((n) => n.waiting > 0)
  const waiting = !!history?.resumesAt
  useEffect(() => {
    if (!sending) return
    const id = setInterval(load, waiting ? 60000 : 4000)
    return () => clearInterval(id)
  }, [sending, waiting, load])

  const act = async (request: () => Promise<any>, done?: string) => {
    try {
      const response = await request()
      toast.success(done || response.data.message)
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'That did not work. Please try again.')
    }
    load()
  }

  const retry = (id: string) => act(() => api.post(`/notifications/${id}/retry`))

  const stop = (n: SentNotification) => {
    if (!confirm(`Stop "${n.subject}"? The ${n.waiting} still to go will not be emailed.`)) return
    act(() => api.post(`/notifications/${n._id}/cancel`))
  }

  const saveLimit = async (e: React.FormEvent) => {
    e.preventDefault()
    await act(() => api.put('/notifications/daily-limit', { dailyLimit: Number(limit) }), 'Daily limit saved')
    setLimit(null)
  }

  return (
    <Card className="bg-white border-gray-200">
      <CardHeader>
        <CardTitle className="text-gray-900">Sent messages</CardTitle>
        <CardDescription className="text-gray-600">
          About one email goes out per second. You can leave this page while a message is sending.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {history && (
          <form onSubmit={saveLimit} className="mb-4 rounded-lg border border-gray-200 bg-gray-50 p-3 text-sm text-gray-700">
            <label htmlFor="daily-limit" className="font-medium text-gray-900">
              Most announcement emails per day
            </label>
            <div className="mt-2 flex items-center gap-2">
              <Input
                id="daily-limit"
                type="number"
                min={0}
                step={1}
                required
                value={limit ?? String(history.dailyLimit)}
                onChange={(e) => setLimit(e.target.value)}
                className="w-28 bg-white border-gray-300 text-gray-900"
              />
              {limit !== null && limit !== String(history.dailyLimit) && (
                <Button type="submit" size="sm">
                  Save
                </Button>
              )}
              <span>{history.sentToday} sent in the last 24 hours</span>
            </div>
            <p className="mt-2 text-xs text-gray-600">
              Anyone over the limit is emailed automatically over the following days. Set this lower than your email
              provider&apos;s daily limit, so sign-up and password codes always have room. 0 means no limit.
            </p>
          </form>
        )}
        {sending && history?.resumesAt && (
          <p className="mb-4 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
            <strong>{history.providerLimit ? 'Your email provider’s limit was reached.' : 'Today’s limit was reached.'}</strong>{' '}
            {history.providerLimit ? 'Sending tries again' : 'Sending continues'} automatically around{' '}
            {new Date(history.resumesAt).toLocaleString([], { weekday: 'short', hour: 'numeric', minute: '2-digit' })}.
          </p>
        )}
        {failed && <p className="mb-3 text-sm text-red-700">Sent messages could not be loaded.</p>}
        {items?.length === 0 && <p className="text-sm text-gray-600">Nothing sent in the last 90 days.</p>}
        <ul className="divide-y divide-gray-200">
          {items?.map((n) => (
            <li key={n._id} className="space-y-1 py-4 text-sm first:pt-0 last:pb-0">
              <p className="font-medium text-gray-900 break-words">{n.subject}</p>
              <p className="text-gray-600">
                {audience(n)} · {new Date(n.createdAt).toLocaleString()}
              </p>
              <p className="text-gray-700">
                {n.sent} sent
                {n.waiting > 0 && `, ${n.waiting} still to go`}
                {n.skipped > 0 && `, ${n.skipped} skipped (unsubscribed or deleted)`}
                {n.cancelled > 0 && `, ${n.cancelled} stopped`}
                {n.failures.length > 0 && <span className="font-medium text-red-700">, {n.failures.length} failed</span>}
              </p>
              {n.waiting > 0 && (
                <Button type="button" size="sm" variant="outline" onClick={() => stop(n)}>
                  Stop the rest
                </Button>
              )}
              {n.failures.length > 0 && (
                <>
                  <details>
                    <summary className="cursor-pointer text-red-700">Show who didn&apos;t get it</summary>
                    <ul className="mt-2 max-h-60 space-y-2 overflow-y-auto">
                      {n.failures.map((f) => (
                        <li key={f._id} className="break-words">
                          <span className="font-medium text-gray-900">{f.email}</span>
                          <span className="block text-xs text-gray-600">{f.error}</span>
                        </li>
                      ))}
                    </ul>
                  </details>
                  <Button type="button" size="sm" variant="outline" onClick={() => retry(n._id)}>
                    Try failed emails again
                  </Button>
                </>
              )}
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  )
}
