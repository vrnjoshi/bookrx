import { useState } from 'react'
import { BookOpen, Compass, Languages, Loader2 } from 'lucide-react'
import {
  LANGUAGES,
  translateText,
  type LanguageCode,
  type PrescriptionResponse,
} from '../api'
import { AudioBriefPlayer } from './AudioBriefPlayer'

interface PrescriptionCardProps {
  data: PrescriptionResponse
}

export function PrescriptionCard({ data }: PrescriptionCardProps) {
  const [targetLang, setTargetLang] = useState<LanguageCode>(data.language)
  const [translatedSummary, setTranslatedSummary] = useState<string | null>(null)
  const [translatedScript, setTranslatedScript] = useState<string | null>(null)
  const [translating, setTranslating] = useState(false)
  const [translateError, setTranslateError] = useState<string | null>(null)

  const handleTranslate = async (lang: LanguageCode) => {
    setTargetLang(lang)
    setTranslateError(null)
    if (lang === data.language) {
      setTranslatedSummary(null)
      setTranslatedScript(null)
      return
    }
    setTranslating(true)
    try {
      const [sRes, aRes] = await Promise.all([
        translateText(data.diagnosis_summary, lang),
        translateText(data.audio_brief_script, lang),
      ])
      setTranslatedSummary(sRes.translated_text)
      setTranslatedScript(aRes.translated_text)
    } catch (err) {
      setTranslateError(err instanceof Error ? err.message : 'Translation failed')
    } finally {
      setTranslating(false)
    }
  }

  return (
    <div className="space-y-4 rounded-2xl border border-[#E6DFD1] bg-white p-6 shadow-xs">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#3D6B59]">
            Your Rx · Powered by Sarvam 105B
          </p>
          <p className="mt-1 text-sm leading-relaxed text-[#1F1D1A]">
            {translatedSummary ?? data.diagnosis_summary}
          </p>
        </div>

        <div className="flex items-center gap-2 rounded-lg border border-[#E6DFD1] bg-[#FBF9F4] px-2.5 py-1.5">
          {translating ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin text-[#C85A32]" />
          ) : (
            <Languages className="h-3.5 w-3.5 text-[#665F55]" />
          )}
          <select
            aria-label="Translate brief with Mayura"
            value={targetLang}
            onChange={(e) => handleTranslate(e.target.value as LanguageCode)}
            className="bg-transparent text-xs font-medium text-[#1F1D1A] focus:outline-none"
          >
            {LANGUAGES.map((l) => (
              <option key={l.code} value={l.code}>
                {l.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {translateError && (
        <p className="rounded-lg bg-red-50 px-3 py-1.5 text-xs text-red-700">{translateError}</p>
      )}

      <div className="grid gap-3 md:grid-cols-2">
        {data.books.map((book) => (
          <div key={book.title} className="rounded-xl border border-[#E6DFD1] bg-[#FBF9F4] p-4">
            <div className="flex items-start gap-2">
              <BookOpen className="mt-0.5 h-4 w-4 shrink-0 text-[#C85A32]" />
              <div>
                <h3 className="font-editorial text-base font-semibold text-[#1F1D1A]">
                  {book.title}
                </h3>
                <p className="text-xs text-[#665F55]">by {book.author}</p>
              </div>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-[#3A352F]">{book.why_it_fits}</p>
            <div className="mt-3 flex flex-wrap gap-1.5 text-[11px]">
              <span className="rounded-md bg-white px-2 py-1 font-medium text-[#1F1D1A] border border-[#E6DFD1]">
                Dosage: {book.dosage}
              </span>
              <span className="rounded-md bg-white px-2 py-1 text-[#665F55] border border-[#E6DFD1]">
                Cue: {book.habit_trigger}
              </span>
            </div>
          </div>
        ))}
      </div>

      <div className="rounded-xl border border-[#3D6B59]/25 bg-[#3D6B59]/5 p-4">
        <div className="flex items-center gap-2">
          <Compass className="h-4 w-4 text-[#3D6B59]" />
          <span className="text-xs font-semibold uppercase tracking-wider text-[#3D6B59]">
            Best Platform Match
          </span>
        </div>
        <div className="mt-1 flex flex-wrap items-baseline gap-2">
          <h3 className="font-editorial text-lg text-[#1F1D1A]">
            {data.best_platform.platform_name}
          </h3>
          <span className="rounded-full bg-white px-2 py-0.5 text-[11px] font-medium text-[#3D6B59]">
            {data.best_platform.format}
          </span>
        </div>
        <p className="mt-1.5 text-xs leading-relaxed text-[#1F1D1A]">
          {data.best_platform.rationale}
        </p>
        <div className="mt-2 grid gap-1 text-xs text-[#665F55] sm:grid-cols-2">
          <p>
            <strong className="text-[#1F1D1A]">Trade-off:</strong> {data.best_platform.trade_off}
          </p>
          <p>
            <strong className="text-[#1F1D1A]">Retention cue:</strong>{' '}
            {data.best_platform.retention_cue}
          </p>
        </div>
      </div>

      <AudioBriefPlayer
        script={translatedScript ?? data.audio_brief_script}
        language={targetLang}
        label="Prescription Audio Brief (Sarvam's latest TTS model)"
      />
    </div>
  )
}
