'use client'
import { useEffect, useState } from 'react'
import type { TamperMethod } from '@/types/tamper'

const DSP_STEPS = [
  'Loading audio samples…',
  'Computing RMS energy per frame…',
  'Scanning zero-crossing rate anomalies…',
  'Calculating spectral flux between frames…',
  'Detecting DC offset discontinuities…',
  'Analysing spectral flatness patterns…',
  'Merging suspicious intervals…',
  'Computing overall verdict…',
]

const RN3_STEPS = [
  'Loading audio samples…',
  'Resampling to 16 kHz mono…',
  'Extracting RawNet3 sinc-conv features…',
  'Running residual GRU layers…',
  'Computing cepstral energy anomaly map…',
  'Applying learned splice boundaries…',
  'Running AI-generation classifier…',
  'Merging detections → final verdict…',
]

interface Props {
  method: TamperMethod
  fileName: string
}

export default function TamperScanning({ method, fileName }: Props) {
  const steps = method === 'rawnet3' ? RN3_STEPS : DSP_STEPS
  const [stepIdx, setStepIdx] = useState(0)
  const [progress, setProgress] = useState(0)

  useEffect(() => {
    const interval = setInterval(() => {
      setStepIdx((i) => Math.min(i + 1, steps.length - 1))
      setProgress((p) => Math.min(p + 100 / steps.length, 98))
    }, 320)
    return () => clearInterval(interval)
  }, [steps.length])

  // Waveform bars heights
  const bars = Array.from({ length: 32 }, (_, i) => ({
    h: 15 + Math.abs(Math.sin(i * 0.7)) * 75,
    delay: `${(i * 0.04) % 0.6}s`,
  }))

  return (
    <div className="max-w-2xl mx-auto pt-8 flex flex-col items-center gap-8">
      {/* Scan animation card */}
      <div
        className="w-full rounded-2xl overflow-hidden"
        style={{ background: 'white', border: '1.5px solid var(--border)', boxShadow: 'var(--shadow-md)' }}
      >
        {/* Waveform with scan-line overlay */}
        <div className="relative h-32 flex items-center px-6 gap-1 overflow-hidden"
          style={{ background: 'var(--bg-secondary)' }}>
          {bars.map((b, i) => (
            <div key={i} className="wave-bar rounded-full flex-1"
              style={{ height: `${b.h}%`, background: '#F43F5E', opacity: 0.35 + (i % 4) * 0.1, animationDelay: b.delay }} />
          ))}
          {/* Scan line */}
          <div
            className="absolute top-0 bottom-0 w-0.5"
            style={{
              background: 'linear-gradient(to bottom, transparent, #F43F5E, transparent)',
              left: `${progress}%`,
              transition: 'left 0.3s ease',
              boxShadow: '0 0 12px rgba(244,63,94,0.8)',
            }}
          />
          {/* Label */}
          <div className="absolute bottom-2 right-3 text-xs font-mono"
            style={{ color: 'var(--ink-300)', fontFamily: 'var(--font-mono)' }}>
            {fileName}
          </div>
        </div>

        {/* Progress section */}
        <div className="p-5">
          <div className="flex items-center justify-between mb-3">
            <span
              className="sg-badge text-xs"
              style={{
                background: method === 'rawnet3' ? 'rgba(244,63,94,0.08)' : 'rgba(20,184,166,0.08)',
                color: method === 'rawnet3' ? '#BE123C' : 'var(--teal-700)',
                border: `1px solid ${method === 'rawnet3' ? 'rgba(244,63,94,0.2)' : 'rgba(20,184,166,0.2)'}`,
              }}
            >
              <span className="w-1.5 h-1.5 rounded-full animate-pulse"
                style={{ background: method === 'rawnet3' ? '#F43F5E' : 'var(--teal-500)' }} />
              {method === 'rawnet3' ? 'RawNet3' : 'DSP'} Engine Running
            </span>
            <span className="text-xs font-mono" style={{ color: 'var(--ink-300)', fontFamily: 'var(--font-mono)' }}>
              {Math.round(progress)}%
            </span>
          </div>

          {/* Progress bar */}
          <div className="rounded-full h-2 overflow-hidden mb-4"
            style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border)' }}>
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{
                width: `${progress}%`,
                background: method === 'rawnet3'
                  ? 'linear-gradient(90deg, #F43F5E, #BE123C)'
                  : 'linear-gradient(90deg, var(--teal-400), var(--teal-600))',
              }}
            />
          </div>

          {/* Current step */}
          <div className="flex flex-col gap-1">
            {steps.map((step, i) => (
              <div
                key={step}
                className="flex items-center gap-2.5 text-xs transition-all duration-300"
                style={{
                  opacity: i === stepIdx ? 1 : i < stepIdx ? 0.45 : 0.15,
                  color: i === stepIdx ? 'var(--ink-700)' : 'var(--ink-300)',
                  transform: i === stepIdx ? 'translateX(4px)' : 'none',
                  fontFamily: 'var(--font-cabinet)',
                }}
              >
                <span
                  className="w-1.5 h-1.5 rounded-full flex-shrink-0"
                  style={{
                    background: i < stepIdx ? '#22C55E' : i === stepIdx ? '#F43F5E' : 'var(--border-strong)',
                    boxShadow: i === stepIdx ? '0 0 6px rgba(244,63,94,0.6)' : 'none',
                  }}
                />
                {step}
              </div>
            ))}
          </div>
        </div>
      </div>

      <p className="text-sm" style={{ color: 'var(--ink-300)', fontFamily: 'var(--font-cabinet)' }}>
        Analysing audio forensics — this takes a few seconds…
      </p>
    </div>
  )
}
