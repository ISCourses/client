'use client'

import { useEffect, useRef } from 'react'
import { usePublicSettings } from '@/contexts/PublicSettingsContext'

// Must match HONEYPOT_FIELD on the server
export const HONEYPOT_FIELD = 'contact_website_url'

// A field real visitors never see. Bots that fill in every field get rejected by the server.
export function HoneypotField({
  value,
  onChange,
}: {
  value: string
  onChange: (value: string) => void
}) {
  return (
    <div aria-hidden="true" style={{ position: 'absolute', left: '-10000px', width: 1, height: 1, overflow: 'hidden' }}>
      <label htmlFor={HONEYPOT_FIELD}>Leave this field empty</label>
      <input
        id={HONEYPOT_FIELD}
        name={HONEYPOT_FIELD}
        type="text"
        tabIndex={-1}
        autoComplete="off"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  )
}

type TurnstileApi = {
  render: (el: HTMLElement, options: Record<string, unknown>) => string
  reset: (id: string) => void
  remove: (id: string) => void
}

declare global {
  interface Window {
    turnstile?: TurnstileApi
  }
}

const SCRIPT_SRC = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
let scriptPromise: Promise<void> | null = null

function loadTurnstileScript() {
  if (window.turnstile) return Promise.resolve()
  if (!scriptPromise) {
    scriptPromise = new Promise((resolve, reject) => {
      const script = document.createElement('script')
      script.src = SCRIPT_SRC
      script.async = true
      script.onload = () => resolve()
      script.onerror = () => {
        scriptPromise = null
        reject(new Error('Could not load the human check'))
      }
      document.head.appendChild(script)
    })
  }
  return scriptPromise
}

// The site key from the server; empty when Turnstile is not configured
export function useTurnstileSiteKey() {
  const { settings } = usePublicSettings()
  return typeof settings?.turnstileSiteKey === 'string' ? settings.turnstileSiteKey : ''
}

// Cloudflare Turnstile human check. Renders nothing when Turnstile is not configured.
// Change `resetKey` to get a fresh check (e.g. after a failed submission; each token works once).
export function TurnstileWidget({
  onToken,
  resetKey = 0,
}: {
  onToken: (token: string) => void
  resetKey?: number
}) {
  const siteKey = useTurnstileSiteKey()
  const containerRef = useRef<HTMLDivElement>(null)
  const widgetIdRef = useRef<string | null>(null)
  const onTokenRef = useRef(onToken)
  onTokenRef.current = onToken

  useEffect(() => {
    if (!siteKey || !containerRef.current) return
    let cancelled = false

    loadTurnstileScript()
      .then(() => {
        if (cancelled || !containerRef.current || !window.turnstile) return
        widgetIdRef.current = window.turnstile.render(containerRef.current, {
          sitekey: siteKey,
          callback: (token: string) => onTokenRef.current(token),
          'expired-callback': () => onTokenRef.current(''),
          'error-callback': () => onTokenRef.current(''),
        })
      })
      .catch((error) => console.error(error))

    return () => {
      cancelled = true
      if (widgetIdRef.current && window.turnstile) {
        window.turnstile.remove(widgetIdRef.current)
        widgetIdRef.current = null
      }
    }
  }, [siteKey])

  useEffect(() => {
    if (resetKey && widgetIdRef.current && window.turnstile) {
      window.turnstile.reset(widgetIdRef.current)
      onTokenRef.current('')
    }
  }, [resetKey])

  if (!siteKey) return null
  return <div ref={containerRef} className="min-h-[65px]" />
}
