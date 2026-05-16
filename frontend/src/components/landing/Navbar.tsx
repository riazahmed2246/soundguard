'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Waves } from 'lucide-react'

const navLinks = [
  { href: '/#features', label: 'Features' },
  { href: '/#how-it-works', label: 'How It Works' },
  { href: '/editor', label: 'Editor' },
]

export default function Navbar() {
  const pathname = usePathname()

  return (
    <nav
      className="fixed top-0 left-0 right-0 z-50"
      style={{
        background: 'rgba(253,252,248,0.85)',
        backdropFilter: 'blur(16px)',
        WebkitBackdropFilter: 'blur(16px)',
        borderBottom: '1px solid var(--border)',
      }}
    >
      <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
        {/* Logo */}
        <Link href="/" className="flex items-center gap-2.5 group">
          <div
            className="w-8 h-8 rounded-lg flex items-center justify-center transition-transform group-hover:scale-105"
            style={{
              background: 'linear-gradient(135deg, var(--teal-500), var(--teal-700))',
              boxShadow: '0 2px 8px rgba(20,184,166,0.35)',
            }}
          >
            <Waves size={16} color="white" strokeWidth={2.5} />
          </div>
          <span
            style={{
              fontFamily: 'var(--font-clash)',
              fontSize: '1.2rem',
              color: 'var(--ink-900)',
              letterSpacing: '-0.01em',
            }}
          >
            SoundGuard
          </span>
        </Link>

        {/* Links */}
        <div className="hidden md:flex items-center gap-1">
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="px-4 py-2 rounded-lg text-sm font-medium transition-all duration-150 hover:bg-teal-50"
              style={{
                color: pathname === link.href ? 'var(--teal-600)' : 'var(--ink-500)',
                fontFamily: 'var(--font-cabinet)',
              }}
            >
              {link.label}
            </Link>
          ))}
        </div>

        {/* CTA */}
        <Link
          href="/editor"
          className="px-4 py-2 rounded-lg text-sm font-semibold text-white transition-all hover:scale-[1.03]"
          style={{
            background: 'var(--teal-500)',
            fontFamily: 'var(--font-cabinet)',
            boxShadow: '0 2px 8px rgba(20,184,166,0.3)',
          }}
        >
          Open Editor
        </Link>
      </div>
    </nav>
  )
}
