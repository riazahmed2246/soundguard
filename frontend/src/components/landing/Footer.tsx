import Link from 'next/link'
import { Waves } from 'lucide-react'

export default function Footer() {
  return (
    <footer
      className="py-12 px-6"
      style={{ borderTop: '1px solid var(--border)', background: 'var(--bg-primary)' }}
    >
      <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
        {/* Logo */}
        <div className="flex items-center gap-2.5">
          <div
            className="w-7 h-7 rounded-lg flex items-center justify-center"
            style={{ background: 'linear-gradient(135deg, var(--teal-500), var(--teal-700))' }}
          >
            <Waves size={14} color="white" strokeWidth={2.5} />
          </div>
          <span
            style={{
              fontFamily: 'var(--font-clash)',
              fontSize: '1rem',
              color: 'var(--ink-700)',
            }}
          >
            SoundGuard
          </span>
        </div>

        <p className="text-sm" style={{ color: 'var(--ink-300)', fontFamily: 'var(--font-cabinet)' }}>
          Intelligent Audio Editing · Forensic Analysis · AI Enhancement
        </p>

        <nav className="flex gap-5">
          {[
            { href: '/#features', label: 'Features' },
            { href: '/editor', label: 'Editor' },
          ].map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className="text-sm transition-colors hover:underline"
              style={{ color: 'var(--ink-300)', fontFamily: 'var(--font-cabinet)' }}
            >
              {l.label}
            </Link>
          ))}
        </nav>
      </div>
    </footer>
  )
}
