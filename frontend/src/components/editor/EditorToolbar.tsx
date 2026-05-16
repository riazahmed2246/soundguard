'use client'
import {
  Play, Pause, SkipBack, SkipForward,
  Scissors, Copy, Clipboard, Trash2, Volume2, VolumeX,
  ZoomIn, ZoomOut, Undo2, Redo2, Download, Waves,
  Minus, AlertCircle
} from 'lucide-react'
import type { EditorState, EditorAction } from '@/types/editor'
import type { MutableRefObject } from 'react'

interface Props {
  state: EditorState
  dispatch: React.Dispatch<EditorAction>
  wavesurferRef: MutableRefObject<any>
}

export default function EditorToolbar({ state, dispatch, wavesurferRef }: Props) {
  const ws = wavesurferRef.current
  const hasSelection = !!state.selectedRegion
  const canUndo = state.historyIndex >= 0
  const canRedo = state.historyIndex < state.history.length - 1

  const handlePlayPause = () => {
    if (ws) ws.playPause()
    dispatch({ type: 'TOGGLE_PLAY' })
  }
  const handleSkipBack = () => {
    if (ws) ws.seekTo(0)
    dispatch({ type: 'SET_TIME', payload: 0 })
  }
  const handleSkipForward = () => {
    if (ws && state.duration) {
      ws.seekTo(1)
      dispatch({ type: 'SET_TIME', payload: state.duration })
    }
  }
  const handleZoomIn = () => dispatch({ type: 'SET_ZOOM', payload: state.zoom * 1.5 })
  const handleZoomOut = () => dispatch({ type: 'SET_ZOOM', payload: state.zoom / 1.5 })
  const handleMute = () => {
    dispatch({ type: 'TOGGLE_MUTE' })
    if (ws) ws.setMuted(!state.isMuted)
  }
  const handleUndo = () => dispatch({ type: 'UNDO' })
  const handleRedo = () => dispatch({ type: 'REDO' })

  const handleCut = () => {
    if (!hasSelection) return
    dispatch({
      type: 'PUSH_HISTORY',
      payload: {
        id: crypto.randomUUID(),
        type: 'cut',
        timestamp: Date.now(),
        description: `Cut region ${formatTime(state.selectedRegion!.start)}–${formatTime(state.selectedRegion!.end)}`,
      },
    })
    dispatch({ type: 'REMOVE_REGION', payload: state.selectedRegion!.id })
  }

  const handleSilence = () => {
    if (!hasSelection) return
    dispatch({
      type: 'PUSH_HISTORY',
      payload: {
        id: crypto.randomUUID(),
        type: 'silence',
        timestamp: Date.now(),
        description: `Silenced ${formatTime(state.selectedRegion!.start)}–${formatTime(state.selectedRegion!.end)}`,
      },
    })
  }

  const handleDownload = () => {
    if (!state.audioFile) return
    const a = document.createElement('a')
    a.href = state.audioFile.dataUrl
    a.download = `soundguard_${state.audioFile.name}`
    a.click()
  }

  return (
    <div
      className="flex items-center gap-2 px-4 py-3 flex-wrap"
      style={{
        background: 'white',
        borderBottom: '1.5px solid var(--border)',
        gap: '8px',
      }}
    >
      {/* ─ Transport ─ */}
      <ToolGroup label="Transport">
        <button className="tool-btn" onClick={handleSkipBack} title="Go to start">
          <SkipBack size={15} />
        </button>
        <button
          className="tool-btn active"
          onClick={handlePlayPause}
          title={state.isPlaying ? 'Pause (Space)' : 'Play (Space)'}
          style={{
            background: state.isPlaying ? 'rgba(20,184,166,0.1)' : undefined,
            borderColor: state.isPlaying ? 'var(--teal-500)' : undefined,
            color: state.isPlaying ? 'var(--teal-600)' : undefined,
          }}
        >
          {state.isPlaying ? <Pause size={15} /> : <Play size={15} />}
          {state.isPlaying ? 'Pause' : 'Play'}
        </button>
        <button className="tool-btn" onClick={handleSkipForward} title="Go to end">
          <SkipForward size={15} />
        </button>
      </ToolGroup>

      <Divider />

      {/* ─ Edit ─ */}
      <ToolGroup label="Edit">
        <button
          className="tool-btn"
          onClick={handleCut}
          disabled={!hasSelection}
          title="Cut selection"
        >
          <Scissors size={14} />
          Cut
        </button>
        <button
          className="tool-btn"
          disabled={!hasSelection}
          title="Copy selection"
        >
          <Copy size={14} />
          Copy
        </button>
        <button
          className="tool-btn"
          disabled={!hasSelection}
          title="Paste"
        >
          <Clipboard size={14} />
          Paste
        </button>
        <button
          className="tool-btn danger"
          onClick={handleSilence}
          disabled={!hasSelection}
          title="Silence selection"
        >
          <Minus size={14} />
          Silence
        </button>
        <button
          className="tool-btn danger"
          onClick={handleCut}
          disabled={!hasSelection}
          title="Delete selection"
        >
          <Trash2 size={14} />
          Delete
        </button>
      </ToolGroup>

      <Divider />

      {/* ─ History ─ */}
      <ToolGroup label="History">
        <button
          className="tool-btn"
          onClick={handleUndo}
          disabled={!canUndo}
          title="Undo (Ctrl+Z)"
        >
          <Undo2 size={14} />
          Undo
        </button>
        <button
          className="tool-btn"
          onClick={handleRedo}
          disabled={!canRedo}
          title="Redo (Ctrl+Y)"
        >
          <Redo2 size={14} />
          Redo
        </button>
      </ToolGroup>

      <Divider />

      {/* ─ View ─ */}
      <ToolGroup label="View">
        <button className="tool-btn" onClick={handleZoomOut} title="Zoom Out">
          <ZoomOut size={14} />
        </button>
        <span
          className="text-xs font-mono px-2 py-1 rounded"
          style={{
            background: 'var(--bg-secondary)',
            color: 'var(--ink-300)',
            fontFamily: 'var(--font-mono)',
            fontSize: '11px',
            minWidth: '46px',
            textAlign: 'center',
          }}
        >
          {state.zoom.toFixed(1)}×
        </span>
        <button className="tool-btn" onClick={handleZoomIn} title="Zoom In">
          <ZoomIn size={14} />
        </button>
      </ToolGroup>

      <Divider />

      {/* ─ Audio ─ */}
      <ToolGroup label="Audio">
        <button
          className="tool-btn"
          onClick={handleMute}
          title={state.isMuted ? 'Unmute' : 'Mute'}
        >
          {state.isMuted ? <VolumeX size={14} /> : <Volume2 size={14} />}
        </button>
        <input
          type="range"
          min={0}
          max={1}
          step={0.01}
          value={state.isMuted ? 0 : state.volume}
          onChange={(e) => {
            const v = parseFloat(e.target.value)
            dispatch({ type: 'SET_VOLUME', payload: v })
            if (wavesurferRef.current) wavesurferRef.current.setVolume(v)
          }}
          className="w-20 accent-teal-500"
          title="Volume"
        />
      </ToolGroup>

      {/* Spacer */}
      <div className="flex-1" />

      {/* ─ Export ─ */}
      <button
        className="tool-btn"
        onClick={handleDownload}
        style={{ borderColor: 'var(--teal-400)', color: 'var(--teal-600)' }}
        title="Download processed file"
      >
        <Download size={14} />
        Download
      </button>
    </div>
  )
}

/* ── Sub-components ─────────────────────────────────────────── */
function ToolGroup({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-1.5">
      {children}
    </div>
  )
}

function Divider() {
  return (
    <div
      className="self-stretch w-px mx-1"
      style={{ background: 'var(--border)', minHeight: 28 }}
    />
  )
}

function formatTime(s: number) {
  const m = Math.floor(s / 60)
  const sec = (s % 60).toFixed(1)
  return `${m}:${sec.padStart(4, '0')}`
}
