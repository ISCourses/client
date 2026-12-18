'use client'

import { useEffect, useState } from 'react'
import Navbar from '@/components/Navbar'
import Footer from '@/components/Footer'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import api from '@/lib/api'
import { HoneypotField, TurnstileWidget, useTurnstileSiteKey, HONEYPOT_FIELD } from '@/components/SpamProtection'
import toast from 'react-hot-toast'
import { usePublicSettings } from '@/contexts/PublicSettingsContext'
import { Heart, Loader2, LogIn, UserPlus } from 'lucide-react'
import Link from 'next/link'
import { useAuth } from '@/contexts/AuthContext'
import MonthlyDonations from '@/components/MonthlyDonations'

const PRESET_AMOUNTS = [25, 50, 100]

export default function DonatePage() {
  const { user, loading: authLoading } = useAuth()
  const [submitting, setSubmitting] = useState(false)
  const [honeypot, setHoneypot] = useState('')
  const [turnstileToken, setTurnstileToken] = useState('')
  const [turnstileReset, setTurnstileReset] = useState(0)
  const turnstileEnabled = !!useTurnstileSiteKey()
  const { settings, loading: settingsLoading } = usePublicSettings()
  const donationsOff = settings?.onlineDonations === false
  const [selectedAmount, setSelectedAmount] = useState<number | 'other'>(25)
  const [customAmount, setCustomAmount] = useState('')
  const [form, setForm] = useState({
    firstName: '',
    lastName: '',
    phone: '',
    email: '',
    donationFrequency: 'one-time'
  })

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    if (params.get('payment') === 'cancelled') {
      toast('Donation cancelled. You have not been charged.')
    }
    // Coming back from logging in to give monthly: keep what they had chosen
    if (params.get('frequency') === 'monthly') {
      setForm((prev) => ({ ...prev, donationFrequency: 'monthly' }))
    }
    const amount = Number(params.get('amount'))
    if (amount >= 1) {
      if (PRESET_AMOUNTS.includes(amount)) {
        setSelectedAmount(amount)
      } else {
        setSelectedAmount('other')
        setCustomAmount(String(amount))
      }
    }
  }, [])

  // Fill in the member's name and email (they can still change them)
  useEffect(() => {
    if (!user) return
    const [first, ...rest] = (user.name || '').trim().split(/\s+/)
    setForm((prev) => ({
      ...prev,
      firstName: prev.firstName || first || '',
      lastName: prev.lastName || rest.join(' '),
      email: prev.email || user.email || ''
    }))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id])

  // Monthly donations are tied to an account so the donor can manage or cancel them later
  const needsLogin = form.donationFrequency === 'monthly' && !authLoading && !user
  const returnTo = () => {
    const amount = selectedAmount === 'other' ? customAmount : String(selectedAmount)
    return encodeURIComponent(`/donate?frequency=monthly${Number(amount) >= 1 ? `&amount=${Number(amount)}` : ''}`)
  }

  const handleChange = (field: string, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }))
  }

  const getDonationAmount = () => {
    if (selectedAmount === 'other') {
      return Number(customAmount)
    }
    return selectedAmount
  }

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (needsLogin) return
    const amount = getDonationAmount()
    if (!amount || amount < 1) {
      toast.error('Please enter a donation of at least $1')
      return
    }
    if (turnstileEnabled && !turnstileToken) {
      toast.error('Please complete the human check above the button.')
      return
    }
    setSubmitting(true)
    try {
      const response = await api.post('/form-submissions/donate', {
        ...form,
        donationAmount: amount,
        [HONEYPOT_FIELD]: honeypot,
        turnstileToken
      })
      // Off to Stripe's secure payment page; it sends the donor back to /donate/thank-you
      window.location.href = response.data.url
    } catch (err: any) {
      // Each human-check token works once; get a fresh one for the next try
      setTurnstileReset((n) => n + 1)
      toast.error(err.response?.data?.message || 'Failed to submit donation')
      setSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen bg-white flex flex-col">
      <Navbar />
      <main className="flex-1 max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-12 w-full">
        <Card className="border-gray-200">
          <CardHeader>
            <div className="flex items-center gap-3">
              <Heart className="h-8 w-8 text-red-600" />
              <div>
                <CardTitle className="text-2xl text-gray-900">Donate</CardTitle>
                <CardDescription className="text-gray-600">
                  Support our mission with a one-time or monthly donation.
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <MonthlyDonations className="mb-6" />
            {settingsLoading ? (
              <div className="h-64 rounded-lg bg-gray-100 animate-pulse" />
            ) : donationsOff ? (
              <div className="text-center py-8">
                <h2 className="text-xl font-semibold text-gray-900 mb-2">
                  Online donations aren&apos;t available right now
                </h2>
                <p className="text-gray-600">
                  Please check back soon.
                  {settings?.contactEmail && (
                    <>
                      {' '}Questions? Email{' '}
                      <a href={`mailto:${settings.contactEmail}`} className="text-red-600 underline">
                        {settings.contactEmail}
                      </a>
                      .
                    </>
                  )}
                </p>
              </div>
            ) : (
              <form onSubmit={onSubmit} className="space-y-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-900 mb-2">First name *</label>
                    <Input
                      required
                      value={form.firstName}
                      onChange={(e) => handleChange('firstName', e.target.value)}
                      className="bg-white border-gray-300"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-900 mb-2">Last name *</label>
                    <Input
                      required
                      value={form.lastName}
                      onChange={(e) => handleChange('lastName', e.target.value)}
                      className="bg-white border-gray-300"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-900 mb-2">Phone number</label>
                  <Input
                    type="tel"
                    value={form.phone}
                    onChange={(e) => handleChange('phone', e.target.value)}
                    className="bg-white border-gray-300"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-900 mb-2">Email *</label>
                  <Input
                    type="email"
                    required
                    value={form.email}
                    onChange={(e) => handleChange('email', e.target.value)}
                    className="bg-white border-gray-300"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-900 mb-3">Donation frequency *</label>
                  <div className="space-y-2">
                    <label className="flex items-center gap-2 text-gray-900 cursor-pointer">
                      <input
                        type="radio"
                        name="frequency"
                        value="one-time"
                        checked={form.donationFrequency === 'one-time'}
                        onChange={(e) => handleChange('donationFrequency', e.target.value)}
                        className="text-red-600"
                      />
                      This is a ONE time donation
                    </label>
                    <label className="flex items-center gap-2 text-gray-900 cursor-pointer">
                      <input
                        type="radio"
                        name="frequency"
                        value="monthly"
                        checked={form.donationFrequency === 'monthly'}
                        onChange={(e) => handleChange('donationFrequency', e.target.value)}
                        className="text-red-600"
                      />
                      This is a MONTHLY donation
                    </label>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-900 mb-3">Donation amount *</label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-3">
                    {PRESET_AMOUNTS.map((amount) => (
                      <button
                        key={amount}
                        type="button"
                        onClick={() => setSelectedAmount(amount)}
                        className={`px-4 py-3 rounded-lg border text-center font-medium transition-colors ${
                          selectedAmount === amount
                            ? 'border-red-600 bg-red-50 text-red-700'
                            : 'border-gray-300 bg-white text-gray-900 hover:border-gray-400'
                        }`}
                      >
                        ${amount}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => setSelectedAmount('other')}
                      className={`px-4 py-3 rounded-lg border text-center font-medium transition-colors ${
                        selectedAmount === 'other'
                          ? 'border-red-600 bg-red-50 text-red-700'
                          : 'border-gray-300 bg-white text-gray-900 hover:border-gray-400'
                      }`}
                    >
                      Other
                    </button>
                  </div>
                  {selectedAmount === 'other' && (
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500">$</span>
                      <Input
                        type="number"
                        min="1"
                        step="0.01"
                        required
                        value={customAmount}
                        onChange={(e) => setCustomAmount(e.target.value)}
                        placeholder="Enter amount"
                        className="bg-white border-gray-300 pl-7"
                      />
                    </div>
                  )}
                </div>

                {needsLogin ? (
                  <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 space-y-3">
                    <p className="text-sm text-amber-900">
                      Monthly donations need an account, so you can change or cancel yours anytime. One-time
                      donations don&apos;t need an account.
                    </p>
                    <div className="flex flex-col gap-2 sm:flex-row">
                      <Button asChild className="flex-1 bg-red-600 hover:bg-red-700 text-white">
                        <Link href={`/login?next=${returnTo()}`}>
                          <LogIn className="h-4 w-4 mr-2" />
                          Log in to give monthly
                        </Link>
                      </Button>
                      <Button asChild variant="outline" className="flex-1">
                        <Link href={`/register?next=${returnTo()}`}>
                          <UserPlus className="h-4 w-4 mr-2" />
                          Create an account
                        </Link>
                      </Button>
                    </div>
                  </div>
                ) : (
                  <>
                    <HoneypotField value={honeypot} onChange={setHoneypot} />
                    <TurnstileWidget onToken={setTurnstileToken} resetKey={turnstileReset} />
                    <Button type="submit" disabled={submitting} className="w-full bg-red-600 hover:bg-red-700 text-white">
                      {submitting ? (
                        <>
                          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                          Opening secure payment…
                        </>
                      ) : (
                        'Continue to payment'
                      )}
                    </Button>
                    <p className="text-xs text-gray-500 text-center">
                      Card payments are handled securely by Stripe.
                      {form.donationFrequency === 'monthly' &&
                        ' Monthly donations are charged automatically each month. Manage or cancel yours from this page or your profile.'}
                    </p>
                  </>
                )}
              </form>
            )}
          </CardContent>
        </Card>
      </main>
      <Footer />
    </div>
  )
}
