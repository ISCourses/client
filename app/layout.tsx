import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'
import 'react-quill/dist/quill.snow.css'
import { AuthProvider } from '@/contexts/AuthContext'
import { PublicSettingsProvider } from '@/contexts/PublicSettingsContext'
import { Toaster } from 'react-hot-toast'
import { DEFAULT_SITE_NAME } from '@/lib/site'

const inter = Inter({ subsets: ['latin'] })

export const metadata: Metadata = {
  title: DEFAULT_SITE_NAME,
  description: 'Nation of Islam courses, books, and resources in Islamic sciences',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body className={inter.className}>
        <AuthProvider>
          <PublicSettingsProvider>
            {children}
            <Toaster position="top-right" />
          </PublicSettingsProvider>
        </AuthProvider>
      </body>
    </html>
  )
}
