'use client'

import Link from 'next/link'
import { BookOpen, Mail, Phone, MapPin, Facebook, Instagram, Linkedin, Youtube } from 'lucide-react'

// The X (formerly Twitter) logo; the icon library only has the old bird
function XLogo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  )
}
import { usePublicSettings } from '@/contexts/PublicSettingsContext'
import { getSiteName, getVisibleSiteName } from '@/lib/site'
import {
  DEFAULT_FOOTER_QUICK,
  DEFAULT_FOOTER_SUPPORT,
  FooterLink,
  normalizeFooterLinks
} from '@/lib/site-nav'

function FooterSkeleton() {
  return (
    <footer className="bg-gray-900 text-white" aria-busy="true" aria-label="Loading footer">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="col-span-1 md:col-span-2 space-y-4">
            <div className="flex items-center space-x-2">
              <div className="h-8 w-8 rounded bg-gray-700 animate-pulse" />
              <div className="h-6 w-40 rounded bg-gray-700 animate-pulse" />
            </div>
            <div className="space-y-2 max-w-md">
              <div className="h-3 w-full rounded bg-gray-700 animate-pulse" />
              <div className="h-3 w-full rounded bg-gray-700 animate-pulse" />
              <div className="h-3 w-2/3 rounded bg-gray-700 animate-pulse" />
            </div>
          </div>
          <div className="space-y-3">
            <div className="h-5 w-28 rounded bg-gray-700 animate-pulse" />
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-4 w-24 rounded bg-gray-700 animate-pulse" />
            ))}
          </div>
          <div className="space-y-3">
            <div className="h-5 w-24 rounded bg-gray-700 animate-pulse" />
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-4 w-28 rounded bg-gray-700 animate-pulse" />
            ))}
          </div>
        </div>
        <div className="border-t border-gray-800 mt-8 pt-8 flex justify-center">
          <div className="h-4 w-64 rounded bg-gray-700 animate-pulse" />
        </div>
      </div>
    </footer>
  )
}

const emptySocial = {
  facebook: '',
  twitter: '',
  instagram: '',
  linkedin: '',
  youtube: ''
}

export default function Footer() {
  const { loading, settings } = usePublicSettings()

  if (loading) {
    return <FooterSkeleton />
  }

  const data = settings || {
    siteDescription:
      'Empowering learners worldwide with authentic Islamic knowledge, comprehensive courses, and spiritual growth.',
    siteLogo: '',
    siteFooterLogo: '',
    contactEmail: '',
    contactPhone: '',
    contactAddress: '',
    socialMedia: { ...emptySocial }
  }

  const siteName = getSiteName(data)
  const visibleName = getVisibleSiteName(data)
  // Falls back to the header logo when no separate footer logo is uploaded
  const footerLogo = ((data.siteFooterLogo || data.siteLogo) as string) || ''
  const siteDescription =
    (data.siteDescription as string) ||
    'Empowering learners worldwide with authentic Islamic knowledge, comprehensive courses, and spiritual growth.'
  const contactEmail = (data.contactEmail as string) || ''
  const contactPhone = (data.contactPhone as string) || ''
  const contactAddress = (data.contactAddress as string) || ''
  const socialMedia = { ...emptySocial, ...(data.socialMedia || {}) }

  const fs = data.footerSettings as
    | {
        quickLinksTitle?: string
        supportTitle?: string
        quickLinks?: FooterLink[]
        supportLinks?: FooterLink[]
        copyrightLine?: string
      }
    | undefined

  const quickTitle = fs?.quickLinksTitle?.trim() || 'Quick Links'
  const supportTitle = fs?.supportTitle?.trim() || 'Support'
  const quickLinks = normalizeFooterLinks(fs?.quickLinks, DEFAULT_FOOTER_QUICK)
  const supportLinks = normalizeFooterLinks(fs?.supportLinks, DEFAULT_FOOTER_SUPPORT)
  const copyrightLine =
    fs?.copyrightLine?.trim() ||
    `© ${new Date().getFullYear()} ${siteName}. All rights reserved. Made with love by NOI`

  return (
    <footer className="bg-gray-900 text-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="col-span-1 md:col-span-2">
            <div className="flex items-center space-x-2 mb-4">
              {footerLogo ? (
                <img src={footerLogo} alt={visibleName ? '' : siteName} className="h-8 w-auto max-w-[12rem] shrink-0 object-contain" />
              ) : (
                <BookOpen className="h-8 w-8 shrink-0 text-red-600" />
              )}
              {visibleName && <span className="text-xl font-bold">{visibleName}</span>}
            </div>
            <p className="text-gray-300 mb-4 max-w-md">{siteDescription}</p>
            <div className="space-y-2">
              {contactEmail && (
                <div className="flex items-center text-gray-300">
                  <Mail className="h-4 w-4 mr-2" />
                  <a href={`mailto:${contactEmail}`} className="hover:text-red-600 transition-colors">
                    {contactEmail}
                  </a>
                </div>
              )}
              {contactPhone && (
                <div className="flex items-center text-gray-300">
                  <Phone className="h-4 w-4 mr-2" />
                  <a href={`tel:${contactPhone}`} className="hover:text-red-600 transition-colors">
                    {contactPhone}
                  </a>
                </div>
              )}
              {contactAddress && (
                <div className="flex items-center text-gray-300">
                  <MapPin className="h-4 w-4 mr-2" />
                  <span>{contactAddress}</span>
                </div>
              )}
            </div>
            {(socialMedia.facebook ||
              socialMedia.twitter ||
              socialMedia.instagram ||
              socialMedia.linkedin ||
              socialMedia.youtube) && (
              <div className="flex items-center space-x-4 mt-4">
                {socialMedia.facebook && (
                  <a
                    href={socialMedia.facebook}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-gray-300 hover:text-red-600 transition-colors"
                  >
                    <Facebook className="h-5 w-5" />
                  </a>
                )}
                {socialMedia.twitter && (
                  <a
                    href={socialMedia.twitter}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="X"
                    className="text-gray-300 hover:text-red-600 transition-colors"
                  >
                    {/* Slightly smaller so it looks the same size as the other icons */}
                    <XLogo className="h-[18px] w-[18px]" />
                  </a>
                )}
                {socialMedia.instagram && (
                  <a
                    href={socialMedia.instagram}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-gray-300 hover:text-red-600 transition-colors"
                  >
                    <Instagram className="h-5 w-5" />
                  </a>
                )}
                {socialMedia.linkedin && (
                  <a
                    href={socialMedia.linkedin}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-gray-300 hover:text-red-600 transition-colors"
                  >
                    <Linkedin className="h-5 w-5" />
                  </a>
                )}
                {socialMedia.youtube && (
                  <a
                    href={socialMedia.youtube}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-gray-300 hover:text-red-600 transition-colors"
                  >
                    <Youtube className="h-5 w-5" />
                  </a>
                )}
              </div>
            )}
          </div>

          <div>
            <h3 className="text-lg font-semibold mb-4">{quickTitle}</h3>
            <ul className="space-y-2">
              {quickLinks.map((item) => (
                <li key={`${item.href}-${item.label}`}>
                  <Link href={item.href} className="text-gray-300 hover:text-red-600 transition-colors">
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-lg font-semibold mb-4">{supportTitle}</h3>
            <ul className="space-y-2">
              {supportLinks.map((item) => (
                <li key={`${item.href}-${item.label}`}>
                  <Link href={item.href} className="text-gray-300 hover:text-red-600 transition-colors">
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="border-t border-gray-800 mt-8 pt-8 text-center">
          <p className="text-gray-300">{copyrightLine}</p>
        </div>
      </div>
    </footer>
  )
}
