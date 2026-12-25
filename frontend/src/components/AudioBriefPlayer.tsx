import { useState } from 'react'
import { Loader2, Play, Pause, Volume2 } from 'lucide-react'
import { synthesizeTTS, type LanguageCode } from '../api'

interface AudioBriefPlayerProps {
  script: string
  language: LanguageCode
  label?: string
}

export function AudioBriefPlayer({
  script,
  language,
  label = "Audio Brief (Sarvam's latest TTS model)",
}: AudioBriefPlayerProps) {
  const [pace, setPace] = useState(1.0)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [audioUrl, setAudioUrl] = useState<string | null>(null)
  const [meta, setMeta] = useState<{ model: string; speaker: string } | null>(null)
  const [playing, setPlaying] = useState(false)

  const handleGenerate = async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await synthesizeTTS(script, language, pace)
      const url = `data:audio/wav;base64,${res.audio_base64}`
      setAudioUrl(url)
      setMeta({ model: res.model, speaker: res.speaker })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'TTS generation failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="rounded-xl border border-[#E6DFD1] bg-[#FBF9F4] p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Volume2 className="h-4 w-4 text-[#C85A32]" />
          <span className="text-sm font-medium text-[#1F1D1A]">{label}</span>
          {meta && (
            <span className="rounded-full bg-[#EFE9DC] px-2 py-0.5 text-[11px] text-[#665F55]">
              Sarvam&apos;s latest TTS model · {meta.speaker}
            </span>
          )}
        </div>
        <div className="flex items-center gap-3">
          <label className="flex items-center gap-1.5 text-xs text-[#665F55]">
            <span>Pace {pace.toFixed(2)}×</span>
            <input
              type="range"
              min={0.75}
              max={1.5}
              step={0.05}
              value={pace}
              onChange={(e) => setPace(Number(e.target.value))}
              className="w-20 accent-[#C85A32]"
            />
          </label>
          <button
            type="button"
            onClick={handleGenerate}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#1F1D1A] px-3 py-1.5 text-xs font-medium text-white transition hover:bg-[#3A352F] disabled:opacity-50"
          >
            {loading ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : playing ? (
              <Pause className="h-3.5 w-3.5" />
            ) : (
              <Play className="h-3.5 w-3.5" />
            )}
            {audioUrl ? 'Regenerate' : 'Listen'}
          </button>
        </div>
      </div>

      <p className="mt-2.5 text-xs leading-relaxed text-[#665F55]">{script}</p>

      {error && (
        <p className="mt-2 rounded-lg bg-red-50 px-3 py-1.5 text-xs text-red-700">{error}</p>
      )}

      {audioUrl && (
        <audio
          key={audioUrl}
          controls
          src={audioUrl}
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          onEnded={() => setPlaying(false)}
          className="mt-3 h-9 w-full"
        />
      )}
    </div>
  )
}
