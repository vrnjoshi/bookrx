import { useEffect, useState } from 'react'
import { BookOpen, Compass, Loader2 } from 'lucide-react'
import {
  translateText,
  type LanguageCode,
  type PrescriptionResponse,
} from '../api'
import { AudioBriefPlayer } from './AudioBriefPlayer'

interface PrescriptionCardProps {
  data: PrescriptionResponse
  selectedLanguage: LanguageCode
}

export function PrescriptionCard({ data, selectedLanguage }: PrescriptionCardProps) {
  const [translatedSummary, setTranslatedSummary] = useState<string | null>(null)
  const [translatedScript, setTranslatedScript] = useState<string | null>(null)
  const [translating, setTranslating] = useState(false)
  const [translateError, setTranslateError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    if (selectedLanguage === data.language) {
      setTranslatedSummary(null)
      setTranslatedScript(null)
      setTranslateError(null)
      return
    }
    setTranslating(true)
    setTranslateError(null)
    Promise.all([
      translateText(data.diagnosis_summary, selectedLanguage),
      translateText(data.audio_brief_script, selectedLanguage),
    ])
      .then(([sRes, aRes]) => {
        if (!cancelled) {
          setTranslatedSummary(sRes.translated_text)
          setTranslatedScript(aRes.translated_text)
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setTranslateError(err instanceof Error ? err.message : 'Translation failed')
        }
      })
      .finally(() => {
        if (!cancelled) setTranslating(false)
      })
    return () => {
      cancelled = true
    }
  }, [selectedLanguage, data.language, data.diagnosis_summary, data.audio_brief_script])

  return (
    <div className="animate-reveal space-y-5 rounded-2xl border border-[#E4DDD0] bg-white p-6 shadow-xs">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="max-w-2xl">
          <div className="flex items-center gap-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#2B5B4A]">
              Your Reading Prescription
            </p>
            {translating && (
              <span className="inline-flex items-center gap-1 text-xs text-[#C24E27]">
                <Loader2 className="h-3 w-3 animate-spin" />
                Translating…
              </span>
            )}
          </div>
          <p className="mt-1.5 text-[15px] leading-relaxed text-[#181715]">
            {translatedSummary ?? data.diagnosis_summary}
          </p>
        </div>
      </div>

      {translateError && (
        <p className="rounded-lg bg-red-50 px-3.5 py-2 text-sm text-red-700">{translateError}</p>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        {data.books.map((book) => (
          <div key={book.title} className="rounded-xl border border-[#E4DDD0] bg-[#FAF8F4] p-4">
            <div className="flex items-start gap-2.5">
              <BookOpen className="mt-1 h-4 w-4 shrink-0 text-[#C24E27]" />
              <div>
                <h3 className="font-editorial text-lg font-semibold leading-snug text-[#181715]">
                  {book.title}
                </h3>
                <p className="text-sm text-[#5C564D]">by {book.author}</p>
              </div>
            </div>
            <p className="mt-2.5 text-sm leading-relaxed text-[#3A352F]">{book.why_it_fits}</p>
            <div className="mt-3 flex flex-wrap gap-2 text-xs">
              <span className="rounded-lg border border-[#E4DDD0] bg-white px-2.5 py-1 font-medium text-[#181715]">
                Dosage: {book.dosage}
              </span>
              <span className="rounded-lg border border-[#E4DDD0] bg-white px-2.5 py-1 text-[#5C564D]">
                Cue: {book.habit_trigger}
              </span>
            </div>
          </div>
        ))}
      </div>

      <div className="rounded-xl border border-[#2B5B4A]/25 bg-[#2B5B4A]/5 p-5">
        <div className="flex items-center gap-2">
          <Compass className="h-4 w-4 text-[#2B5B4A]" />
          <span className="text-xs font-semibold uppercase tracking-wider text-[#2B5B4A]">
            Best Platform Match
          </span>
        </div>
        <div className="mt-1.5 flex flex-wrap items-baseline gap-2.5">
          <h3 className="font-editorial text-xl font-semibold text-[#181715]">
            {data.best_platform.platform_name}
          </h3>
          <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-semibold text-[#2B5B4A]">
            {data.best_platform.format}
          </span>
        </div>
        <p className="mt-2 text-sm leading-relaxed text-[#181715]">
          {data.best_platform.rationale}
        </p>
        <div className="mt-3 grid gap-2 text-sm text-[#5C564D] sm:grid-cols-2">
          <p>
            <strong className="text-[#181715]">Trade-off:</strong> {data.best_platform.trade_off}
          </p>
          <p>
            <strong className="text-[#181715]">Retention cue:</strong>{' '}
            {data.best_platform.retention_cue}
          </p>
        </div>
      </div>

      <AudioBriefPlayer
        script={translatedScript ?? data.audio_brief_script}
        language={selectedLanguage}
        label="Prescription Audio Brief"
      />
    </div>
  )
}
