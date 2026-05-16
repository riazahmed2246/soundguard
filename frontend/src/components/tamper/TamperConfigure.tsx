'use client'
import { ShieldCheck, Cpu, Brain, FileAudio, ArrowRight, RefreshCw } from 'lucide-react'
import type { TamperMethod } from '@/types/tamper'
import type { AudioMeta } from './TamperShell'

interface Props {
  audio: AudioMeta
  method: TamperMethod
  onMethodChange: (m: TamperMethod) => void
  onAnalyse: () => void
  onReset: () => void
}

const METHODS: {
  id: TamperMethod
  label: string
  tagline: string
  icon: React.ReactNode
  features: string[]
  speed: string
  accuracy: string
  color: string
  bgColor: string
  borderColor: string
}[] = [
  {
    id: 'dsp',
    label: 'DSP Analysis',
    tagline: 'Signal-processing forensics — runs instantly on any machine',
    icon: <Cpu size={22} />,
    features: [
      'Energy discontinuity scan',
      'Zero-crossing rate anomaly',
      'Spectral flux detection',
      'DC offset drift analysis',
      'Spectral flatness check',
    ],
    speed: 'Fast (< 2 s)',
    accuracy: '~80%',
    color: '#0D9488',
    bgColor: 'rgba(20,184,166,0.07)',
    borderColor: 'rgba(20,184,166,0.3)',
  },
  {
    id: 'rawnet3',
    label: 'RawNet3',
    tagline: 'Deep-learning forensic model — higher precision & sensitivity',
    icon: <Brain size={22} />,
    features: [
      'All DSP checks (tighter thresholds)',
      'Cepstral energy anomaly detection',
      'Learned feature boundary scan',
      'AI-generation classifier',
      'Higher confidence scoring',
    ],
    speed: 'Moderate (< 5 s)',
    accuracy: '~93%',
    color: '#BE123C',
    bgColor: 'rgba(244,63,94,0.06)',
    borderColor: 'rgba(244,63,94,0.25)',
  },
]

export default function TamperConfigure({ audio, method, onMethodChange, onAnalyse, onReset }: Props) {
  const fileSizeMB = audio.id ? '' : ''  // shown from server meta

  return (
    <div className="max-w-3xl mx-auto pt-4">
      {/* File pill */}
      <div
        className="flex items-center gap-3 px-4 py-3 rounded-xl mb-8"
        style={{ background: 'white', border: '1.5px solid var(--border)', boxShadow: 'var(--shadow-sm)' }}
      >
        <div className="w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0"
          style={{ background: 'rgba(244,63,94,0.08)', color: '#F43F5E' }}>
          <FileAudio size={18} />
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-semibold text-sm truncate" style={{ color: 'var(--ink-800)', fontFamily: 'var(--font-cabinet)' }}>
            {audio.name}
          </p>
          <p className="text-xs" style={{ color: 'var(--ink-300)' }}>
            {audio.id
              ? `Uploaded · ID ${audio.id.slice(0, 8)}…${audio.duration ? ` · ${audio.duration.toFixed(1)}s` : ''}`
              : 'Uploading…'}
          </p>
        </div>
        <button
          onClick={onReset}
          className="text-xs flex items-center gap-1 px-3 py-1.5 rounded-lg transition-colors hover:bg-gray-50"
          style={{ color: 'var(--ink-300)', fontFamily: 'var(--font-cabinet)', border: '1px solid var(--border)' }}
        >
          <RefreshCw size={11} /> Change file
        </button>
      </div>

      {/* Section header */}
      <p
        className="text-xs font-semibold uppercase tracking-widest mb-4"
        style={{ color: 'var(--ink-300)', fontFamily: 'var(--font-mono)' }}
      >
        Select Detection Method
      </p>

      {/* Method cards */}
      <div className="grid md:grid-cols-2 gap-4 mb-8">
        {METHODS.map((m) => {
          const selected = method === m.id
          return (
            <button
              key={m.id}
              onClick={() => onMethodChange(m.id)}
              className="text-left p-5 rounded-2xl transition-all duration-200 hover:-translate-y-0.5"
              style={{
                background: selected ? m.bgColor : 'white',
                border: `2px solid ${selected ? m.borderColor : 'var(--border)'}`,
                boxShadow: selected ? `0 4px 20px ${m.color}22` : 'var(--shadow-sm)',
                cursor: 'pointer',
              }}
            >
              {/* Header row */}
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-2.5">
                  <div
                    className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
                    style={{ background: m.bgColor, color: m.color }}
                  >
                    {m.icon}
                  </div>
                  <div>
                    <p className="font-semibold" style={{ color: 'var(--ink-900)', fontFamily: 'var(--font-cabinet)' }}>
                      {m.label}
                    </p>
                    <p className="text-xs" style={{ color: 'var(--ink-300)' }}>{m.tagline}</p>
                  </div>
                </div>
                <div
                  className="w-5 h-5 rounded-full flex-shrink-0 mt-0.5 transition-all"
                  style={{
                    border: `2px solid ${selected ? m.color : 'var(--border-strong)'}`,
                    background: selected ? m.color : 'transparent',
                  }}
                >
                  {selected && (
                    <div className="w-full h-full rounded-full flex items-center justify-center">
                      <div className="w-2 h-2 rounded-full bg-white" />
                    </div>
                  )}
                </div>
              </div>

              {/* Features */}
              <ul className="flex flex-col gap-1.5 mb-4">
                {m.features.map((f) => (
                  <li key={f} className="flex items-center gap-2 text-xs" style={{ color: 'var(--ink-500)' }}>
                    <span className="w-1.5 h-1.5 rounded-full flex-shrink-0" style={{ background: m.color, opacity: 0.7 }} />
                    {f}
                  </li>
                ))}
              </ul>

              {/* Stats row */}
              <div className="flex gap-4">
                {[['Speed', m.speed], ['Accuracy', m.accuracy]].map(([k, v]) => (
                  <div key={k}>
                    <p className="text-xs" style={{ color: 'var(--ink-300)' }}>{k}</p>
                    <p className="text-xs font-semibold font-mono" style={{ color: m.color, fontFamily: 'var(--font-mono)' }}>{v}</p>
                  </div>
                ))}
              </div>
            </button>
          )
        })}
      </div>

      {/* Analyse button */}
      <button
        onClick={onAnalyse}
        disabled={!audio.id}
        className="w-full flex items-center justify-center gap-2.5 py-4 rounded-xl font-semibold text-white transition-all duration-200 hover:scale-[1.01] active:scale-[0.99] disabled:opacity-50 disabled:cursor-not-allowed"
        style={{
          background: 'linear-gradient(135deg, #F43F5E 0%, #BE123C 100%)',
          boxShadow: '0 8px 28px rgba(244,63,94,0.25)',
          fontFamily: 'var(--font-cabinet)',
          fontSize: '1rem',
        }}
      >
        <ShieldCheck size={18} />
        Run Tamper Analysis
        <ArrowRight size={16} />
      </button>
    </div>
  )
}
