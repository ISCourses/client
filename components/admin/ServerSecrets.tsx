'use client'

import { useState } from 'react'
import { CheckCircle2, AlertTriangle, XCircle, Loader2, Send, Trash2 } from 'lucide-react'
import toast from 'react-hot-toast'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import api from '@/lib/api'

export type SecretSource = 'server' | 'database' | 'missing'

export type SecretStatus = {
  email: SecretSource
  stripe: SecretSource
  stripeWebhook?: SecretSource
  paypal: SecretSource
  turnstile: SecretSource
}

// Shows where a password or key comes from. Secrets are set in DigitalOcean, never in this panel.
export function SecretStatusRow({
  label,
  status,
  envNames,
}: {
  label: string
  status: SecretSource | undefined
  envNames: string[]
}) {
  const names = envNames.map((n, i) => (
    <span key={n}>
      {i > 0 && ', '}
      <code className="rounded bg-gray-100 px-1 py-0.5 text-xs text-gray-800">{n}</code>
    </span>
  ))

  return (
    <div className="flex items-start gap-3 rounded-lg border border-gray-200 bg-gray-50 p-3">
      {status === 'server' ? (
        <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-green-600" />
      ) : status === 'database' ? (
        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-500" />
      ) : (
        <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-gray-400" />
      )}
      <div className="text-sm">
        <p className="font-medium text-gray-900">{label}</p>
        <p className="text-gray-600">
          {status === 'server' && <>Set securely in server settings ✓</>}
          {status === 'database' && (
            <>Still using an old copy saved in the database. Add {names} in DigitalOcean, then erase the old copy below.</>
          )}
          {(status === 'missing' || !status) && <>Not set. Add {names} in DigitalOcean.</>}
        </p>
      </div>
    </div>
  )
}

// Explains where secrets live now
export function SecretsHelp() {
  return (
    <p className="text-sm text-gray-600">
      Passwords and API keys are stored in DigitalOcean, not here: <strong>Apps → your app → Settings → Environment
      Variables</strong>, with <strong>Encrypt</strong> ticked. Saving there restarts the server with the new values.
    </p>
  )
}

export function TestEmailForm({ defaultTo }: { defaultTo?: string }) {
  const [to, setTo] = useState(defaultTo || '')
  const [sending, setSending] = useState(false)

  const send = async () => {
    setSending(true)
    try {
      const response = await api.post('/settings/admin/test-email', { to })
      toast.success(response.data?.message || 'Test email sent')
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Test email failed', { duration: 8000 })
    } finally {
      setSending(false)
    }
  }

  return (
    <div>
      <label className="block text-sm font-medium text-gray-900 mb-2">Send a test email</label>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Input
          type="email"
          value={to}
          onChange={(e) => setTo(e.target.value)}
          placeholder="you@example.com"
          className="bg-white border-gray-300 text-gray-900"
        />
        <Button type="button" onClick={send} disabled={sending || !to} className="bg-red-600 text-white hover:bg-red-700">
          {sending ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Send className="h-4 w-4 mr-2" />}
          Send test
        </Button>
      </div>
      <p className="mt-1 text-xs text-gray-500">
        Check this works before relying on email verification (Features tab). Save any changes above first.
      </p>
    </div>
  )
}

// Erases old copies of secrets from the database once DigitalOcean provides them
export function ClearStoredSecretsButton({
  status,
  onDone,
}: {
  status: SecretStatus | null
  onDone: (status: SecretStatus) => void
}) {
  const [clearing, setClearing] = useState(false)
  const hasStoredCopies = !!status && (['email', 'stripe', 'paypal'] as const).some((k) => status[k] === 'database')
  if (!hasStoredCopies) return null

  const clear = async () => {
    if (!confirm('Erase the old copies of passwords and keys from the database? Only copies that DigitalOcean now provides are erased.')) {
      return
    }
    setClearing(true)
    try {
      const response = await api.post('/settings/admin/clear-stored-secrets')
      const { cleared, kept, settings } = response.data
      onDone(settings.secretStatus)
      if (cleared.length) toast.success(`Erased old copies: ${cleared.join(', ')}`)
      if (kept.length) {
        toast(`Kept ${kept.join(', ')}: add those to DigitalOcean first, then erase again.`, { duration: 8000 })
      }
      if (!cleared.length && !kept.length) toast('Nothing to erase')
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Could not erase stored secrets')
    } finally {
      setClearing(false)
    }
  }

  return (
    <div className="rounded-lg border border-amber-200 bg-amber-50 p-4">
      <p className="text-sm text-amber-900 mb-3">
        Some passwords or keys are still saved in the database from before. Once each one is added in DigitalOcean (its
        row shows a green check), erase the old copies.
      </p>
      <Button type="button" variant="outline" onClick={clear} disabled={clearing} className="bg-white border-amber-300 text-amber-900 hover:bg-amber-100">
        {clearing ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Trash2 className="h-4 w-4 mr-2" />}
        Erase old copies from the database
      </Button>
    </div>
  )
}
