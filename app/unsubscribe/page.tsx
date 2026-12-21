'use client'

import { Suspense, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import Navbar from '@/components/Navbar'
import Footer from '@/components/Footer'
import api from '@/lib/api'

// Reached from the link at the bottom of announcement emails. Needs a click to take effect,
// because some mail services open every link to scan it.
function Unsubscribe() {
  const params = useSearchParams()
  const u = params.get('u')
  const t = params.get('t')
  const [subscribed, setSubscribed] = useState<boolean | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const change = async (next: boolean) => {
    setBusy(true)
    setError('')
    try {
      await api.post('/notifications/unsubscribe', { u, t, subscribed: next })
      setSubscribed(next)
    } catch (e: any) {
      setError(e.response?.data?.message || 'Something went wrong. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  const title =
    subscribed === false ? 'You are unsubscribed' : subscribed ? 'You are subscribed again' : 'Unsubscribe from announcements?'

  return (
    <Card className="w-full max-w-md">
      <CardHeader>
        <CardTitle className="text-center text-2xl text-gray-900">{title}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4 text-center text-gray-600">
        {!u || !t ? (
          <p>This link is incomplete. Please open the unsubscribe link in the email again.</p>
        ) : (
          <>
            <p>
              {subscribed
                ? 'You will get our announcements again.'
                : 'You will still get emails about your account, such as login codes and order updates.'}
            </p>
            {error && (
              <p role="alert" className="text-sm text-red-700">
                {error}
              </p>
            )}
            <Button
              onClick={() => change(subscribed === false)}
              disabled={busy}
              variant={subscribed === false ? 'outline' : 'default'}
              className="w-full"
            >
              {busy ? 'Please wait…' : subscribed === false ? 'Subscribe again' : 'Unsubscribe'}
            </Button>
          </>
        )}
      </CardContent>
    </Card>
  )
}

export default function UnsubscribePage() {
  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <Navbar />
      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <Suspense fallback={null}>
          <Unsubscribe />
        </Suspense>
      </main>
      <Footer />
    </div>
  )
}
