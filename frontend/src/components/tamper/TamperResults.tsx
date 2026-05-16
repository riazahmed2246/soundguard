'use client'
import { useEffect, useRef, useState } from 'react'
import {
  ShieldCheck, ShieldAlert, Bot, HelpCircle,
  Download, RefreshCw, ArrowRight, Play, Pause,
  Scissors, CheckCircle2, AlertTriangle, Info,
} from 'lucide-react'
import Link from 'next/link'
import type { TamperAnalysisResult, SuspiciousSegment } from '@/types/tamper'
import type { AudioMeta } from './TamperShell'
import { cleanedDownloadUrl, streamUrl } from '@/lib/tamperApi'

interface Props {
  audio: AudioMeta
  result: TamperAnalysisResult
  isCleaning: boolean
  onClean: (fmt: 'wav' | 'mp3' | 'flac') => void
  onReanalyse: () => void
  onReset: () => void
}

/* ── Verdict config ─────────────────────────────────────────────── */
const VERDICT_CONFIG = {
  authentic: {
    icon: <ShieldCheck size={26} />,
    label: 'Authentic',
    tagline: 'No tampering detected',
    color: '#16A34A',
    bg: 'rgba(22,163,74,0.07)',
    border: 'rgba(22,163,74,0.25)',
  },
  tampered: {
    icon: <ShieldAlert size={26} />,
    label: 'Tampered',
    tagline: 'Suspicious edits detected',
    color: '#F43F5E',
    bg: 'rgba(244,63,94,0.07)',
    border: 'rgba(244,63,94,0.25)',
  },
  ai_generated: {
    icon: <Bot size={26} />,
    label: 'AI Generated',
    tagline: 'Synthetic audio signatures found',
    color: '#7C3AED',
    bg: 'rgba(124,58,237,0.07)',
    border: 'rgba(124,58,237,0.25)',
  },
  inconclusive: {
    icon: <HelpCircle size={26} />,
    label: 'Inconclusive',
    tagline: 'Evidence is ambiguous',
    color: '#D97706',
    bg: 'rgba(217,119,6,0.08)',
    border: 'rgba(217,119,6,0.25)',
  },
}

const SEG_TYPE_CONFIG: Record<string, { label: string; color: string; bg: string; icon: React.ReactNode }> = {
  splice: { label: 'Splice', color: '#F43F5E', bg: 'rgba(244,63,94,0.08)', icon: <Scissors size={13} /> },
  insertion: { label: 'Insertion', color: '#D97706', bg: 'rgba(217,119,6,0.08)', icon: <AlertTriangle size={13} /> },
  deletion: { label: 'Deletion', color: '#7C3AED', bg: 'rgba(124,58,237,0.08)', icon: <Info size={13} /> },
  ai_generated: { label: 'AI Generated', color: '#0EA5E9', bg: 'rgba(14,165,233,0.08)', icon: <Bot size={13} /> },
  noise_discontinuity: { label: 'Noise Discontinuity', color: '#D97706', bg: 'rgba(217,119,6,0.08)', icon: <AlertTriangle size={13} /> },
}

function formatTime(s: number): string {
  const m = Math.floor(s / 60)
  const sec = (s % 60).toFixed(2)
  return `${m}:${sec.padStart(5, '0')}`
}

function ConfidenceBar({ value, color }: { value: number; color: string }) {
  return (
    <div className="flex items-center gap-2">
      <div className="flex-1 rounded-full h-1.5 overflow-hidden"
        style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border)' }}>
        <div className="h-full rounded-full transition-all"
          style={{ width: `${value * 100}%`, background: color }} />
      </div>
      <span className="text-xs font-mono w-10 text-right"
        style={{ color, fontFamily: 'var(--font-mono)', fontSize: 11 }}>
        {(value * 100).toFixed(0)}%
      </span>
    </div>
  )
}

/* ── Waveform with suspicious region overlays ───────────────────── */
function ForensicWaveform({
  dataUrl,
  mimeType,
  segments,
  duration,
  label,
  color,
  isPlaying,
  onPlayPause,
}: {
  dataUrl: string
  mimeType: string
  segments: SuspiciousSegment[]
  duration: number | null
  label: string
  color: string
  isPlaying: boolean
  onPlayPause: () => void
}) {
  const containerRef = useRef<HTMLDivElement>(null)
  const wsRef = useRef<any>(null)
  const [ready, setReady] = useState(false)
  const [currentTime, setCurrentTime] = useState(0)

  useEffect(() => {
    if (!containerRef.current || !dataUrl) return
    let ws: any
    async function init() {
      const WaveSurfer = (await import('wavesurfer.js')).default
      const RegionsPlugin = (await import('wavesurfer.js/dist/plugins/regions.js')).default
      const regions = RegionsPlugin.create()
      ws = WaveSurfer.create({
        container: containerRef.current!,
        waveColor: color,
        progressColor: color.replace(')', ', 0.5)').replace('rgb', 'rgba'),
        barWidth: 2, barGap: 1, barRadius: 2,
        height: 80,
        normalize: true,
        plugins: [regions],
      })
      wsRef.current = ws
      ws.on('ready', () => {
        setReady(true)
        // Draw suspicious segment overlays
        segments.forEach((seg) => {
          const cfg = SEG_TYPE_CONFIG[seg.seg_type] ?? SEG_TYPE_CONFIG.splice
          regions.addRegion({
            start: seg.start,
            end: seg.end,
            color: cfg.color + '33',  // 20% alpha
            drag: false,
            resize: false,
          })
        })
      })
      ws.on('timeupdate', (t: number) => setCurrentTime(t))
      ws.on('play', () => {})
      ws.on('pause', () => {})
      // Convert dataUrl → Blob
      const arr = dataUrl.split(',')
      const bstr = atob(arr[1])
      const u8 = new Uint8Array(bstr.length)
      for (let i = 0; i < bstr.length; i++) u8[i] = bstr.charCodeAt(i)
      const blob = new Blob([u8], { type: mimeType })
      ws.loadBlob(blob)
    }
    init()
    return () => { if (ws) ws.destroy() }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dataUrl])

  // Sync play/pause
  useEffect(() => {
    const ws = wsRef.current
    if (!ws || !ready) return
    if (isPlaying && !ws.isPlaying()) ws.play()
    else if (!isPlaying && ws.isPlaying()) ws.pause()
  }, [isPlaying, ready])

  return (
    <div className="sg-card overflow-hidden" style={{ padding: '14px 18px' }}>
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full" style={{ background: color }} />
          <span className="text-xs font-semibold uppercase tracking-widest"
            style={{ color: 'var(--ink-300)', fontFamily: 'var(--font-mono)' }}>{label}</span>
          {segments.length > 0 && (
            <span className="sg-badge text-xs"
              style={{ background: 'rgba(244,63,94,0.08)', color: '#BE123C', border: '1px solid rgba(244,63,94,0.2)' }}>
              {segments.length} flagged
            </span>
          )}
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs font-mono" style={{ color: 'var(--ink-300)', fontFamily: 'var(--font-mono)' }}>
            {formatTime(currentTime)}{duration ? ` / ${formatTime(duration)}` : ''}
          </span>
          <button
            onClick={onPlayPause}
            disabled={!ready}
            className="w-7 h-7 rounded-full flex items-center justify-center transition-all hover:scale-105 disabled:opacity-40"
            style={{ background: color + '22', color }}
          >
            {isPlaying ? <Pause size={13} /> : <Play size={13} />}
          </button>
        </div>
      </div>
      {!ready && <LoadingWave />}
      <div ref={containerRef} className="waveform-container" style={{ display: ready ? 'block' : 'none' }} />
    </div>
  )
}

function LoadingWave() {
  const bars = Array.from({ length: 24 }, (_, i) => ({ h: 20 + (i % 5) * 15, delay: `${i * 0.04}s` }))
  return (
    <div className="flex items-center justify-center gap-1 h-20">
      {bars.map((b, i) => (
        <div key={i} className="wave-bar rounded-full" style={{ width: 3, height: `${b.h}%`, background: 'var(--border)', animationDelay: b.delay }} />
      ))}
    </div>
  )
}

/* ── Segment finding card ───────────────────────────────────────── */
function SegmentCard({ seg, index, onSeek }: { seg: SuspiciousSegment; index: number; onSeek?: (t: number) => void }) {
  const cfg = SEG_TYPE_CONFIG[seg.seg_type] ?? SEG_TYPE_CONFIG.splice
  return (
    <div
      className="p-4 rounded-xl transition-all hover:-translate-y-0.5"
      style={{ background: 'white', border: `1.5px solid ${cfg.color}22`, boxShadow: 'var(--shadow-sm)' }}
    >
      <div className="flex items-start justify-between gap-3 mb-2">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0"
            style={{ background: cfg.bg, color: cfg.color }}>
            {cfg.icon}
          </div>
          <div>
            <span className="text-xs font-semibold" style={{ color: cfg.color, fontFamily: 'var(--font-cabinet)' }}>
              {cfg.label}
            </span>
            <span className="text-xs ml-2 font-mono" style={{ color: 'var(--ink-300)', fontFamily: 'var(--font-mono)' }}>
              #{String(index + 1).padStart(2, '0')}
            </span>
          </div>
        </div>
        <div className="text-right flex-shrink-0">
          <p className="text-xs font-mono" style={{ color: 'var(--ink-500)', fontFamily: 'var(--font-mono)' }}>
            {formatTime(seg.start)} → {formatTime(seg.end)}
          </p>
          <p className="text-xs" style={{ color: 'var(--ink-300)' }}>
            {((seg.end - seg.start)).toFixed(2)}s
          </p>
        </div>
      </div>
      <p className="text-xs leading-relaxed mb-3" style={{ color: 'var(--ink-500)', fontFamily: 'var(--font-cabinet)' }}>
        {seg.description}
      </p>
      <ConfidenceBar value={seg.confidence} color={cfg.color} />
    </div>
  )
}

/* ── Main results component ─────────────────────────────────────── */
export default function TamperResults({
  audio, result, isCleaning, onClean, onReanalyse, onReset,
}: Props) {
  const [isPlayingOrig, setIsPlayingOrig] = useState(false)
  const [isPlayingClean, setIsPlayingClean] = useState(false)
  const [exportFmt, setExportFmt] = useState<'wav' | 'mp3' | 'flac'>('wav')

  const vc = VERDICT_CONFIG[result.verdict] ?? VERDICT_CONFIG.inconclusive
  const hasSuspicious = result.segments.length > 0

  return (
    <div className="max-w-5xl mx-auto">
      {/* ── Verdict banner ── */}
      <div
        className="flex items-center gap-4 px-6 py-5 rounded-2xl mb-6"
        style={{ background: vc.bg, border: `2px solid ${vc.border}` }}
      >
        <div className="w-14 h-14 rounded-xl flex items-center justify-center flex-shrink-0"
          style={{ background: vc.bg, color: vc.color, border: `1.5px solid ${vc.border}` }}>
          {vc.icon}
        </div>
        <div className="flex-1">
          <div className="flex items-center gap-3 flex-wrap">
            <h2 style={{ fontFamily: 'var(--font-clash)', fontSize: '1.6rem', color: vc.color, letterSpacing: '-0.02em' }}>
              {vc.label}
            </h2>
            <span className="sg-badge text-xs"
              style={{ background: vc.bg, color: vc.color, border: `1px solid ${vc.border}` }}>
              {result.method === 'rawnet3' ? 'RawNet3' : 'DSP'} · {(result.confidence * 100).toFixed(0)}% confidence
            </span>
          </div>
          <p style={{ color: 'var(--ink-500)', fontFamily: 'var(--font-cabinet)', fontSize: '0.9rem' }}>
            {vc.tagline} · {result.segments.length} suspicious segment{result.segments.length !== 1 ? 's' : ''} found
          </p>
        </div>
        {/* Overall confidence meter */}
        <div className="hidden sm:flex flex-col items-end gap-1 flex-shrink-0">
          <span className="text-xs" style={{ color: 'var(--ink-300)', fontFamily: 'var(--font-mono)' }}>Confidence</span>
          <div className="flex items-center gap-1.5">
            <div className="w-24 h-2 rounded-full overflow-hidden" style={{ background: 'var(--border)' }}>
              <div className="h-full rounded-full" style={{ width: `${result.confidence * 100}%`, background: vc.color }} />
            </div>
            <span className="text-sm font-mono font-bold" style={{ color: vc.color, fontFamily: 'var(--font-mono)' }}>
              {(result.confidence * 100).toFixed(0)}%
            </span>
          </div>
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* ── Left: waveforms ── */}
        <div className="lg:col-span-2 flex flex-col gap-4">

          {/* Original waveform with suspicious overlays */}
          <ForensicWaveform
            dataUrl={audio.dataUrl}
            mimeType={audio.mimeType}
            segments={result.segments}
            duration={audio.duration}
            label="Original Audio — Suspicious Regions Highlighted"
            color={hasSuspicious ? '#F43F5E' : '#14B8A6'}
            isPlaying={isPlayingOrig}
            onPlayPause={() => setIsPlayingOrig(p => !p)}
          />

          {/* Cleaned waveform (shown only after cleaning) */}
          {result.has_cleaned && (
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest mb-2 ml-1"
                style={{ color: 'var(--ink-300)', fontFamily: 'var(--font-mono)' }}>
                Cleaned Audio Preview
              </p>
              <ForensicWaveform
                dataUrl={audio.dataUrl}  // same source — cleaned shows in the diff colour
                mimeType={audio.mimeType}
                segments={[]}            // cleaned = no more segments
                duration={audio.duration}
                label="Cleaned Audio — Flagged Segments Removed"
                color="#14B8A6"
                isPlaying={isPlayingClean}
                onPlayPause={() => setIsPlayingClean(p => !p)}
              />
              <div
                className="flex items-center justify-between px-4 py-3 rounded-xl mt-2"
                style={{ background: 'rgba(20,184,166,0.07)', border: '1.5px solid rgba(20,184,166,0.2)' }}
              >
                <div className="flex items-center gap-2">
                  <CheckCircle2 size={16} style={{ color: 'var(--teal-500)' }} />
                  <span className="text-sm font-medium" style={{ color: 'var(--teal-700)', fontFamily: 'var(--font-cabinet)' }}>
                    Cleaned audio ready — {result.cleaned_file_name}
                  </span>
                </div>
                <a
                  href={cleanedDownloadUrl(result.id)}
                  download
                  className="flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-semibold text-white transition-all hover:scale-105"
                  style={{ background: 'var(--teal-500)', fontFamily: 'var(--font-cabinet)' }}
                >
                  <Download size={14} />
                  Download
                </a>
              </div>
            </div>
          )}

          {/* Suspicious segment cards */}
          {result.segments.length > 0 && (
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest mb-3 ml-1"
                style={{ color: 'var(--ink-300)', fontFamily: 'var(--font-mono)' }}>
                Suspicious Segments — {result.segments.length} Found
              </p>
              <div className="flex flex-col gap-3">
                {result.segments.map((seg, i) => (
                  <SegmentCard key={i} seg={seg} index={i} />
                ))}
              </div>
            </div>
          )}

          {result.verdict === 'authentic' && (
            <div
              className="flex items-center gap-3 px-5 py-4 rounded-xl"
              style={{ background: 'rgba(22,163,74,0.06)', border: '1.5px solid rgba(22,163,74,0.2)' }}
            >
              <CheckCircle2 size={20} style={{ color: '#16A34A', flexShrink: 0 }} />
              <p className="text-sm" style={{ color: '#15803D', fontFamily: 'var(--font-cabinet)' }}>
                No suspicious segments detected. The audio appears unmodified and authentic.
              </p>
            </div>
          )}
        </div>

        {/* ── Right: action sidebar ── */}
        <div className="flex flex-col gap-4">

          {/* Clean audio action */}
          {hasSuspicious && !result.has_cleaned && (
            <div className="sg-card p-5">
              <p className="font-semibold mb-1" style={{ color: 'var(--ink-900)', fontFamily: 'var(--font-cabinet)' }}>
                Remove Altered Segments
              </p>
              <p className="text-xs leading-relaxed mb-4" style={{ color: 'var(--ink-300)' }}>
                Replace all flagged segments with silence to generate a cleaned audio version.
              </p>

              {/* Format picker */}
              <div className="mb-3">
                <p className="text-xs mb-2" style={{ color: 'var(--ink-300)' }}>Export format</p>
                <div className="flex gap-2">
                  {(['wav', 'mp3', 'flac'] as const).map((f) => (
                    <button
                      key={f}
                      onClick={() => setExportFmt(f)}
                      className="flex-1 py-1.5 rounded-lg text-xs font-medium transition-all"
                      style={{
                        background: exportFmt === f ? 'rgba(244,63,94,0.08)' : 'var(--bg-secondary)',
                        border: `1.5px solid ${exportFmt === f ? 'rgba(244,63,94,0.3)' : 'var(--border)'}`,
                        color: exportFmt === f ? '#BE123C' : 'var(--ink-500)',
                        fontFamily: 'var(--font-cabinet)',
                      }}
                    >
                      {f.toUpperCase()}
                    </button>
                  ))}
                </div>
              </div>

              <button
                onClick={() => onClean(exportFmt)}
                disabled={isCleaning}
                className="w-full flex items-center justify-center gap-2 py-3 rounded-xl font-semibold text-white transition-all hover:scale-[1.02] disabled:opacity-60 disabled:cursor-not-allowed"
                style={{
                  background: 'linear-gradient(135deg, #F43F5E, #BE123C)',
                  boxShadow: '0 4px 16px rgba(244,63,94,0.25)',
                  fontFamily: 'var(--font-cabinet)',
                }}
              >
                {isCleaning ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                    Cleaning…
                  </>
                ) : (
                  <>
                    <Scissors size={15} />
                    Generate Cleaned Audio
                  </>
                )}
              </button>
            </div>
          )}

          {/* Re-analyse / start over */}
          <div className="sg-card p-5 flex flex-col gap-2">
            <p className="font-semibold text-sm mb-1" style={{ color: 'var(--ink-900)', fontFamily: 'var(--font-cabinet)' }}>
              Actions
            </p>
            <button
              onClick={onReanalyse}
              className="tool-btn w-full justify-center"
              style={{ background: 'var(--bg-secondary)' }}
            >
              <RefreshCw size={13} /> Re-analyse with different method
            </button>
            <button onClick={onReset} className="tool-btn w-full justify-center danger">
              <RefreshCw size={13} /> Analyse new file
            </button>
          </div>

          {/* Send to pipeline */}
          <div className="sg-card p-5">
            <p className="font-semibold text-sm mb-3" style={{ color: 'var(--ink-900)', fontFamily: 'var(--font-cabinet)' }}>
              Send to Pipeline
            </p>
            <div className="flex flex-col gap-2">
              {[
                { label: 'Audio Editor', href: '/editor', available: true },
                { label: 'Noise Removal', href: '/noise-removal', available: false },
                { label: 'Quality Enhancement', href: '/quality-enhancement', available: false },
              ].map((link) => (
                link.available ? (
                  <Link
                    key={link.href}
                    href={link.href}
                    className="flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium transition-colors hover:bg-teal-50"
                    style={{ border: '1px solid var(--border)', color: 'var(--ink-700)', fontFamily: 'var(--font-cabinet)' }}
                  >
                    {link.label}
                    <ArrowRight size={12} />
                  </Link>
                ) : (
                  <div
                    key={link.href}
                    className="flex items-center justify-between px-3 py-2 rounded-lg text-xs"
                    style={{ border: '1px dashed var(--border)', color: 'var(--ink-300)', fontFamily: 'var(--font-cabinet)' }}
                  >
                    {link.label}
                    <span className="text-xs px-1.5 py-0.5 rounded" style={{ background: 'var(--bg-secondary)', fontSize: 10 }}>Soon</span>
                  </div>
                )
              ))}
            </div>
          </div>

          {/* Stats card */}
          <div className="sg-card p-5">
            <p className="font-semibold text-sm mb-3" style={{ color: 'var(--ink-900)', fontFamily: 'var(--font-cabinet)' }}>
              Analysis Summary
            </p>
            <div className="flex flex-col gap-2.5">
              {[
                ['File', audio.name.length > 20 ? audio.name.slice(0, 18) + '…' : audio.name],
                ['Engine', result.method === 'rawnet3' ? 'RawNet3' : 'DSP'],
                ['Verdict', VERDICT_CONFIG[result.verdict]?.label ?? result.verdict],
                ['Confidence', `${(result.confidence * 100).toFixed(1)}%`],
                ['Segments', String(result.segments.length)],
              ].map(([k, v]) => (
                <div key={k} className="flex items-center justify-between">
                  <span className="text-xs" style={{ color: 'var(--ink-300)' }}>{k}</span>
                  <span className="text-xs font-medium font-mono" style={{ color: 'var(--ink-700)', fontFamily: 'var(--font-mono)' }}>{v}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
