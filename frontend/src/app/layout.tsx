import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: {
    default: 'SoundGuard — Intelligent Audio Platform',
    template: '%s | SoundGuard',
  },
  description:
    'AI-powered audio editing, forensic analysis, and quality enhancement in one unified platform.',
  keywords: ['audio editing', 'audio forensics', 'noise reduction', 'AI audio', 'tamper detection'],
  openGraph: {
    title: 'SoundGuard — Intelligent Audio Platform',
    description: 'AI-powered audio editing, forensic analysis, and quality enhancement.',
    type: 'website',
  },
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body className="grain">
        {children}
      </body>
    </html>
  )
}
