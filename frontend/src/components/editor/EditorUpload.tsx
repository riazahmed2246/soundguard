'use client'
import { useState, useCallback } from 'react'
import { Upload, FileAudio } from 'lucide-react'
import type { AudioFile } from '@/types/editor'

const ACCEPTED_EXT = ['.mp3', '.wav', '.aac', '.ogg', '.flac', '.m4a']

interface Props {
  onFileSelected: (file: AudioFile) => void
}

export default function EditorUpload({ onFileSelected }: Props) {
  const [dragging, setDragging] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const process = useCallback(
    (file: File) => {
      setError(null)
      const ext = '.' + file.name.split('.').pop()?.toLowerCase()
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
        onFileSelected({
          name: file.name,
          size: file.size,
          type: file.type,
          dataUrl: reader.result as string,
        })
        setLoading(false)
      }
      reader.onerror = () => {
        setError('Failed to read file.')
        setLoading(false)
      }
      reader.readAsDataURL(file)
    },
    [onFileSelected]
  )

  return (
    <div className="flex-1 flex items-center justify-center p-8">
      <div className="w-full max-w-lg">
        <div className="text-center mb-8">
          <h1
            style={{
              fontFamily: 'var(--font-clash)',
              fontSize: '1.8rem',
              color: 'var(--ink-900)',
              letterSpacing: '-0.02em',
              marginBottom: 8,
            }}
          >
            Audio Editing Studio
          </h1>
          <p style={{ color: 'var(--ink-500)', fontFamily: 'var(--font-cabinet)' }}>
            Upload a file to begin editing
          </p>
        </div>

        <label
          className="relative flex flex-col items-center justify-center rounded-2xl cursor-pointer transition-all duration-200"
          style={{
            border: `2px dashed ${dragging ? 'var(--teal-500)' : 'var(--border-strong)'}`,
            background: dragging ? 'rgba(20,184,166,0.04)' : 'white',
            padding: '52px 32px',
            boxShadow: dragging ? 'var(--shadow-teal)' : 'var(--shadow-md)',
          }}
          onDragOver={(e) => { e.preventDefault(); setDragging(true) }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault()
            setDragging(false)
            const file = e.dataTransfer.files[0]
            if (file) process(file)
          }}
        >
          <input
            type="file"
            accept={ACCEPTED_EXT.join(',')}
            className="sr-only"
            disabled={loading}
            onChange={(e) => {
              const file = e.target.files?.[0]
              if (file) process(file)
            }}
          />
          <div
            className="w-16 h-16 rounded-2xl flex items-center justify-center mb-5"
            style={{ background: 'rgba(20,184,166,0.1)', color: 'var(--teal-500)' }}
          >
            {loading ? (
              <div
                className="w-6 h-6 border-2 rounded-full animate-spin"
                style={{ borderColor: 'var(--teal-300)', borderTopColor: 'var(--teal-500)' }}
              />
            ) : dragging ? (
              <FileAudio size={28} />
            ) : (
              <Upload size={28} />
            )}
          </div>
          <p
            className="font-semibold mb-1"
            style={{ fontFamily: 'var(--font-cabinet)', color: 'var(--ink-700)' }}
          >
            {loading ? 'Loading…' : dragging ? 'Drop to open in editor' : 'Drop audio file here'}
          </p>
          <p className="text-sm" style={{ color: 'var(--ink-300)' }}>
            or <span style={{ color: 'var(--teal-600)', fontWeight: 600 }}>click to browse</span> · MP3, WAV, AAC, FLAC, OGG
          </p>
          {error && (
            <p className="mt-4 text-sm font-medium" style={{ color: 'var(--rose-500)' }}>
              {error}
            </p>
          )}
        </label>
      </div>
    </div>
  )
}
