/**
 * lib/tamperApi.ts
 * Thin typed wrapper around the FastAPI tamper-detection endpoints.
 * Base URL reads from NEXT_PUBLIC_API_URL env var (default: http://localhost:8000/api/v1).
 */
import type { TamperAnalysisResult, TamperMethod } from '@/types/tamper'

const BASE = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8000/api/v1'

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    headers: { 'Content-Type': 'application/json', ...init?.headers },
    ...init,
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }))
    throw new Error(err.detail ?? `API error ${res.status}`)
  }
  return res.json()
}

/** Upload a File object, returns the backend AudioFile metadata (including id). */
export async function uploadAudio(file: File): Promise<{ id: string; original_name: string; duration_seconds: number | null }> {
  const fd = new FormData()
  fd.append('file', file)
  const res = await fetch(`${BASE}/audio/upload`, { method: 'POST', body: fd })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }))
    throw new Error(err.detail ?? `Upload failed ${res.status}`)
  }
  return res.json()
}

/** Run tamper analysis on an already-uploaded file. */
export async function analyseFile(
  fileId: string,
  method: TamperMethod
): Promise<TamperAnalysisResult> {
  return request<TamperAnalysisResult>(`/tamper/${fileId}/analyse`, {
    method: 'POST',
    body: JSON.stringify({ method }),
  })
}

/** Remove flagged segments and produce cleaned audio. */
export async function cleanAudio(
  fileId: string,
  analysisId: string,
  exportFormat: 'wav' | 'mp3' | 'flac' = 'wav'
): Promise<TamperAnalysisResult> {
  return request<TamperAnalysisResult>(`/tamper/${fileId}/clean`, {
    method: 'POST',
    body: JSON.stringify({ analysis_id: analysisId, export_format: exportFormat }),
  })
}

/** Stream URL for raw uploaded audio (used by WaveSurfer). */
export function streamUrl(fileId: string): string {
  return `${BASE}/audio/${fileId}/stream`
}

/** Download URL for cleaned audio. */
export function cleanedDownloadUrl(analysisId: string): string {
  return `${BASE}/tamper/analysis/${analysisId}/download`
}
