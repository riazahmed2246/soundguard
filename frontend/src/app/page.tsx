import Link from 'next/link'
import {
  Mic2, ShieldCheck, Waves, Sparkles, Upload,
  ArrowRight, Play, ChevronRight, Zap, Lock, BarChart2
} from 'lucide-react'
import Navbar from '@/components/landing/Navbar'
import HeroUpload from '@/components/landing/HeroUpload'
import FeatureCard from '@/components/landing/FeatureCard'
import HowItWorks from '@/components/landing/HowItWorks'
import Footer from '@/components/landing/Footer'

export default function HomePage() {
  return (
    <main className="min-h-screen overflow-x-hidden">
      <Navbar />

      {/* ── Hero ─────────────────────────────────────────────────── */}
      <section className="relative pt-32 pb-24 px-4">
        {/* Radial background glow */}
        <div
          className="absolute top-0 left-1/2 -translate-x-1/2 w-[900px] h-[600px] rounded-full pointer-events-none"
          style={{
            background:
              'radial-gradient(ellipse at center, rgba(20,184,166,0.08) 0%, transparent 70%)',
          }}
        />
        {/* Grid pattern */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            backgroundImage:
              'linear-gradient(var(--border) 1px, transparent 1px), linear-gradient(90deg, var(--border) 1px, transparent 1px)',
            backgroundSize: '48px 48px',
            maskImage: 'radial-gradient(ellipse 80% 60% at 50% 0%, black 0%, transparent 100%)',
            opacity: 0.5,
          }}
        />

        <div className="relative max-w-5xl mx-auto text-center">
          {/* Pill badge */}
          <div className="inline-flex items-center gap-2 mb-8 animate-on-load">
            <span
              className="sg-badge"
              style={{
                background: 'rgba(20,184,166,0.08)',
                border: '1.5px solid rgba(20,184,166,0.25)',
                color: 'var(--teal-600)',
              }}
            >
              <span className="w-1.5 h-1.5 rounded-full bg-teal-500 animate-pulse-slow" />
              AI-Powered Audio Intelligence
            </span>
          </div>

          {/* Headline */}
          <h1
            className="animate-on-load stagger-1 mb-6 leading-[1.08]"
            style={{
              fontFamily: 'var(--font-clash)',
              fontSize: 'clamp(2.6rem, 6vw, 5rem)',
              color: 'var(--ink-900)',
              letterSpacing: '-0.02em',
            }}
          >
            Hear everything.
            <br />
            <span style={{ color: 'var(--teal-500)' }}>Miss nothing.</span>
          </h1>

          {/* Sub */}
          <p
            className="animate-on-load stagger-2 max-w-2xl mx-auto mb-12 text-lg leading-relaxed"
            style={{ color: 'var(--ink-500)', fontFamily: 'var(--font-cabinet)' }}
          >
            SoundGuard combines professional audio editing with AI-driven forensic
            analysis and neural enhancement — all in one seamless platform.
          </p>

          {/* CTA row */}
          <div className="animate-on-load stagger-3 flex items-center justify-center gap-4 flex-wrap mb-20">
            <Link
              href="/editor"
              className="flex items-center gap-2 px-7 py-3.5 rounded-xl font-semibold text-white transition-all duration-200 hover:scale-[1.02] active:scale-[0.98]"
              style={{
                background: 'linear-gradient(135deg, var(--teal-500) 0%, var(--teal-700) 100%)',
                boxShadow: 'var(--shadow-teal)',
                fontFamily: 'var(--font-cabinet)',
              }}
            >
              Start Editing Free
              <ArrowRight size={16} />
            </Link>
            <a
              href="#how-it-works"
              className="flex items-center gap-2 px-7 py-3.5 rounded-xl font-medium transition-all duration-200 hover:scale-[1.02]"
              style={{
                border: '1.5px solid var(--border-strong)',
                color: 'var(--ink-700)',
                background: 'white',
                fontFamily: 'var(--font-cabinet)',
              }}
            >
              <Play size={14} />
              See how it works
            </a>
          </div>

          {/* Animated waveform display */}
          <div className="animate-on-load stagger-4">
            <WaveformHero />
          </div>
        </div>
      </section>

      {/* ── Upload CTA strip ─────────────────────────────────────── */}
      <section className="py-16 px-4" style={{ background: 'var(--bg-secondary)' }}>
        <div className="max-w-3xl mx-auto">
          <HeroUpload />
        </div>
      </section>

      {/* ── Features ─────────────────────────────────────────────── */}
      <section id="features" className="py-24 px-4">
        <div className="max-w-6xl mx-auto">
          {/* Section header */}
          <div className="text-center mb-16">
            <p
              className="sg-badge mb-4 mx-auto"
              style={{
                background: 'rgba(245,158,11,0.08)',
                border: '1.5px solid rgba(245,158,11,0.25)',
                color: '#B45309',
              }}
            >
              Four Powerful Modules
            </p>
            <h2
              className="mb-4"
              style={{
                fontFamily: 'var(--font-clash)',
                fontSize: 'clamp(2rem, 4vw, 3rem)',
                color: 'var(--ink-900)',
                letterSpacing: '-0.02em',
              }}
            >
              Everything audio, unified
            </h2>
            <p style={{ color: 'var(--ink-500)', maxWidth: '480px', margin: '0 auto' }}>
              From creative editing to deep forensic inspection — handle every audio
              challenge without switching tools.
            </p>
          </div>

          {/* Feature cards grid */}
          <div className="grid md:grid-cols-2 gap-6">
            <FeatureCard
              icon={<Mic2 size={22} />}
              tag="Module 01"
              title="Audio Editing Studio"
              description="Cut, trim, split, and arrange audio with precision. Full undo/redo history, dual waveform comparison, and a non-destructive workflow keep your originals safe."
              highlights={['Cut / Trim / Split', 'Copy & Paste', 'Undo / Redo history', 'Dual waveform view']}
              color="teal"
              href="/editor"
              available
            />
            <FeatureCard
              icon={<ShieldCheck size={22} />}
              tag="Module 02"
              title="Tamper Detection"
              description="RawNet3-powered forensic analysis detects splicing, insertion, and deletion attacks. Get a confidence score and visual timeline of suspicious regions."
              highlights={['RawNet3 model', 'Splice detection', 'Confidence scoring', 'Visual heatmap']}
              color="rose"
              href="/tamper-detection"
              available
            />
            <FeatureCard
              icon={<Waves size={22} />}
              tag="Module 03"
              title="Noise Detection & Removal"
              description="Identify ambient noise profiles and eliminate them using DeepFilterNet. Preserve speech clarity while suppressing background interference."
              highlights={['Noise profiling', 'DeepFilterNet model', 'Real-time preview', 'SNR metrics']}
              color="amber"
              href="/noise-removal"
              available={false}
            />
            <FeatureCard
              icon={<Sparkles size={22} />}
              tag="Module 04"
              title="Quality Enhancement"
              description="Upscale low-quality recordings, restore dynamics, and apply AI-driven equalization to produce broadcast-ready audio output."
              highlights={['Super-resolution', 'Dynamic restoration', 'AI EQ', 'Broadcast-ready export']}
              color="purple"
              href="/quality-enhancement"
              available={false}
            />
          </div>
        </div>
      </section>

      {/* ── Stats strip ──────────────────────────────────────────── */}
      <section style={{ background: 'var(--ink-900)' }} className="py-16 px-4">
        <div className="max-w-4xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
          {[
            { value: '4', label: 'AI Models', icon: <Zap size={16} /> },
            { value: '99%', label: 'Tamper Accuracy', icon: <ShieldCheck size={16} /> },
            { value: '< 3s', label: 'Analysis Time', icon: <BarChart2 size={16} /> },
            { value: 'Local', label: 'Data Privacy', icon: <Lock size={16} /> },
          ].map((s) => (
            <div key={s.label} className="flex flex-col items-center gap-2">
              <div
                className="flex items-center gap-1 mb-1"
                style={{ color: 'var(--teal-400)' }}
              >
                {s.icon}
              </div>
              <div
                style={{
                  fontFamily: 'var(--font-clash)',
                  fontSize: '2.2rem',
                  color: 'white',
                  letterSpacing: '-0.03em',
                }}
              >
                {s.value}
              </div>
              <div style={{ color: 'rgba(255,255,255,0.45)', fontSize: '0.85rem' }}>
                {s.label}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ── How it works ─────────────────────────────────────────── */}
      <HowItWorks />

      {/* ── Final CTA ────────────────────────────────────────────── */}
      <section className="py-28 px-4 text-center" style={{ background: 'var(--bg-secondary)' }}>
        <div className="max-w-2xl mx-auto">
          <div className="mb-6">
            <WaveformMini />
          </div>
          <h2
            className="mb-5"
            style={{
              fontFamily: 'var(--font-clash)',
              fontSize: 'clamp(1.8rem, 3.5vw, 2.6rem)',
              color: 'var(--ink-900)',
              letterSpacing: '-0.02em',
            }}
          >
            Ready to transform your audio?
          </h2>
          <p className="mb-8" style={{ color: 'var(--ink-500)' }}>
            Upload your first file — no account required. Start editing in seconds.
          </p>
          <Link
            href="/editor"
            className="inline-flex items-center gap-2 px-8 py-4 rounded-xl font-semibold text-white transition-all duration-200 hover:scale-[1.03]"
            style={{
              background: 'linear-gradient(135deg, var(--teal-500) 0%, var(--teal-700) 100%)',
              boxShadow: 'var(--shadow-teal)',
              fontFamily: 'var(--font-cabinet)',
              fontSize: '1rem',
            }}
          >
            Open Audio Editor
            <ChevronRight size={18} />
          </Link>
        </div>
      </section>

      <Footer />
    </main>
  )
}

/* ── Decorative waveform (hero) ─────────────────────────────── */
function WaveformHero() {
  const bars = [18, 32, 55, 70, 90, 65, 45, 80, 60, 40, 75, 50, 35, 85, 55, 38, 72, 60, 42, 88, 65, 48, 78, 52]
  return (
    <div
      className="relative mx-auto rounded-2xl overflow-hidden"
      style={{
        maxWidth: 720,
        height: 140,
        background: 'white',
        border: '1.5px solid var(--border)',
        boxShadow: 'var(--shadow-lg)',
        padding: '20px 24px',
      }}
    >
      {/* Scan line */}
      <div
        className="absolute top-0 bottom-0 w-0.5 animate-scan"
        style={{ background: 'rgba(20,184,166,0.6)', left: 0 }}
      />
      <div className="flex items-center justify-center h-full gap-1">
        {bars.map((h, i) => (
          <div
            key={i}
            className="wave-bar rounded-full flex-shrink-0"
            style={{
              width: 4,
              height: `${h}%`,
              background: `linear-gradient(to top, var(--teal-500), var(--teal-400))`,
              animationDelay: `${(i * 0.07) % 0.8}s`,
              opacity: 0.75 + (i % 3) * 0.08,
            }}
          />
        ))}
      </div>
      {/* Overlay label */}
      <div
        className="absolute bottom-3 right-4 text-xs font-mono"
        style={{ color: 'var(--ink-300)', fontFamily: 'var(--font-mono)' }}
      >
        sample.wav · 44.1kHz · Stereo
      </div>
    </div>
  )
}

/* ── Decorative waveform (mini) ─────────────────────────────── */
function WaveformMini() {
  const bars = [30, 55, 80, 60, 45, 75, 50, 90, 65, 40, 70, 55, 35]
  return (
    <div className="flex items-center justify-center gap-1 h-12">
      {bars.map((h, i) => (
        <div
          key={i}
          className="wave-bar rounded-full"
          style={{
            width: 5,
            height: `${h}%`,
            background: 'var(--teal-500)',
            animationDelay: `${(i * 0.08) % 0.7}s`,
            opacity: 0.65,
          }}
        />
      ))}
    </div>
  )
}
