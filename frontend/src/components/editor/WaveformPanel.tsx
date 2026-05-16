'use client'
import { useEffect, useRef, useState } from 'react'
import type { EditorState, EditorAction } from '@/types/editor'
import type { MutableRefObject } from 'react'

interface Props {
  state: EditorState
  dispatch: React.Dispatch<EditorAction>
  wavesurferRef: MutableRefObject<any>
}

export default function WaveformPanel({ state, dispatch, wavesurferRef }: Props) {
  const originalRef = useRef<HTMLDivElement>(null)
  const modifiedRef = useRef<HTMLDivElement>(null)
  const [wsReady, setWsReady] = useState(false)
  const [wsError, setWsError] = useState<string | null>(null)

  /* Init WaveSurfer on mount / audio change */
  useEffect(() => {
    if (!state.audioFile || !originalRef.current) return

    let ws: any = null
    let regionsPlugin: any = null

    async function init() {
      try {
        const WaveSurfer = (await import('wavesurfer.js')).default
        const RegionsPlugin = (await import('wavesurfer.js/dist/plugins/regions.js')).default

        if (wavesurferRef.current) {
          wavesurferRef.current.destroy()
        }

        regionsPlugin = RegionsPlugin.create()

        ws = WaveSurfer.create({
          container: originalRef.current!,
          waveColor: '#14B8A6',
          progressColor: '#0F766E',
          cursorColor: '#F59E0B',
          cursorWidth: 2,
          barWidth: 2,
          barGap: 1,
          barRadius: 2,
          height: 96,
          normalize: true,
          plugins: [regionsPlugin],
        })

        wavesurferRef.current = ws

        ws.on('ready', () => {
          dispatch({ type: 'SET_DURATION', payload: ws.getDuration() })
          setWsReady(true)
        })
        ws.on('timeupdate', (t: number) => {
          dispatch({ type: 'SET_TIME', payload: t })
        })
        ws.on('play', () => dispatch({ type: 'SET_PLAYING', payload: true }))
        ws.on('pause', () => dispatch({ type: 'SET_PLAYING', payload: false }))
        ws.on('finish', () => dispatch({ type: 'SET_PLAYING', payload: false }))

        // Allow user to draw regions by dragging on the waveform
        regionsPlugin.enableDragSelection({ color: 'rgba(20,184,166,0.2)' })
        regionsPlugin.on('region-created', (region: any) => {
          // clear old regions first
          regionsPlugin.getRegions().forEach((r: any) => {
            if (r.id !== region.id) r.remove()
          })
          dispatch({
            type: 'SELECT_REGION',
            payload: { id: region.id, start: region.start, end: region.end },
          })
        })
        regionsPlugin.on('region-updated', (region: any) => {
          dispatch({
            type: 'SELECT_REGION',
            payload: { id: region.id, start: region.start, end: region.end },
          })
        })
        regionsPlugin.on('region-removed', () => {
          dispatch({ type: 'SELECT_REGION', payload: null })
        })

        ws.loadBlob(dataUrlToBlob(state.audioFile!.dataUrl, state.audioFile!.type))
      } catch (err) {
        console.error(err)
        setWsError('Failed to initialize waveform renderer.')
      }
    }

    init()

    return () => {
      if (ws) ws.destroy()
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.audioFile?.dataUrl])

  /* Sync zoom */
  useEffect(() => {
    if (wavesurferRef.current && wsReady) {
      wavesurferRef.current.zoom(state.zoom * 20)
    }
  }, [state.zoom, wsReady, wavesurferRef])

  /* Sync play/pause from external (keyboard) */
  useEffect(() => {
    const ws = wavesurferRef.current
    if (!ws || !wsReady) return
    if (state.isPlaying && !ws.isPlaying()) ws.play()
    else if (!state.isPlaying && ws.isPlaying()) ws.pause()
  }, [state.isPlaying, wsReady, wavesurferRef])

  return (
    <div className="flex flex-col gap-4">
      {/* ── Original ── */}
      <div
        className="sg-card overflow-hidden"
        style={{ padding: '16px 20px' }}
      >
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <span
              className="w-2 h-2 rounded-full"
              style={{ background: 'var(--teal-400)' }}
            />
            <span
              className="text-xs font-semibold uppercase tracking-widest"
              style={{ color: 'var(--ink-300)', fontFamily: 'var(--font-mono)' }}
            >
              Original Audio
            </span>
          </div>
          <span className="text-xs" style={{ color: 'var(--ink-300)', fontFamily: 'var(--font-mono)' }}>
            {formatTime(state.currentTime)} / {formatTime(state.duration)}
          </span>
        </div>

        {wsError ? (
          <div
            className="flex items-center gap-2 py-8 justify-center text-sm"
            style={{ color: 'var(--rose-500)' }}
          >
            {wsError}
          </div>
        ) : !wsReady ? (
          <LoadingWave />
        ) : null}

        <div
          ref={originalRef}
          className="waveform-container"
          style={{ display: wsError ? 'none' : 'block' }}
        />

        {/* Timeline ruler */}
        {wsReady && state.duration > 0 && (
          <TimelineRuler duration={state.duration} currentTime={state.currentTime} />
        )}
      </div>

      {/* ── Modified ── */}
      <div className="sg-card overflow-hidden" style={{ padding: '16px 20px' }}>
        <div className="flex items-center gap-2 mb-3">
          <span
            className="w-2 h-2 rounded-full"
            style={{ background: 'var(--amber-500)' }}
          />
          <span
            className="text-xs font-semibold uppercase tracking-widest"
            style={{ color: 'var(--ink-300)', fontFamily: 'var(--font-mono)' }}
          >
            Modified Preview
          </span>
          {state.history.length > 0 && (
            <span
              className="sg-badge text-xs"
              style={{
                background: 'rgba(245,158,11,0.1)',
                color: '#B45309',
                border: '1px solid rgba(245,158,11,0.2)',
              }}
            >
              {state.historyIndex + 1} edit{state.historyIndex + 1 !== 1 ? 's' : ''}
            </span>
          )}
        </div>

        {/* Mirrored waveform display (decorative placeholder for real diff rendering) */}
        <ModifiedWaveform
          hasEdits={state.history.length > 0}
          dataUrl={state.audioFile?.dataUrl}
        />
      </div>
    </div>
  )
}

/* ── Helpers ─────────────────────────────────────────────────── */
function formatTime(s: number): string {
  if (!s || isNaN(s)) return '0:00.0'
  const m = Math.floor(s / 60)
  const sec = (s % 60).toFixed(1)
  return `${m}:${sec.padStart(4, '0')}`
}

function dataUrlToBlob(dataUrl: string, mimeType: string): Blob {
  const arr = dataUrl.split(',')
  const bstr = atob(arr[1])
  const n = bstr.length
  const u8 = new Uint8Array(n)
  for (let i = 0; i < n; i++) u8[i] = bstr.charCodeAt(i)
  return new Blob([u8], { type: mimeType })
}

function LoadingWave() {
  const bars = Array.from({ length: 24 }, (_, i) => ({
    h: 20 + Math.random() * 60,
    delay: `${(i * 0.06) % 0.8}s`,
  }))
  return (
    <div className="flex items-center justify-center gap-1 py-6 h-24">
      {bars.map((b, i) => (
        <div
          key={i}
          className="wave-bar rounded-full"
          style={{
            width: 3,
            height: `${b.h}%`,
            background: 'var(--border)',
            animationDelay: b.delay,
          }}
        />
      ))}
    </div>
  )
}

function ModifiedWaveform({ hasEdits, dataUrl }: { hasEdits: boolean; dataUrl?: string }) {
  const ref = useRef<HTMLDivElement>(null)
  const wsRef = useRef<any>(null)

  useEffect(() => {
    if (!dataUrl || !ref.current) return
    let ws: any
    async function init() {
      const WaveSurfer = (await import('wavesurfer.js')).default
      ws = WaveSurfer.create({
        container: ref.current!,
        waveColor: hasEdits ? '#F59E0B' : '#D0CAB8',
        progressColor: '#B45309',
        barWidth: 2,
        barGap: 1,
        barRadius: 2,
        height: 72,
        normalize: true,
        interact: false,
      })
      wsRef.current = ws
      ws.loadBlob(dataUrlToBlob(dataUrl!, 'audio/wav'))
    }
    init()
    return () => { if (ws) ws.destroy() }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dataUrl, hasEdits])

  return <div ref={ref} className="waveform-container" />
}

function TimelineRuler({ duration, currentTime }: { duration: number; currentTime: number }) {
  const ticks = Math.min(10, Math.floor(duration))
  const interval = duration / ticks
  return (
    <div className="flex items-center mt-2 relative" style={{ height: 16 }}>
      {Array.from({ length: ticks + 1 }, (_, i) => {
        const t = i * interval
        const pct = (t / duration) * 100
        return (
          <div
            key={i}
            className="absolute flex flex-col items-center"
            style={{ left: `${pct}%`, transform: 'translateX(-50%)' }}
          >
            <div style={{ width: 1, height: 4, background: 'var(--border-strong)' }} />
            <span
              style={{
                fontSize: 9,
                color: 'var(--ink-300)',
                fontFamily: 'var(--font-mono)',
                marginTop: 1,
              }}
            >
              {formatTime(t)}
            </span>
          </div>
        )
      })}
    </div>
  )
}
