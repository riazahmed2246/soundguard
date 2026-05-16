'use client'
import { useState, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { Upload, FileAudio, Loader2 } from 'lucide-react'

const ACCEPTED = ['audio/mp3', 'audio/mpeg', 'audio/wav', 'audio/aac', 'audio/ogg', 'audio/flac', 'audio/x-flac']
const ACCEPTED_EXT = ['.mp3', '.wav', '.aac', '.ogg', '.flac', '.m4a']

export default function HeroUpload() {
  const router = useRouter()
  const [dragging, setDragging] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleFile = useCallback(
    (file: File) => {
      setError(null)
      // Validate type
      const ext = '.' + file.name.split('.').pop()?.toLowerCase()
      if (!ACCEPTED_EXT.includes(ext)) {
        setError(`Unsupported format. Please upload: ${ACCEPTED_EXT.join(', ')}`)
        return
      }
      if (file.size > 100 * 1024 * 1024) {
        setError('File is too large. Maximum size is 100 MB.')
        return
      }

      setLoading(true)
      // Store in sessionStorage as base64 for editor access
      const reader = new FileReader()
      reader.onload = () => {
        sessionStorage.setItem('sg_audio_data', reader.result as string)
        sessionStorage.setItem('sg_audio_name', file.name)
        sessionStorage.setItem('sg_audio_size', String(file.size))
        sessionStorage.setItem('sg_audio_type', file.type)
        router.push('/editor')
      }
      reader.onerror = () => {
        setError('Failed to read file. Please try again.')
        setLoading(false)
      }
      reader.readAsDataURL(file)
    },
    [router]
  )

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setDragging(false)
    const file = e.dataTransfer.files[0]
    if (file) handleFile(file)
  }

  const onFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) handleFile(file)
  }

  return (
    <div className="text-center">
      <p
        className="text-sm font-medium mb-4"
        style={{ color: 'var(--ink-300)', fontFamily: 'var(--font-cabinet)', letterSpacing: '0.06em', textTransform: 'uppercase' }}
      >
        Quick Start — Drop Your File
      </p>
      <label
        className="relative flex flex-col items-center justify-center rounded-2xl cursor-pointer transition-all duration-200"
        style={{
          border: `2px dashed ${dragging ? 'var(--teal-500)' : 'var(--border-strong)'}`,
          background: dragging ? 'rgba(20,184,166,0.04)' : 'white',
          padding: '40px 32px',
          boxShadow: dragging ? 'var(--shadow-teal)' : 'var(--shadow-sm)',
          transform: dragging ? 'scale(1.01)' : 'scale(1)',
        }}
        onDragOver={(e) => { e.preventDefault(); setDragging(true) }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
      >
        <input
          type="file"
          accept={ACCEPTED_EXT.join(',')}
          onChange={onFileInput}
          className="sr-only"
          disabled={loading}
        />

        <div
          className="w-14 h-14 rounded-2xl flex items-center justify-center mb-4 transition-transform"
          style={{
            background: 'linear-gradient(135deg, rgba(20,184,166,0.12), rgba(20,184,166,0.06))',
            border: '1.5px solid rgba(20,184,166,0.2)',
            transform: dragging ? 'scale(1.1)' : 'scale(1)',
          }}
        >
          {loading ? (
            <Loader2 size={24} style={{ color: 'var(--teal-500)' }} className="animate-spin" />
          ) : dragging ? (
            <FileAudio size={24} style={{ color: 'var(--teal-500)' }} />
          ) : (
            <Upload size={24} style={{ color: 'var(--teal-500)' }} />
          )}
        </div>

        <p
          className="font-semibold mb-1"
          style={{ color: 'var(--ink-700)', fontFamily: 'var(--font-cabinet)' }}
        >
          {loading ? 'Loading your file…' : dragging ? 'Drop to upload' : 'Drag & drop an audio file'}
        </p>
        <p className="text-sm" style={{ color: 'var(--ink-300)' }}>
          or <span style={{ color: 'var(--teal-600)', fontWeight: 600 }}>browse</span> to choose · MP3, WAV, AAC, FLAC, OGG · max 100 MB
        </p>

        {error && (
          <p
            className="mt-3 text-sm font-medium"
            style={{ color: 'var(--rose-500)' }}
          >
            {error}
          </p>
        )}
      </label>
    </div>
  )
}
