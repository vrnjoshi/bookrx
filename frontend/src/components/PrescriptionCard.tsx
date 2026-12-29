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
  const [translated, setTranslated] = useState<PrescriptionResponse | null>(null)
  const [translating, setTranslating] = useState(false)
  const [translateError, setTranslateError] = useState<string | null>(null)

  const active = translated ?? data

  useEffect(() => {
    let cancelled = false
    if (selectedLanguage === data.language) {
      setTranslated(null)
      setTranslateError(null)
      return
    }
    setTranslating(true)
    setTranslateError(null)

    const tr = (text: string) => translateText(text, selectedLanguage).then((r) => r.translated_text)

    Promise.all([
      tr(data.diagnosis_summary),
      tr(data.audio_brief_script),
      Promise.all(
        data.books.map(async (b) => {
          const [why_it_fits, dosage, habit_trigger] = await Promise.all([
            tr(b.why_it_fits),
            tr(b.dosage),
            tr(b.habit_trigger),
          ])
          return { ...b, why_it_fits, dosage, habit_trigger }
        }),
      ),
      Promise.all([
        tr(data.best_platform.rationale),
        tr(data.best_platform.trade_off),
        tr(data.best_platform.retention_cue),
      ]),
    ])
      .then(([diagnosis_summary, audio_brief_script, books, [rationale, trade_off, retention_cue]]) => {
        if (!cancelled) {
          setTranslated({
            ...data,
            language: selectedLanguage,
            diagnosis_summary,
            audio_brief_script,
            books,
            best_platform: {
              ...data.best_platform,
              rationale,
              trade_off,
              retention_cue,
            },
          })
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
  }, [selectedLanguage, data])

  return (
    <div className="animate-reveal space-y-5 rounded-2xl border border-[#DEC0B7]/80 bg-white p-6 shadow-xs">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#F0E6E0] pb-4">
        <div className="max-w-2xl">
          <div className="flex items-center gap-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#B84A24]">
              Your Reading Prescription
            </p>
            {translating && (
              <span className="inline-flex items-center gap-1 text-xs text-[#B84A24]">
                <Loader2 className="h-3 w-3 animate-spin" />
                Translating…
              </span>
            )}
          </div>
          <h2 className="font-editorial mt-1 text-2xl font-semibold text-[#1F1B17]">
            Your {active.books.length} Matched Books
          </h2>
          <p className="mt-1 text-[15px] leading-relaxed text-[#57423B]">
            {active.diagnosis_summary}
          </p>
        </div>

        <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#B9EAD3]/60 px-3 py-1 text-xs font-semibold text-[#2B5B4A]">
          <Compass className="h-3.5 w-3.5" />
          Best fit: {active.best_platform.platform_name} · {active.best_platform.format}
        </span>
      </div>

      {translateError && (
        <p className="rounded-lg bg-red-50 px-3.5 py-2 text-sm text-red-700">{translateError}</p>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        {active.books.map((book, idx) => (
          <div
            key={book.title}
            className="flex h-full flex-col justify-between rounded-xl border border-[#DEC0B7]/70 bg-[#FCF2EB] p-4"
          >
            <div>
              <div className="mb-2 flex items-center justify-between gap-2">
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                    idx === 0
                      ? 'bg-[#FCDCD2] text-[#97330D]'
                      : 'bg-[#F0E6E0] text-[#57423B]'
                  }`}
                >
                  {idx === 0 ? 'Top Match' : 'Alternate'}
                </span>
                <BookOpen className="h-4 w-4 text-[#B84A24]" />
              </div>
              <h3 className="font-editorial text-xl font-semibold leading-snug text-[#1F1B17]">
                {book.title}
              </h3>
              <p className="text-sm text-[#57423B]">by {book.author}</p>
              <p className="mt-2.5 text-sm leading-relaxed text-[#1F1B17]">{book.why_it_fits}</p>
            </div>
            <div className="mt-3 flex flex-wrap gap-2 border-t border-[#DEC0B7]/50 pt-3 text-xs">
              <span className="rounded-lg border border-[#DEC0B7]/70 bg-white px-2.5 py-1 font-medium text-[#1F1B17]">
                Dosage: {book.dosage}
              </span>
              <span className="rounded-lg border border-[#DEC0B7]/70 bg-white px-2.5 py-1 text-[#57423B]">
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
            {active.best_platform.platform_name}
          </h3>
          <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-semibold text-[#2B5B4A]">
            {active.best_platform.format}
          </span>
        </div>
        <p className="mt-2 text-sm leading-relaxed text-[#181715]">
          {active.best_platform.rationale}
        </p>
        <div className="mt-3 grid gap-2 text-sm text-[#5C564D] sm:grid-cols-2">
          <p>
            <strong className="text-[#181715]">Trade-off:</strong> {active.best_platform.trade_off}
          </p>
          <p>
            <strong className="text-[#181715]">Retention cue:</strong>{' '}
            {active.best_platform.retention_cue}
          </p>
        </div>
      </div>

      <AudioBriefPlayer
        script={active.audio_brief_script}
        language={selectedLanguage}
        label="Prescription Audio Brief"
      />
    </div>
  )
}
