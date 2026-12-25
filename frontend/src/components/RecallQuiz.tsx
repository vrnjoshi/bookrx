import { useState } from 'react'
import { CheckCircle2, Loader2 } from 'lucide-react'
import {
  gradeQuizAnswer,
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
  const [answers, setAnswers] = useState<Record<string, string>>({})
  const [grades, setGrades] = useState<Record<string, QuizGradeResponse>>({})
  const [gradingId, setGradingId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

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
    <div className="space-y-5 rounded-2xl border border-[#E6DFD1] bg-white p-6 shadow-xs">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-[#3D6B59]">
          Step 3 · Active Recall &amp; Commute Recap
        </p>
        <h2 className="font-editorial text-xl text-[#1F1D1A]">Key Takeaways</h2>
        <ul className="mt-2.5 space-y-1.5">
          {quiz.takeaways.map((t, idx) => (
            <li key={idx} className="flex items-start gap-2 text-sm text-[#1F1D1A]">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#3D6B59]" />
              <span>{t}</span>
            </li>
          ))}
        </ul>
      </div>

      <AudioBriefPlayer
        script={quiz.audio_recap_script}
        language={language}
        label="Chapter Audio Recap (Sarvam's latest TTS model)"
      />

      {error && (
        <p className="rounded-lg bg-red-50 px-3 py-1.5 text-xs text-red-700">{error}</p>
      )}

      <div className="space-y-4">
        <h3 className="font-editorial text-lg text-[#1F1D1A]">2-Minute Feynman Check</h3>
        {quiz.questions.map((q, idx) => {
          const grade = grades[q.id]
          return (
            <div key={q.id} className="rounded-xl border border-[#E6DFD1] bg-[#FBF9F4] p-4">
              <p className="text-sm font-medium text-[#1F1D1A]">
                Q{idx + 1}. {q.prompt}
              </p>
              <p className="mt-1 text-xs text-[#665F55]">Hint: {q.hint}</p>
              <textarea
                rows={2}
                value={answers[q.id] ?? ''}
                onChange={(e) => setAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))}
                placeholder="Explain it in your own words…"
                className="mt-2.5 w-full rounded-lg border border-[#E6DFD1] bg-white p-2.5 text-sm focus:border-[#C85A32] focus:outline-none"
              />
              <div className="mt-2 flex items-center justify-between gap-2">
                <span className="text-[11px] text-[#665F55]">Graded by Sarvam 105B</span>
                <button
                  type="button"
                  onClick={() => void handleGrade(q.id, q.prompt, q.model_answer)}
                  disabled={gradingId === q.id || (answers[q.id] ?? '').trim().length < 3}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#1F1D1A] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#3A352F] disabled:opacity-50"
                >
                  {gradingId === q.id && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  Check Recall
                </button>
              </div>

              {grade && (
                <div className="mt-3 rounded-lg border border-[#3D6B59]/30 bg-white p-3 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-[#3D6B59]">{grade.verdict}</span>
                    <span className="rounded-full bg-[#3D6B59]/10 px-2 py-0.5 font-semibold text-[#3D6B59]">
                      {grade.score}/100
                    </span>
                  </div>
                  <p className="mt-1 text-[#1F1D1A]">{grade.feedback}</p>
                  <p className="mt-1 text-[#665F55]">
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
