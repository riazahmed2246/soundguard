'use client'
import { useState, useCallback } from 'react'
import { Upload, FileAudio, ShieldCheck } from 'lucide-react'

const ACCEPTED_EXT = ['.mp3', '.wav', '.aac', '.ogg', '.flac', '.m4a']

interface Props {
  onFile: (file: File, dataUrl: string) => void
}

export default function TamperUpload({ onFile }: Props) {
  const [dragging, setDragging] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const process = useCallback(
    (file: File) => {
      setError(null)
      const ext = '.' + (file.name.split('.').pop() ?? '').toLowerCase()
      if (!ACCEPTED_EXT.includes(ext)) {
        setError(`Unsupported format. Accepted: ${ACCEPTED_EXT.join(', ')}`)
        return
      }
      if (file.size > 100 * 1024 * 1024) {
        setError('File too large. Max 100 MB.')
        return
      }
      setLoading(true)
      const reader = new FileReader()
      reader.onload = () => {
        onFile(file, reader.result as string)
        setLoading(false)
      }
      reader.onerror = () => { setError('Failed to read file.'); setLoading(false) }
      reader.readAsDataURL(file)
    },
    [onFile]
  )

  return (
    <div className="max-w-2xl mx-auto pt-8">
      {/* Header */}
      <div className="text-center mb-8">
        <div
          className="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-5"
          style={{ background: 'rgba(244,63,94,0.08)', color: '#F43F5E' }}
        >
          <ShieldCheck size={30} />
        </div>
        <h1
          style={{
            fontFamily: 'var(--font-clash)',
            fontSize: 'clamp(1.6rem, 3vw, 2.2rem)',
            color: 'var(--ink-900)',
            letterSpacing: '-0.02em',
            marginBottom: 8,
          }}
        >
          Audio Tamper Detection
        </h1>
        <p style={{ color: 'var(--ink-500)', fontFamily: 'var(--font-cabinet)', maxWidth: 480, margin: '0 auto' }}>
          Upload an audio file to scan for splices, insertions, deletions, and AI-generated segments
          using DSP analysis or RawNet3 deep-learning forensics.
        </p>
      </div>

      {/* Drop zone */}
      <label
        className="flex flex-col items-center justify-center rounded-2xl cursor-pointer transition-all duration-200"
        style={{
          border: `2px dashed ${dragging ? '#F43F5E' : 'var(--border-strong)'}`,
          background: dragging ? 'rgba(244,63,94,0.03)' : 'white',
          padding: '52px 32px',
          boxShadow: dragging ? '0 8px 32px rgba(244,63,94,0.12)' : 'var(--shadow-md)',
          transform: dragging ? 'scale(1.01)' : 'scale(1)',
        }}
        onDragOver={(e) => { e.preventDefault(); setDragging(true) }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => { e.preventDefault(); setDragging(false); const f = e.dataTransfer.files[0]; if (f) process(f) }}
      >
        <input type="file" accept={ACCEPTED_EXT.join(',')} className="sr-only" disabled={loading}
          onChange={(e) => { const f = e.target.files?.[0]; if (f) process(f) }} />

        <div
          className="w-16 h-16 rounded-2xl flex items-center justify-center mb-5"
          style={{ background: 'rgba(244,63,94,0.07)', color: '#F43F5E' }}
        >
          {loading ? (
            <div className="w-6 h-6 border-2 rounded-full animate-spin"
              style={{ borderColor: 'rgba(244,63,94,0.2)', borderTopColor: '#F43F5E' }} />
          ) : dragging ? <FileAudio size={28} /> : <Upload size={28} />}
        </div>

        <p className="font-semibold mb-1" style={{ fontFamily: 'var(--font-cabinet)', color: 'var(--ink-700)' }}>
          {loading ? 'Uploading…' : dragging ? 'Drop to analyse' : 'Drop audio file here'}
        </p>
        <p className="text-sm" style={{ color: 'var(--ink-300)' }}>
          or <span style={{ color: '#F43F5E', fontWeight: 600 }}>click to browse</span>
          {' '}· MP3, WAV, AAC, FLAC, OGG · max 100 MB
        </p>
        {error && <p className="mt-4 text-sm font-medium" style={{ color: '#F43F5E' }}>{error}</p>}
      </label>

      {/* Feature bullets */}
      <div className="grid grid-cols-2 gap-3 mt-6">
        {[
          { label: 'Splice Detection', desc: 'Finds cut-and-join edit points' },
          { label: 'Insertion / Deletion', desc: 'Detects added or removed segments' },
          { label: 'AI-Generation Check', desc: 'Flags synthetic audio signatures' },
          { label: 'Confidence Scoring', desc: 'Per-segment tamper probability' },
        ].map((f) => (
          <div
            key={f.label}
            className="sg-card p-4"
            style={{ borderRadius: 12 }}
          >
            <p className="font-semibold text-sm mb-0.5" style={{ color: 'var(--ink-700)', fontFamily: 'var(--font-cabinet)' }}>
              {f.label}
            </p>
            <p className="text-xs" style={{ color: 'var(--ink-300)', fontFamily: 'var(--font-cabinet)' }}>
              {f.desc}
            </p>
          </div>
        ))}
      </div>
    </div>
  )
}
