import { useEffect, useState } from 'react'
import { Loader2 } from 'lucide-react'
import {
  gradeQuizAnswer,
  translateText,
  type LanguageCode,
  type QuizGenerateResponse,
  type QuizGradeResponse,
} from '../api'
import { AudioBriefPlayer } from './AudioBriefPlayer'

interface RecallQuizProps {
  quiz: QuizGenerateResponse
  sourceLanguage: LanguageCode
  selectedLanguage: LanguageCode
}

export function RecallQuiz({ quiz, sourceLanguage, selectedLanguage }: RecallQuizProps) {
  const [translated, setTranslated] = useState<QuizGenerateResponse | null>(null)
  const [translating, setTranslating] = useState(false)
  const [translateError, setTranslateError] = useState<string | null>(null)
  const [originLang] = useState<LanguageCode>(sourceLanguage)

  const [answers, setAnswers] = useState<Record<string, string>>({})
  const [grades, setGrades] = useState<Record<string, QuizGradeResponse>>({})
  const [gradingId, setGradingId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const activeQuiz = translated ?? quiz

  useEffect(() => {
    let cancelled = false
    if (selectedLanguage === originLang) {
      setTranslated(null)
      setTranslateError(null)
      return
    }
    setTranslating(true)
    setTranslateError(null)
    Promise.all([
      Promise.all(
        quiz.takeaways.map((t) => translateText(t, selectedLanguage).then((r) => r.translated_text)),
      ),
      translateText(quiz.audio_recap_script, selectedLanguage).then((r) => r.translated_text),
      Promise.all(
        quiz.questions.map(async (q) => {
          const [prompt, hint] = await Promise.all([
            translateText(q.prompt, selectedLanguage).then((r) => r.translated_text),
            translateText(q.hint, selectedLanguage).then((r) => r.translated_text),
          ])
          return { ...q, prompt, hint }
        }),
      ),
    ])
      .then(([takeaways, recap, questions]) => {
        if (!cancelled) {
          setTranslated({ takeaways, audio_recap_script: recap, questions })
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
  }, [selectedLanguage, originLang, quiz])

  const handleGrade = async (id: string, prompt: string, modelAnswer: string) => {
    const userAnswer = (answers[id] ?? '').trim()
    if (userAnswer.length < 3) return
    setGradingId(id)
    setError(null)
    try {
      const result = await gradeQuizAnswer(prompt, modelAnswer, userAnswer)
      setGrades((prev) => ({ ...prev, [id]: result }))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Grading failed')
    } finally {
      setGradingId(null)
    }
  }

  return (
    <div className="animate-reveal space-y-5 rounded-2xl border border-[#E4DDD0] bg-white p-6 shadow-xs">
      <div>
        <div className="flex items-center gap-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#2B5B4A]">
            Step 3 · Active Recall &amp; Commute Recap
          </p>
          {translating && (
            <span className="inline-flex items-center gap-1 text-xs text-[#C24E27]">
              <Loader2 className="h-3 w-3 animate-spin" />
              Translating…
            </span>
          )}
        </div>
        <h2 className="font-editorial text-xl text-[#181715]">Key Takeaways</h2>
      </div>

      {translateError && (
        <p className="rounded-lg bg-red-50 px-3.5 py-2 text-sm text-red-700">{translateError}</p>
      )}

      <ol className="space-y-2.5">
        {activeQuiz.takeaways.map((t, idx) => (
          <li
            key={idx}
            className="flex items-start gap-3 rounded-xl border border-[#DEC0B7]/70 bg-[#FCF2EB] p-3.5 text-[15px] leading-relaxed text-[#1F1B17]"
          >
            <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#396755] font-mono text-xs font-semibold text-white">
              {idx + 1}
            </span>
            <span>{t}</span>
          </li>
        ))}
      </ol>

      <AudioBriefPlayer
        script={activeQuiz.audio_recap_script}
        language={selectedLanguage}
        label="Chapter Audio Recap"
      />

      {error && (
        <p className="rounded-lg bg-red-50 px-3.5 py-2 text-sm text-red-700">{error}</p>
      )}

      <div className="space-y-4">
        <h3 className="font-editorial text-lg font-semibold text-[#181715]">
          2-Minute Feynman Check
        </h3>
        {activeQuiz.questions.map((q, idx) => {
          const grade = grades[q.id]
          return (
            <div key={q.id} className="rounded-xl border border-[#E4DDD0] bg-[#FAF8F4] p-4">
              <p className="text-[15px] font-medium text-[#181715]">
                Q{idx + 1}. {q.prompt}
              </p>
              <p className="mt-1 text-sm text-[#5C564D]">Hint: {q.hint}</p>
              <textarea
                rows={2}
                value={answers[q.id] ?? ''}
                onChange={(e) => setAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))}
                placeholder="Explain it in your own words…"
                className="mt-2.5 w-full rounded-lg border border-[#E4DDD0] bg-white p-3 text-sm focus:border-[#C24E27] focus:outline-none"
              />
              <div className="mt-2.5 flex items-center justify-end">
                <button
                  type="button"
                  onClick={() => void handleGrade(q.id, q.prompt, q.model_answer)}
                  disabled={gradingId === q.id || (answers[q.id] ?? '').trim().length < 3}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#181715] px-4 py-1.5 text-sm font-medium text-white hover:bg-[#332F2A] disabled:opacity-50"
                >
                  {gradingId === q.id && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  Check Recall
                </button>
              </div>

              {grade && (
                <div className="animate-reveal mt-3 rounded-lg border border-[#2B5B4A]/30 bg-white p-3.5 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-[#2B5B4A]">{grade.verdict}</span>
                    <span className="rounded-full bg-[#2B5B4A]/10 px-2.5 py-0.5 font-semibold text-[#2B5B4A]">
                      {grade.score}/100
                    </span>
                  </div>
                  <p className="mt-1.5 text-[#181715]">{grade.feedback}</p>
                  <p className="mt-1 text-[#5C564D]">
                    <strong>Watch for:</strong> {grade.missing_concept}
                  </p>
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
