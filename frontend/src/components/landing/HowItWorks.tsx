import { Upload, LayoutDashboard, Sliders, Download } from 'lucide-react'

const steps = [
  {
    num: '01',
    icon: <Upload size={20} />,
    title: 'Upload Your Audio',
    body: 'Drag & drop or browse to upload any common audio format — MP3, WAV, AAC, FLAC, OGG. Up to 100 MB.',
  },
  {
    num: '02',
    icon: <LayoutDashboard size={20} />,
    title: 'Choose a Module',
    body: 'Select your workflow: edit, inspect for tampering, strip noise, or enhance quality.',
  },
  {
    num: '03',
    icon: <Sliders size={20} />,
    title: 'Process & Analyze',
    body: 'Make precise edits or run AI analysis. Monitor changes through a live dual-waveform view.',
  },
  {
    num: '04',
    icon: <Download size={20} />,
    title: 'Export & Share',
    body: 'Download your processed audio or forward it through the pipeline to another module.',
  },
]

export default function HowItWorks() {
  return (
    <section id="how-it-works" className="py-24 px-4">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="text-center mb-16">
          <p
            className="sg-badge mb-4 mx-auto"
            style={{
              background: 'rgba(20,184,166,0.08)',
              border: '1.5px solid rgba(20,184,166,0.2)',
              color: 'var(--teal-700)',
            }}
          >
            Simple Workflow
          </p>
          <h2
            className="mb-4"
            style={{
              fontFamily: 'var(--font-clash)',
              fontSize: 'clamp(2rem, 4vw, 2.8rem)',
              color: 'var(--ink-900)',
              letterSpacing: '-0.02em',
            }}
          >
            Four steps to perfect audio
          </h2>
          <p style={{ color: 'var(--ink-500)', maxWidth: '420px', margin: '0 auto' }}>
            Our pipeline is designed to be intuitive — no audio engineering experience required.
          </p>
        </div>

        {/* Steps */}
        <div className="relative">
          {/* Connector line (desktop) */}
          <div
            className="absolute top-10 left-[calc(12.5%+20px)] right-[calc(12.5%+20px)] h-px hidden lg:block"
            style={{
              background: 'linear-gradient(90deg, transparent, var(--teal-400), transparent)',
              opacity: 0.4,
            }}
          />

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-8">
            {steps.map((step, i) => (
              <div key={step.num} className="flex flex-col items-center text-center gap-4">
                {/* Circle */}
                <div className="relative">
                  <div
                    className="w-20 h-20 rounded-full flex items-center justify-center"
                    style={{
                      background: 'white',
                      border: '2px solid var(--teal-400)',
                      boxShadow: '0 0 0 6px rgba(20,184,166,0.08)',
                      color: 'var(--teal-500)',
                    }}
                  >
                    {step.icon}
                  </div>
                  <span
                    className="absolute -top-1 -right-1 w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold text-white"
                    style={{
                      background: 'var(--teal-500)',
                      fontFamily: 'var(--font-mono)',
                    }}
                  >
                    {i + 1}
                  </span>
                </div>
                <div>
                  <p
                    className="text-xs mb-1 font-mono"
                    style={{ color: 'var(--ink-300)', fontFamily: 'var(--font-mono)' }}
                  >
                    {step.num}
                  </p>
                  <h3
                    className="font-semibold mb-2"
                    style={{
                      fontFamily: 'var(--font-cabinet)',
                      color: 'var(--ink-900)',
                      fontSize: '1rem',
                    }}
                  >
                    {step.title}
                  </h3>
                  <p
                    className="text-sm leading-relaxed"
                    style={{ color: 'var(--ink-500)', fontFamily: 'var(--font-cabinet)' }}
                  >
                    {step.body}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
