export interface AudioFile {
  name: string
  size: number
  type: string
  dataUrl: string
  duration?: number
}

export interface Region {
  id: string
  start: number
  end: number
  label?: string
  color?: string
}

export interface EditOperation {
  id: string
  type: 'cut' | 'silence' | 'trim' | 'split' | 'copy' | 'paste' | 'delete'
  timestamp: number
  description: string
  // Snapshot for undo
  snapshot?: {
    regionsState: Region[]
  }
}

export interface EditorState {
  audioFile: AudioFile | null
  isPlaying: boolean
  currentTime: number
  duration: number
  zoom: number
  volume: number
  selectedRegion: Region | null
  regions: Region[]
  history: EditOperation[]
  historyIndex: number
  isMuted: boolean
}

export type EditorAction =
  | { type: 'SET_AUDIO'; payload: AudioFile }
  | { type: 'TOGGLE_PLAY' }
  | { type: 'SET_PLAYING'; payload: boolean }
  | { type: 'SET_TIME'; payload: number }
  | { type: 'SET_DURATION'; payload: number }
  | { type: 'SET_ZOOM'; payload: number }
  | { type: 'SET_VOLUME'; payload: number }
  | { type: 'TOGGLE_MUTE' }
  | { type: 'SELECT_REGION'; payload: Region | null }
  | { type: 'ADD_REGION'; payload: Region }
  | { type: 'REMOVE_REGION'; payload: string }
  | { type: 'CLEAR_REGIONS' }
  | { type: 'PUSH_HISTORY'; payload: EditOperation }
  | { type: 'UNDO' }
  | { type: 'REDO' }
