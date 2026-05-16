'use client'
import Link from 'next/link'
import { ChevronRight, FileAudio } from 'lucide-react'
import type { TamperPhase } from '@/types/tamper'

const PHASE_LABEL: Record<TamperPhase, string> = {
  upload: 'Upload',
  configure: 'Configure',
  scanning: 'Scanning…',
  results: 'Results',
  cleaning: 'Cleaning…',
  done: 'Done',
}

export default function TamperBreadcrumb({
  phase,
  fileName,
}: {
  phase: TamperPhase
  fileName?: string
}) {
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
      <span style={{ color: '#BE123C', fontWeight: 500 }}>Tamper Detection</span>
      <ChevronRight size={12} />
      <span style={{ color: 'var(--ink-500)' }}>{PHASE_LABEL[phase]}</span>
      {fileName && phase !== 'upload' && (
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
