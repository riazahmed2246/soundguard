'use client'
import { useState, useCallback, useRef } from 'react'
import type { TamperAnalysisResult, TamperMethod, TamperPhase } from '@/types/tamper'
import { uploadAudio, analyseFile, cleanAudio } from '@/lib/tamperApi'
import TamperBreadcrumb from './TamperBreadcrumb'
import TamperUpload from './TamperUpload'
import TamperConfigure from './TamperConfigure'
import TamperScanning from './TamperScanning'
import TamperResults from './TamperResults'

export interface AudioMeta {
  id: string
  name: string
  dataUrl: string
  mimeType: string
  duration: number | null
}

export default function TamperShell() {
  const [phase, setPhase] = useState<TamperPhase>('upload')
  const [audio, setAudio] = useState<AudioMeta | null>(null)
  const [method, setMethod] = useState<TamperMethod>('dsp')
  const [result, setResult] = useState<TamperAnalysisResult | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [isCleaning, setIsCleaning] = useState(false)

  /* ── File selected (from upload zone) ─── */
  const handleFile = useCallback(async (file: File, dataUrl: string) => {
    setError(null)
    setResult(null)
    setPhase('configure')
    setAudio({
      id: '',          // filled after upload
      name: file.name,
      dataUrl,
      mimeType: file.type,
      duration: null,
    })
    // Upload to backend immediately so we have a file_id
    try {
      const meta = await uploadAudio(file)
      setAudio(prev => prev ? { ...prev, id: meta.id, duration: meta.duration_seconds } : prev)
    } catch (e: any) {
      setError(`Upload failed: ${e.message}`)
      setPhase('upload')
    }
  }, [])

  /* ── Run analysis ─── */
  const handleAnalyse = useCallback(async () => {
    if (!audio?.id) return
    setError(null)
    setPhase('scanning')
    try {
      const res = await analyseFile(audio.id, method)
      setResult(res)
      setPhase('results')
    } catch (e: any) {
      setError(`Analysis failed: ${e.message}`)
      setPhase('configure')
    }
  }, [audio, method])

  /* ── Remove flagged segments ─── */
  const handleClean = useCallback(async (fmt: 'wav' | 'mp3' | 'flac') => {
    if (!audio?.id || !result?.id) return
    setIsCleaning(true)
    setError(null)
    try {
      const updated = await cleanAudio(audio.id, result.id, fmt)
      setResult(updated)
      setPhase('done')
    } catch (e: any) {
      setError(`Clean failed: ${e.message}`)
    } finally {
      setIsCleaning(false)
    }
  }, [audio, result])

  /* ── Reset ─── */
  const handleReset = useCallback(() => {
    setPhase('upload')
    setAudio(null)
    setResult(null)
    setError(null)
    setIsCleaning(false)
  }, [])

  /* ── Analyse again with different method ─── */
  const handleReanalyse = useCallback(() => {
    setResult(null)
    setPhase('configure')
  }, [])

  return (
    <div className="flex flex-col min-h-[calc(100vh-64px)]">
      <TamperBreadcrumb phase={phase} fileName={audio?.name} />

      {error && (
        <div
          className="mx-6 mt-4 px-4 py-3 rounded-xl text-sm font-medium flex items-center gap-2"
          style={{
            background: 'rgba(244,63,94,0.07)',
            border: '1.5px solid rgba(244,63,94,0.2)',
            color: '#BE123C',
            fontFamily: 'var(--font-cabinet)',
          }}
        >
          <span>⚠</span> {error}
          <button
            onClick={() => setError(null)}
            className="ml-auto text-xs opacity-60 hover:opacity-100"
          >
            ✕
          </button>
        </div>
      )}

      <div className="flex-1 p-4 md:p-6">
        {phase === 'upload' && (
          <TamperUpload onFile={handleFile} />
        )}

        {phase === 'configure' && audio && (
          <TamperConfigure
            audio={audio}
            method={method}
            onMethodChange={setMethod}
            onAnalyse={handleAnalyse}
            onReset={handleReset}
          />
        )}

        {phase === 'scanning' && (
          <TamperScanning method={method} fileName={audio?.name ?? ''} />
        )}

        {(phase === 'results' || phase === 'done') && result && audio && (
          <TamperResults
            audio={audio}
            result={result}
            isCleaning={isCleaning}
            onClean={handleClean}
            onReanalyse={handleReanalyse}
            onReset={handleReset}
          />
        )}
      </div>
    </div>
  )
}
