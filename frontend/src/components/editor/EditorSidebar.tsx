'use client'
import { FileAudio, Clock, Layers, History, ChevronRight, Waves } from 'lucide-react'
import Link from 'next/link'
import type { EditorState, EditorAction } from '@/types/editor'

interface Props {
  state: EditorState
  dispatch: React.Dispatch<EditorAction>
}

export default function EditorSidebar({ state, dispatch }: Props) {
  const file = state.audioFile!
  const fileSizeMB = (file.size / (1024 * 1024)).toFixed(2)

  return (
    <aside
      className="w-64 flex-shrink-0 flex flex-col gap-0 overflow-y-auto"
      style={{
        borderLeft: '1.5px solid var(--border)',
        background: 'white',
      }}
    >
      {/* ── File Info ── */}
      <Section title="File Info" icon={<FileAudio size={13} />}>
        <div className="flex flex-col gap-2">
          <InfoRow label="Name" value={truncate(file.name, 22)} />
          <InfoRow label="Size" value={`${fileSizeMB} MB`} />
          <InfoRow label="Type" value={file.type.replace('audio/', '').toUpperCase()} />
          {state.duration > 0 && (
            <InfoRow label="Duration" value={formatTime(state.duration)} />
          )}
        </div>
      </Section>

      {/* ── Selection ── */}
      <Section title="Selection" icon={<Clock size={13} />}>
        {state.selectedRegion ? (
          <div className="flex flex-col gap-2">
            <InfoRow label="Start" value={formatTime(state.selectedRegion.start)} />
            <InfoRow label="End" value={formatTime(state.selectedRegion.end)} />
            <InfoRow
              label="Length"
              value={formatTime(state.selectedRegion.end - state.selectedRegion.start)}
            />
            <button
              onClick={() => dispatch({ type: 'SELECT_REGION', payload: null })}
              className="text-xs mt-1"
              style={{ color: 'var(--ink-300)', textAlign: 'left', cursor: 'pointer' }}
            >
              Clear selection ×
            </button>
          </div>
        ) : (
          <p className="text-xs" style={{ color: 'var(--ink-300)' }}>
            Drag on the waveform to create a selection
          </p>
        )}
      </Section>

      {/* ── Edit History ── */}
      <Section title="Edit History" icon={<History size={13} />}>
        {state.history.length === 0 ? (
          <p className="text-xs" style={{ color: 'var(--ink-300)' }}>
            No edits yet
          </p>
        ) : (
          <div className="flex flex-col gap-1.5 max-h-40 overflow-y-auto">
            {[...state.history].reverse().map((op, i) => {
              const active = state.history.length - 1 - i <= state.historyIndex
              return (
                <div
                  key={op.id}
                  className="text-xs px-2 py-1.5 rounded-lg"
                  style={{
                    background: active ? 'rgba(20,184,166,0.06)' : 'var(--bg-secondary)',
                    border: `1px solid ${active ? 'rgba(20,184,166,0.15)' : 'var(--border)'}`,
                    color: active ? 'var(--teal-700)' : 'var(--ink-300)',
                    fontFamily: 'var(--font-cabinet)',
                    opacity: active ? 1 : 0.5,
                  }}
                >
                  {op.description}
                </div>
              )
            })}
          </div>
        )}
      </Section>

      {/* ── Forward to ── */}
      <Section title="Send to Pipeline" icon={<Layers size={13} />}>
        <div className="flex flex-col gap-2">
          <PipelineLink
            label="Noise Removal"
            href="/noise-removal"
            available={false}
          />
          <PipelineLink
            label="Quality Enhancement"
            href="/quality-enhancement"
            available={false}
          />
        </div>
      </Section>
    </aside>
  )
}

/* ── Helpers ─────────────────────────────────────────────────── */
function Section({
  title, icon, children
}: {
  title: string
  icon: React.ReactNode
  children: React.ReactNode
}) {
  return (
    <div
      className="p-4 flex flex-col gap-3"
      style={{ borderBottom: '1px solid var(--border)' }}
    >
      <div
        className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest"
        style={{ color: 'var(--ink-300)', fontFamily: 'var(--font-mono)' }}
      >
        {icon}
        {title}
      </div>
      {children}
    </div>
  )
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-2">
      <span className="text-xs" style={{ color: 'var(--ink-300)' }}>{label}</span>
      <span
        className="text-xs font-medium font-mono"
        style={{ color: 'var(--ink-700)', fontFamily: 'var(--font-mono)' }}
      >
        {value}
      </span>
    </div>
  )
}

function PipelineLink({ label, href, available }: { label: string; href: string; available: boolean }) {
  if (available) {
    return (
      <Link
        href={href}
        className="flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium transition-colors hover:bg-teal-50"
        style={{
          border: '1px solid var(--border)',
          color: 'var(--ink-700)',
          fontFamily: 'var(--font-cabinet)',
        }}
      >
        {label}
        <ChevronRight size={12} />
      </Link>
    )
  }
  return (
    <div
      className="flex items-center justify-between px-3 py-2 rounded-lg text-xs"
      style={{
        border: '1px dashed var(--border)',
        color: 'var(--ink-300)',
        fontFamily: 'var(--font-cabinet)',
      }}
    >
      {label}
      <span
        className="text-xs px-1.5 py-0.5 rounded"
        style={{ background: 'var(--bg-secondary)', fontSize: 10 }}
      >
        Soon
      </span>
    </div>
  )
}

function formatTime(s: number): string {
  if (!s || isNaN(s)) return '0:00.0'
  const m = Math.floor(s / 60)
  const sec = (s % 60).toFixed(1)
  return `${m}:${sec.padStart(4, '0')}`
}

function truncate(str: string, n: number) {
  return str.length > n ? str.slice(0, n - 1) + '…' : str
}
