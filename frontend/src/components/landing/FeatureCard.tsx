import Link from 'next/link'
import { ArrowRight, Lock } from 'lucide-react'

type Color = 'teal' | 'rose' | 'amber' | 'purple'

interface Props {
  icon: React.ReactNode
  tag: string
  title: string
  description: string
  highlights: string[]
  color: Color
  href: string
  available: boolean
}

const palette: Record<Color, { bg: string; icon: string; badge: string; badgeBg: string; dot: string }> = {
  teal: {
    bg: 'rgba(20,184,166,0.06)',
    icon: 'var(--teal-500)',
    badge: 'var(--teal-700)',
    badgeBg: 'rgba(20,184,166,0.1)',
    dot: 'var(--teal-400)',
  },
  rose: {
    bg: 'rgba(244,63,94,0.05)',
    icon: 'var(--rose-500)',
    badge: '#BE123C',
    badgeBg: 'rgba(244,63,94,0.08)',
    dot: 'var(--rose-400)',
  },
  amber: {
    bg: 'rgba(245,158,11,0.06)',
    icon: 'var(--amber-500)',
    badge: '#B45309',
    badgeBg: 'rgba(245,158,11,0.1)',
    dot: 'var(--amber-400)',
  },
  purple: {
    bg: 'rgba(139,92,246,0.06)',
    icon: '#7C3AED',
    badge: '#6D28D9',
    badgeBg: 'rgba(139,92,246,0.08)',
    dot: '#A78BFA',
  },
}

export default function FeatureCard({
  icon, tag, title, description, highlights, color, href, available
}: Props) {
  const p = palette[color]
  const Wrapper = available ? Link : 'div'
  const wrapperProps = available ? { href } : {}

  return (
    <Wrapper
      {...(wrapperProps as any)}
      className="sg-card p-7 flex flex-col gap-5 group transition-all duration-200 hover:shadow-md hover:-translate-y-0.5"
      style={{
        cursor: available ? 'pointer' : 'default',
        opacity: available ? 1 : 0.85,
      }}
    >
      {/* Header row */}
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-3">
          {/* Icon */}
          <div
            className="w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0"
            style={{ background: p.bg, color: p.icon, border: `1.5px solid ${p.bg}` }}
          >
            {icon}
          </div>
          {/* Tags */}
          <div className="flex flex-col gap-1">
            <span
              className="text-xs font-mono"
              style={{ color: 'var(--ink-300)', fontFamily: 'var(--font-mono)' }}
            >
              {tag}
            </span>
            <h3
              className="font-semibold leading-tight"
              style={{
                fontFamily: 'var(--font-cabinet)',
                fontSize: '1.05rem',
                color: 'var(--ink-900)',
              }}
            >
              {title}
            </h3>
          </div>
        </div>
        {/* Status badge */}
        {available ? (
          <span
            className="sg-badge text-xs flex-shrink-0"
            style={{ background: p.badgeBg, color: p.badge, border: `1px solid ${p.badgeBg}` }}
          >
            <span className="w-1.5 h-1.5 rounded-full animate-pulse" style={{ background: p.dot }} />
            Available
          </span>
        ) : (
          <span
            className="sg-badge text-xs flex-shrink-0"
            style={{
              background: 'rgba(152,152,170,0.1)',
              color: 'var(--ink-300)',
              border: '1px solid var(--border)',
            }}
          >
            <Lock size={10} />
            Coming Soon
          </span>
        )}
      </div>

      {/* Description */}
      <p
        className="text-sm leading-relaxed"
        style={{ color: 'var(--ink-500)', fontFamily: 'var(--font-cabinet)' }}
      >
        {description}
      </p>

      {/* Highlights */}
      <div className="flex flex-wrap gap-2">
        {highlights.map((h) => (
          <span
            key={h}
            className="text-xs px-2.5 py-1 rounded-md font-medium"
            style={{
              background: 'var(--bg-secondary)',
              color: 'var(--ink-500)',
              border: '1px solid var(--border)',
              fontFamily: 'var(--font-cabinet)',
            }}
          >
            {h}
          </span>
        ))}
      </div>

      {/* Footer */}
      {available && (
        <div
          className="flex items-center gap-1.5 text-sm font-semibold mt-auto transition-all group-hover:gap-2.5"
          style={{ color: p.icon }}
        >
          Open Studio
          <ArrowRight size={14} />
        </div>
      )}
    </Wrapper>
  )
}
