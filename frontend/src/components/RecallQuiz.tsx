import { useState } from 'react'
import { CheckCircle2, Languages, Loader2 } from 'lucide-react'
import {
  gradeQuizAnswer,
  LANGUAGES,
  translateText,
  type LanguageCode,
  type QuizGenerateResponse,
  type QuizGradeResponse,
} from '../api'
import { AudioBriefPlayer } from './AudioBriefPlayer'

interface RecallQuizProps {
  quiz: QuizGenerateResponse
  language: LanguageCode
}

export function RecallQuiz({ quiz, language }: RecallQuizProps) {
  const [targetLang, setTargetLang] = useState<LanguageCode>(language)
  const [translated, setTranslated] = useState<QuizGenerateResponse | null>(null)
  const [translating, setTranslating] = useState(false)
  const [translateError, setTranslateError] = useState<string | null>(null)

  const [answers, setAnswers] = useState<Record<string, string>>({})
  const [grades, setGrades] = useState<Record<string, QuizGradeResponse>>({})
  const [gradingId, setGradingId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const activeQuiz = translated ?? quiz

  const handleTranslateQuiz = async (lang: LanguageCode) => {
    setTargetLang(lang)
    setTranslateError(null)
    if (lang === language) {
      setTranslated(null)
      return
    }
    setTranslating(true)
    try {
      const [takeaways, recap, questions] = await Promise.all([
        Promise.all(quiz.takeaways.map((t) => translateText(t, lang).then((r) => r.translated_text))),
        translateText(quiz.audio_recap_script, lang).then((r) => r.translated_text),
        Promise.all(
          quiz.questions.map(async (q) => {
            const [prompt, hint] = await Promise.all([
              translateText(q.prompt, lang).then((r) => r.translated_text),
              translateText(q.hint, lang).then((r) => r.translated_text),
            ])
            return { ...q, prompt, hint }
          }),
        ),
      ])
      setTranslated({ takeaways, audio_recap_script: recap, questions })
    } catch (err) {
      setTranslateError(err instanceof Error ? err.message : 'Translation failed')
    } finally {
      setTranslating(false)
    }
  }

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
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#2B5B4A]">
            Step 3 · Active Recall &amp; Commute Recap
          </p>
          <h2 className="font-editorial text-xl text-[#181715]">Key Takeaways</h2>
        </div>

        <div className="flex items-center gap-2 rounded-xl border border-[#E4DDD0] bg-[#FAF8F4] px-3 py-2">
          {translating ? (
            <Loader2 className="h-4 w-4 animate-spin text-[#C24E27]" />
          ) : (
            <Languages className="h-4 w-4 text-[#5C564D]" />
          )}
          <select
            aria-label="Translate quiz with Mayura"
            title="Switch takeaways, audio recap, and quiz questions to any Indian language"
            value={targetLang}
            onChange={(e) => void handleTranslateQuiz(e.target.value as LanguageCode)}
            className="bg-transparent text-sm font-medium text-[#181715] focus:outline-none"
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
        <p className="rounded-lg bg-red-50 px-3.5 py-2 text-sm text-red-700">{translateError}</p>
      )}

      <ul className="space-y-2">
        {activeQuiz.takeaways.map((t, idx) => (
          <li key={idx} className="flex items-start gap-2.5 text-[15px] leading-relaxed text-[#181715]">
            <CheckCircle2 className="mt-1 h-4 w-4 shrink-0 text-[#2B5B4A]" />
            <span>{t}</span>
          </li>
        ))}
      </ul>

      <AudioBriefPlayer
        script={activeQuiz.audio_recap_script}
        language={targetLang}
        label="Chapter Audio Recap (Sarvam's latest TTS model)"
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
              <div className="mt-2.5 flex items-center justify-between gap-2">
                <span className="text-xs text-[#5C564D]">Graded by Sarvam 105B</span>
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
