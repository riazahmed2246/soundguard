'use client'
import Link from 'next/link'
import { ChevronRight, FileAudio } from 'lucide-react'

export default function EditorBreadcrumb({ fileName }: { fileName?: string }) {
  return (
    <div
      className="flex items-center gap-2 px-6 py-3 text-sm"
      style={{
        borderBottom: '1px solid var(--border)',
        background: 'white',
        fontFamily: 'var(--font-cabinet)',
        color: 'var(--ink-300)',
      }}
    >
      <Link href="/" className="hover:underline" style={{ color: 'var(--ink-300)' }}>
        Home
      </Link>
      <ChevronRight size={12} />
      <span style={{ color: 'var(--teal-600)', fontWeight: 500 }}>Audio Editing Studio</span>
      {fileName && (
        <>
          <ChevronRight size={12} />
          <span
            className="flex items-center gap-1 px-2 py-0.5 rounded-md text-xs"
            style={{ background: 'var(--bg-secondary)', color: 'var(--ink-500)', border: '1px solid var(--border)' }}
          >
            <FileAudio size={11} />
            {fileName}
          </span>
        </>
      )}
    </div>
  )
}
