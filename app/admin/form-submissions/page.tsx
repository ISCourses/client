'use client'

import { useEffect, useState } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { useRouter } from 'next/navigation'
import AdminSidebar from '@/components/AdminSidebar'
import RefundNote from '@/components/admin/RefundNote'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import api from '@/lib/api'
import toast from 'react-hot-toast'
import { Trash2, Mail, Heart } from 'lucide-react'

interface FormSubmission {
  _id: string
  type: 'contact' | 'donate'
  firstName: string
  lastName: string
  phone: string
  email: string
  message?: string
  donationFrequency?: string
  donationAmount?: number
  // '' = saved before online payments were set up
  paymentStatus?: '' | 'pending' | 'paid' | 'cancelled' | 'refunded'
  refunds?: { paymentIntentId: string; amount: number; refundedAt: string }[]
  // Monthly donations: every payment so far, and the latest failed one if it is still unpaid
  payments?: { invoiceId: string; amount: number; paidAt: string }[]
  failedPayment?: { amount: number; attempts: number; failedAt: string; nextAttemptAt?: string | null } | null
  amountPaid?: number | null
  paidAt?: string | null
  cancelledAt?: string | null
  read: boolean
  createdAt: string
}

export default function FormSubmissionsPage() {
  const { user, loading } = useAuth()
  const router = useRouter()
  const [submissions, setSubmissions] = useState<FormSubmission[]>([])
  const [loadingData, setLoadingData] = useState(true)
  const [tab, setTab] = useState<'contact' | 'donate'>('contact')
  const [showUnpaid, setShowUnpaid] = useState(false)

  useEffect(() => {
    if (!loading && (!user || user.role !== 'admin')) {
      router.push('/')
    }
  }, [user, loading, router])

  const fetchSubmissions = async () => {
    try {
      setLoadingData(true)
      const res = await api.get('/form-submissions/admin/all', { params: showUnpaid ? { includeUnpaid: 'true' } : {} })
      setSubmissions(res.data)
    } catch {
      toast.error('Failed to load submissions')
    } finally {
      setLoadingData(false)
    }
  }

  useEffect(() => {
    if (user?.role === 'admin') fetchSubmissions()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, showUnpaid])

  const markRead = async (id: string) => {
    try {
      await api.patch(`/form-submissions/admin/${id}/read`)
      setSubmissions((prev) => prev.map((s) => (s._id === id ? { ...s, read: true } : s)))
    } catch {
      toast.error('Failed to update')
    }
  }

  const deleteSubmission = async (id: string) => {
    if (!confirm('Delete this submission?')) return
    try {
      await api.delete(`/form-submissions/admin/${id}`)
      setSubmissions((prev) => prev.filter((s) => s._id !== id))
      toast.success('Deleted')
    } catch {
      toast.error('Failed to delete')
    }
  }

  const filtered = submissions.filter((s) => s.type === tab)
  const failing = submissions.filter((s) => s.failedPayment && s.paymentStatus !== 'cancelled')

  if (loading || loadingData) {
    return (
      <div className="min-h-screen bg-white flex flex-col lg:flex-row">
        <AdminSidebar />
        <div className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 animate-pulse h-96 bg-gray-100 rounded m-4 lg:m-8" />
      </div>
    )
  }

  if (!user || user.role !== 'admin') return null

  return (
    <div className="min-h-screen bg-white flex flex-col lg:flex-row">
      <AdminSidebar />
      <div className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Form submissions</h1>
          <p className="text-gray-600">View contact and donation form responses</p>
        </div>

        <Tabs value={tab} onValueChange={(v) => setTab(v as 'contact' | 'donate')}>
          <TabsList className="mb-6">
            <TabsTrigger value="contact" className="flex items-center gap-2">
              <Mail className="h-4 w-4" />
              Contact ({submissions.filter((s) => s.type === 'contact').length})
            </TabsTrigger>
            <TabsTrigger value="donate" className="flex items-center gap-2">
              <Heart className="h-4 w-4" />
              Donate ({submissions.filter((s) => s.type === 'donate').length})
            </TabsTrigger>
          </TabsList>

          <TabsContent value={tab}>
            {tab === 'donate' && <RefundNote donations />}
            {tab === 'donate' && failing.length > 0 && (
              <p className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">
                <strong>
                  {failing.length === 1 ? '1 monthly donation has' : `${failing.length} monthly donations have`} a failed payment:
                </strong>{' '}
                {failing.map((s) => `${s.firstName} ${s.lastName}`).join(', ')}
              </p>
            )}
            {tab === 'donate' && (
              <label className="mb-4 flex items-center gap-2 text-sm text-gray-700">
                <input
                  type="checkbox"
                  checked={showUnpaid}
                  onChange={(e) => setShowUnpaid(e.target.checked)}
                  className="rounded border-gray-300"
                />
                Also show donors who started but didn&apos;t finish paying
              </label>
            )}
            {filtered.length === 0 ? (
              <Card>
                <CardContent className="py-12 text-center text-gray-500">No submissions yet.</CardContent>
              </Card>
            ) : (
              <div className="space-y-4">
                {filtered.map((s) => (
                  <Card key={s._id} className={!s.read ? 'border-red-200 bg-red-50/30' : ''}>
                    <CardHeader className="pb-2">
                      <div className="flex flex-wrap gap-3 lg:flex-nowrap items-start justify-between">
                        <div className="min-w-0 break-words">
                          <CardTitle className="text-lg text-gray-900">
                            {s.firstName} {s.lastName}
                          </CardTitle>
                          <CardDescription>
                            {s.email}
                            {s.phone && ` · ${s.phone}`}
                            {' · '}
                            {new Date(s.createdAt).toLocaleString()}
                          </CardDescription>
                        </div>
                        <div className="flex items-center gap-2">
                          {!s.read && <Badge className="bg-red-600">New</Badge>}
                          {!s.read && (
                            <Button size="sm" variant="outline" onClick={() => markRead(s._id)}>
                              Mark read
                            </Button>
                          )}
                          <Button size="sm" variant="outline" className="text-red-600" onClick={() => deleteSubmission(s._id)}>
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent>
                      {s.type === 'contact' && s.message && (
                        <p className="text-gray-700 whitespace-pre-wrap">{s.message}</p>
                      )}
                      {s.type === 'donate' && (
                        <div className="text-gray-700 space-y-1">
                          <p>
                            <strong>Frequency:</strong>{' '}
                            {s.donationFrequency === 'monthly' ? 'Monthly donation' : 'One-time donation'}
                          </p>
                          <p>
                            <strong>Amount:</strong> ${(s.amountPaid ?? s.donationAmount)?.toFixed(2)}
                            {s.donationFrequency === 'monthly' && ' / month'}
                          </p>
                          <p className="flex items-center gap-2">
                            <strong>Payment:</strong>
                            {s.paymentStatus === 'paid' && (
                              <Badge className="bg-green-100 text-green-800 hover:bg-green-100">
                                Paid{s.paidAt ? ` ${new Date(s.paidAt).toLocaleDateString()}` : ''}
                              </Badge>
                            )}
                            {s.paymentStatus === 'pending' && (
                              <Badge className="bg-amber-100 text-amber-800 hover:bg-amber-100">Not completed</Badge>
                            )}
                            {s.paymentStatus === 'cancelled' && (
                              <Badge className="bg-gray-200 text-gray-800 hover:bg-gray-200">
                                Monthly donation cancelled
                                {s.cancelledAt ? ` ${new Date(s.cancelledAt).toLocaleDateString()}` : ''}
                              </Badge>
                            )}
                            {s.paymentStatus === 'refunded' && (
                              <Badge className="bg-purple-100 text-purple-800 hover:bg-purple-100">Refunded</Badge>
                            )}
                            {!s.paymentStatus && (
                              <Badge className="bg-gray-100 text-gray-700 hover:bg-gray-100">Request only (not paid online)</Badge>
                            )}
                          </p>
                          {s.failedPayment && (
                            <p className="text-sm text-red-700">
                              <strong>Payment failed:</strong> ${s.failedPayment.amount.toFixed(2)} on{' '}
                              {new Date(s.failedPayment.failedAt).toLocaleDateString()}
                              {s.failedPayment.attempts > 1 && ` (${s.failedPayment.attempts} tries)`}.{' '}
                              {s.paymentStatus !== 'cancelled' &&
                                (s.failedPayment.nextAttemptAt
                                  ? `Stripe will try again on ${new Date(s.failedPayment.nextAttemptAt).toLocaleDateString()}.`
                                  : 'Stripe has no more tries scheduled.')}
                            </p>
                          )}
                          {!!s.payments?.length && (
                            <details className="text-sm">
                              <summary className="cursor-pointer">
                                <strong>Received so far:</strong> $
                                {s.payments.reduce((sum, p) => sum + p.amount, 0).toFixed(2)} from {s.payments.length}{' '}
                                {s.payments.length === 1 ? 'payment' : 'payments'}
                                {!!s.refunds?.length && ' (before refunds)'}
                              </summary>
                              <ul className="mt-1 ml-5 list-disc">
                                {[...s.payments].reverse().map((p) => (
                                  <li key={p.invoiceId}>
                                    {new Date(p.paidAt).toLocaleDateString()}: ${p.amount.toFixed(2)}
                                  </li>
                                ))}
                              </ul>
                            </details>
                          )}
                          {s.refunds?.map((r) => (
                            <p key={r.paymentIntentId} className="text-sm text-purple-800">
                              ${r.amount.toFixed(2)} refunded in Stripe on {new Date(r.refundedAt).toLocaleDateString()}
                            </p>
                          ))}
                        </div>
                      )}
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </div>
  )
}
