export type TamperMethod = 'dsp' | 'rawnet3'
export type TamperVerdict = 'authentic' | 'tampered' | 'ai_generated' | 'inconclusive'
export type SegmentType = 'splice' | 'insertion' | 'deletion' | 'ai_generated' | 'noise_discontinuity'

export interface SuspiciousSegment {
  start: number
  end: number
  seg_type: SegmentType
  confidence: number
  description: string
}

export interface TamperAnalysisResult {
  id: string
  audio_file_id: string
  method: TamperMethod
  verdict: TamperVerdict
  confidence: number
  segments: SuspiciousSegment[]
  cleaned_file_name: string | null
  has_cleaned: boolean
  created_at: string
  download_url: string | null
}

export type TamperPhase =
  | 'upload'         // waiting for file
  | 'configure'      // file loaded, pick method
  | 'scanning'       // API call in flight
  | 'results'        // analysis complete
  | 'cleaning'       // clean API call in flight
  | 'done'           // cleaned audio ready
