'use client'
import type { EditorState } from '@/types/editor'

interface Props {
  state: EditorState
}

export default function EditorStatusBar({ state }: Props) {
  return (
    <div
      className="flex items-center gap-6 px-5 py-2 text-xs"
      style={{
        borderTop: '1px solid var(--border)',
        background: 'var(--bg-secondary)',
        color: 'var(--ink-300)',
        fontFamily: 'var(--font-mono)',
      }}
    >
      <span>
        <span style={{ color: 'var(--ink-500)' }}>Position:</span>{' '}
        {formatTime(state.currentTime)}
      </span>
      <span>
        <span style={{ color: 'var(--ink-500)' }}>Duration:</span>{' '}
        {formatTime(state.duration)}
      </span>
      {state.selectedRegion && (
        <span>
          <span style={{ color: 'var(--ink-500)' }}>Selection:</span>{' '}
          {formatTime(state.selectedRegion.start)} – {formatTime(state.selectedRegion.end)}
        </span>
      )}
      <span>
        <span style={{ color: 'var(--ink-500)' }}>Zoom:</span> {state.zoom.toFixed(1)}×
      </span>
      <span>
        <span style={{ color: 'var(--ink-500)' }}>Edits:</span> {state.historyIndex + 1}
      </span>
      <span className="ml-auto">
        <span
          className="inline-flex items-center gap-1"
          style={{ color: state.isPlaying ? 'var(--teal-500)' : 'var(--ink-300)' }}
        >
          <span
            className="w-1.5 h-1.5 rounded-full"
            style={{
              background: state.isPlaying ? 'var(--teal-400)' : 'var(--border-strong)',
            }}
          />
          {state.isPlaying ? 'Playing' : 'Stopped'}
        </span>
      </span>
      <span>Press Space to play/pause · Ctrl+Z undo · Ctrl+Y redo</span>
    </div>
  )
}

function formatTime(s: number): string {
  if (!s || isNaN(s)) return '0:00.0'
  const m = Math.floor(s / 60)
  const sec = (s % 60).toFixed(1)
  return `${m}:${sec.padStart(4, '0')}`
}
