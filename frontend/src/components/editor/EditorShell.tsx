'use client'
import { useEffect, useReducer, useRef, useCallback } from 'react'
import type { AudioFile, EditorState, EditorAction } from '@/types/editor'
import EditorToolbar from './EditorToolbar'
import WaveformPanel from './WaveformPanel'
import EditorSidebar from './EditorSidebar'
import EditorUpload from './EditorUpload'
import EditorStatusBar from './EditorStatusBar'
import EditorBreadcrumb from './EditorBreadcrumb'

/* ── Reducer ─────────────────────────────────────────────────── */
function editorReducer(state: EditorState, action: EditorAction): EditorState {
  switch (action.type) {
    case 'SET_AUDIO':
      return { ...state, audioFile: action.payload, currentTime: 0, duration: 0, regions: [], history: [], historyIndex: -1, selectedRegion: null }
    case 'TOGGLE_PLAY':
      return { ...state, isPlaying: !state.isPlaying }
    case 'SET_PLAYING':
      return { ...state, isPlaying: action.payload }
    case 'SET_TIME':
      return { ...state, currentTime: action.payload }
    case 'SET_DURATION':
      return { ...state, duration: action.payload }
    case 'SET_ZOOM':
      return { ...state, zoom: Math.max(1, Math.min(100, action.payload)) }
    case 'SET_VOLUME':
      return { ...state, volume: action.payload }
    case 'TOGGLE_MUTE':
      return { ...state, isMuted: !state.isMuted }
    case 'SELECT_REGION':
      return { ...state, selectedRegion: action.payload }
    case 'ADD_REGION':
      return { ...state, regions: [...state.regions, action.payload] }
    case 'REMOVE_REGION':
      return {
        ...state,
        regions: state.regions.filter((r) => r.id !== action.payload),
        selectedRegion: state.selectedRegion?.id === action.payload ? null : state.selectedRegion,
      }
    case 'CLEAR_REGIONS':
      return { ...state, regions: [], selectedRegion: null }
    case 'PUSH_HISTORY': {
      const newHistory = [...state.history.slice(0, state.historyIndex + 1), action.payload]
      return { ...state, history: newHistory, historyIndex: newHistory.length - 1 }
    }
    case 'UNDO': {
      if (state.historyIndex < 0) return state
      return { ...state, historyIndex: state.historyIndex - 1 }
    }
    case 'REDO': {
      if (state.historyIndex >= state.history.length - 1) return state
      return { ...state, historyIndex: state.historyIndex + 1 }
    }
    default:
      return state
  }
}

const initialState: EditorState = {
  audioFile: null,
  isPlaying: false,
  currentTime: 0,
  duration: 0,
  zoom: 1,
  volume: 0.8,
  selectedRegion: null,
  regions: [],
  history: [],
  historyIndex: -1,
  isMuted: false,
}

/* ── EditorShell ─────────────────────────────────────────────── */
export default function EditorShell() {
  const [state, dispatch] = useReducer(editorReducer, initialState)
  // WaveSurfer instance ref (managed by WaveformPanel but exposed here)
  const wavesurferRef = useRef<any>(null)

  /* Load file from sessionStorage (uploaded from landing) */
  useEffect(() => {
    const data = sessionStorage.getItem('sg_audio_data')
    const name = sessionStorage.getItem('sg_audio_name') || 'audio.wav'
    const size = Number(sessionStorage.getItem('sg_audio_size') || '0')
    const type = sessionStorage.getItem('sg_audio_type') || 'audio/wav'
    if (data) {
      dispatch({
        type: 'SET_AUDIO',
        payload: { name, size, type, dataUrl: data },
      })
    }
  }, [])

  const handleFileSelected = useCallback((file: AudioFile) => {
    dispatch({ type: 'SET_AUDIO', payload: file })
  }, [])

  /* Keyboard shortcuts */
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement).tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA') return

      if (e.code === 'Space') {
        e.preventDefault()
        dispatch({ type: 'TOGGLE_PLAY' })
      }
      if ((e.ctrlKey || e.metaKey) && e.code === 'KeyZ' && !e.shiftKey) {
        e.preventDefault()
        dispatch({ type: 'UNDO' })
      }
      if ((e.ctrlKey || e.metaKey) && (e.code === 'KeyY' || (e.shiftKey && e.code === 'KeyZ'))) {
        e.preventDefault()
        dispatch({ type: 'REDO' })
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [])

  return (
    <div className="flex flex-col min-h-[calc(100vh-64px)]">
      <EditorBreadcrumb fileName={state.audioFile?.name} />

      {!state.audioFile ? (
        <EditorUpload onFileSelected={handleFileSelected} />
      ) : (
        <div className="flex flex-col flex-1 gap-0">
          {/* Toolbar */}
          <EditorToolbar
            state={state}
            dispatch={dispatch}
            wavesurferRef={wavesurferRef}
          />

          {/* Main area: waveform + sidebar */}
          <div className="flex flex-1 gap-0 overflow-hidden">
            <div className="flex-1 overflow-hidden p-4 flex flex-col gap-4">
              <WaveformPanel
                state={state}
                dispatch={dispatch}
                wavesurferRef={wavesurferRef}
              />
            </div>
            <EditorSidebar state={state} dispatch={dispatch} />
          </div>

          <EditorStatusBar state={state} />
        </div>
      )}
    </div>
  )
}
