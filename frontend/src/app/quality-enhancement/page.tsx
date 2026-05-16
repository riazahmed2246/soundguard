import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowLeft, Sparkles } from 'lucide-react'
import Navbar from '@/components/landing/Navbar'

export const metadata: Metadata = { title: 'Quality Enhancement — Coming Soon' }

export default function Page() {
  return (
    <>
      <Navbar />
      <div className="pt-32 min-h-screen flex items-center justify-center px-4" style={{ background: 'var(--bg-secondary)' }}>
        <div className="text-center">
          <div
            className="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-6"
            style={{ background: 'rgba(139,92,246,0.08)', color: '#7C3AED' }}
          >
            <Sparkles size={28} />
          </div>
          <h1 style={{ fontFamily: 'var(--font-clash)', fontSize: '2rem', color: 'var(--ink-900)', marginBottom: 12 }}>
            Quality Enhancement
          </h1>
          <p style={{ color: 'var(--ink-500)', marginBottom: 24, maxWidth: 380, margin: '0 auto 24px' }}>
            AI-powered audio upscaling, dynamic restoration, and intelligent equalization — coming soon.
          </p>
          <Link
            href="/editor"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold"
            style={{ background: 'var(--teal-500)', color: 'white', fontFamily: 'var(--font-cabinet)' }}
          >
            <ArrowLeft size={14} />
            Back to Editor
          </Link>
        </div>
      </div>
    </>
  )
}
