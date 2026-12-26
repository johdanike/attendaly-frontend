import type { Metadata, Viewport } from 'next'
import type { ReactNode } from 'react'
import { Providers } from '@/components/providers'
import './globals.css'

export const metadata: Metadata = {
  title: { default: 'Attendaly', template: '%s · Attendaly' },
  description: 'Attendance, queues and events, with proof that people were there.',
  appleWebApp: { capable: true, title: 'Attendaly', statusBarStyle: 'default' },
  icons: { apple: '/icons/icon-192.png' },
  // Translating replaces text the app still has to change: buttons then break the page, and codes stop updating
  other: { google: 'notranslate' },
}
export const viewport: Viewport = { themeColor: '#0f5660', viewportFit: 'cover' }

/** Runs before the first paint, so a dark page never flashes white. */
const theme = `try{const t=localStorage.getItem('attendaly.theme');if(t?t==='dark':matchMedia('(prefers-color-scheme: dark)').matches)document.documentElement.classList.add('dark')}catch{}`

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" translate="no" suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: theme }} /></head>
      <body><Providers>{children}</Providers></body>
    </html>
  )
}
