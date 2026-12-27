export type LanguageCode =
  | 'en-IN'
  | 'hi-IN'
  | 'bn-IN'
  | 'ta-IN'
  | 'te-IN'
  | 'gu-IN'
  | 'kn-IN'
  | 'ml-IN'
  | 'mr-IN'
  | 'pa-IN'
  | 'od-IN'

export const LANGUAGES: { code: LanguageCode; label: string }[] = [
  { code: 'en-IN', label: 'English (India)' },
  { code: 'hi-IN', label: 'Hindi' },
  { code: 'mr-IN', label: 'Marathi' },
  { code: 'ta-IN', label: 'Tamil' },
  { code: 'te-IN', label: 'Telugu' },
  { code: 'bn-IN', label: 'Bengali' },
  { code: 'gu-IN', label: 'Gujarati' },
  { code: 'kn-IN', label: 'Kannada' },
  { code: 'ml-IN', label: 'Malayalam' },
  { code: 'pa-IN', label: 'Punjabi' },
  { code: 'od-IN', label: 'Odia' },
]

export interface PrescriptionRequest {
  blocker: string
  daily_pocket: string
  budget_format: string
  goal_mood: string
  language: LanguageCode
}

export interface BookMatch {
  title: string
  author: string
  why_it_fits: string
  dosage: string
  habit_trigger: string
}

export interface PlatformRecommendation {
  platform_name: string
  format: string
  rationale: string
  trade_off: string
  retention_cue: string
}

export interface PrescriptionResponse {
  diagnosis_summary: string
  books: BookMatch[]
  best_platform: PlatformRecommendation
  audio_brief_script: string
  language: LanguageCode
}

export interface RecallQuestion {
  id: string
  prompt: string
  hint: string
  model_answer: string
}

export interface QuizGenerateResponse {
  takeaways: string[]
  questions: RecallQuestion[]
  audio_recap_script: string
}

export interface QuizGradeResponse {
  score: number
  verdict: string
  feedback: string
  missing_concept: string
}

export interface HealthResponse {
  status: string
  api_key_configured: boolean
  models: { chat: string; tts: string; translate: string }
}

const API_BASE = (import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/$/, '')

async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, init)
  if (!res.ok) {
    let detail = `Request failed (${res.status})`
    try {
      const err = (await res.json()) as {
        detail?: string | Array<{ msg?: string; loc?: Array<string | number> }>
      }
      if (typeof err.detail === 'string') {
        detail = err.detail
      } else if (Array.isArray(err.detail) && err.detail.length > 0) {
        detail = err.detail
          .map((item) => {
            const field = item.loc?.slice(1).join('.')
            return field ? `${field}: ${item.msg ?? 'invalid'}` : item.msg ?? 'Invalid input'
          })
          .join(' · ')
      }
    } catch {
      // Keep default message
    }
    throw new Error(detail)
  }
  return (await res.json()) as T
}

export const getHealth = () => apiFetch<HealthResponse>('/api/health')

export const createPrescription = (body: PrescriptionRequest) =>
  apiFetch<PrescriptionResponse>('/api/prescribe', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })

export async function uploadDocumentForParse(
  file: File,
  language: LanguageCode,
  docContentType: 'printed' | 'handwritten' | 'mixed',
): Promise<{ job_id: string; status: string }> {
  const form = new FormData()
  form.append('file', file)
  form.append('language', language)
  form.append('doc_content_type', docContentType)
  return apiFetch('/api/parse', { method: 'POST', body: form })
}

export const pollParseJob = (jobId: string) =>
  apiFetch<{ job_id: string; status: string; extracted_text: string | null; error: string | null }>(
    `/api/parse/${encodeURIComponent(jobId)}`,
  )

export const generateQuiz = (source_text: string, book_title: string, language: LanguageCode) =>
  apiFetch<QuizGenerateResponse>('/api/quiz/generate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ source_text, book_title, language }),
  })

export const gradeQuizAnswer = (question: string, model_answer: string, user_answer: string) =>
  apiFetch<QuizGradeResponse>('/api/quiz/grade', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ question, model_answer, user_answer }),
  })

const translateCache = new Map<
  string,
  { translated_text: string; source_language_code: string; target_language_code: LanguageCode }
>()
const ttsCache = new Map<
  string,
  { audio_base64: string; model: string; speaker: string; language_code: LanguageCode }
>()

export const translateText = async (text: string, target_language_code: LanguageCode) => {
  const key = `${target_language_code}::${text}`
  const hit = translateCache.get(key)
  if (hit) return hit
  const res = await apiFetch<{
    translated_text: string
    source_language_code: string
    target_language_code: LanguageCode
  }>('/api/translate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      text,
      source_language_code: 'auto',
      target_language_code,
      mode: 'modern-colloquial',
    }),
  })
  translateCache.set(key, res)
  return res
}

export const synthesizeTTS = async (
  text: string,
  target_language_code: LanguageCode,
  pace = 1.0,
) => {
  const key = `${target_language_code}::${pace.toFixed(2)}::${text}`
  const hit = ttsCache.get(key)
  if (hit) return hit
  const res = await apiFetch<{
    audio_base64: string
    model: string
    speaker: string
    language_code: LanguageCode
  }>('/api/tts', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text, target_language_code, pace }),
  })
  ttsCache.set(key, res)
  return res
}
