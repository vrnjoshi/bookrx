import { useEffect, useState } from 'react'
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  FileQuestion,
  HelpCircle,
  Languages,
  Sparkles,
  Volume2,
} from 'lucide-react'
import {
  createPrescription,
  generateQuiz,
  getHealth,
  LANGUAGES,
  type HealthResponse,
  type LanguageCode,
  type PrescriptionRequest,
  type PrescriptionResponse,
  type QuizGenerateResponse,
} from './api'
import { DEMO_PRESETS, type DemoPreset } from './demoPresets'
import { GitaFooter } from './components/GitaFooter'
import { PageUploader } from './components/PageUploader'
import { PrescriptionCard } from './components/PrescriptionCard'
import { PrescriptionForm } from './components/PrescriptionForm'
import { ProductTour, type TourStep } from './components/ProductTour'
import { RecallQuiz } from './components/RecallQuiz'

const LOCAL_APP_NAMES: Record<LanguageCode, string> = {
  'en-IN': 'BookRx',
  'hi-IN': 'पुस्तकRx',
  'mr-IN': 'पुस्तकRx',
  'bn-IN': 'বইRx',
  'ta-IN': 'புத்தகம்Rx',
  'te-IN': 'పుస్తకంRx',
  'gu-IN': 'પુસ્તકRx',
  'kn-IN': 'ಪುಸ್ತಕRx',
  'ml-IN': 'പുസ്തകംRx',
  'pa-IN': 'ਪੁਸਤਕRx',
  'od-IN': 'ପୁସ୍ତକRx',
}

function BrandMark() {
  return (
    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#C24E27] to-[#9A3818] text-[#FAF3E6] shadow-xs ring-1 ring-[#E8B86D]/40">
      <svg viewBox="0 0 32 32" className="h-6 w-6" fill="none" aria-hidden="true">
        {/* Subtle lotus petal rising behind an open book */}
        <path
          d="M16 4.5C13.8 7.6 13.8 10.6 16 12.6C18.2 10.6 18.2 7.6 16 4.5Z"
          fill="#F4C97A"
        />
        <path
          d="M16 13.5C12.2 11.4 8.2 11.6 5.5 13.1V24.2C8.2 22.8 12.2 22.7 16 24.8C19.8 22.7 23.8 22.8 26.5 24.2V13.1C23.8 11.6 19.8 11.4 16 13.5Z"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinejoin="round"
        />
        <path d="M16 13.5V24.8" stroke="currentColor" strokeWidth="1.6" />
      </svg>
    </div>
  )
}

const EMPTY_PROFILE: PrescriptionRequest = {
  blocker: '',
  daily_pocket: '',
  budget_format: '',
  goal_mood: '',
  language: 'en-IN',
}

const TOUR_KEY = 'bookrx_tour_done_v1'

const TOUR_STEPS: TourStep[] = [
  {
    target: 'presets',
    badge: 'Step 1 of 5',
    title: 'Start with a 1-Click Preset',
    body: 'New here? Tap Metro Commuter or Night Doomscroller to auto-fill a reader profile and sample book excerpt.',
  },
  {
    target: 'prescribe-btn',
    badge: 'Step 2 of 5',
    title: 'Build your Reading Plan',
    body: 'Sarvam 105B recommends 2 books, picks the single best platform (Libby, Audible, Kindle…), and creates a spoken brief.',
  },
  {
    target: 'upload-btn',
    badge: 'Step 3 of 5',
    title: 'Drop a PDF or book photo',
    body: 'Upload a PDF or photo of a physical page—even with margin notes—and Sarvam Vision extracts the text automatically.',
  },
  {
    target: 'extract-btn',
    badge: 'Step 4 of 5',
    title: 'Turn reading into memory',
    body: "Creates 3 crisp takeaways, an audio recap powered by Sarvam's latest TTS model, and a 2-minute recall quiz.",
  },
  {
    target: 'language',
    badge: 'Step 5 of 5',
    title: 'Switch output language anytime',
    body: 'Controls the language of generated prescriptions, takeaways, quizzes, and audio across English and 10 Indian languages (UI labels stay in English).',
  },
]

export default function App() {
  const [health, setHealth] = useState<HealthResponse | null>(null)
  const [tourOpen, setTourOpen] = useState<boolean>(() => {
    try {
      return localStorage.getItem(TOUR_KEY) !== 'true'
    } catch {
      return true
    }
  })
  const [profile, setProfile] = useState<PrescriptionRequest>(EMPTY_PROFILE)
  const [activePresetId, setActivePresetId] = useState<string | null>(null)
  const [prescription, setPrescription] = useState<PrescriptionResponse | null>(null)
  const [rxLoading, setRxLoading] = useState(false)
  const [rxError, setRxError] = useState<string | null>(null)

  const [bookTitle, setBookTitle] = useState('')
  const [excerpt, setExcerpt] = useState('')
  const [quiz, setQuiz] = useState<QuizGenerateResponse | null>(null)
  const [quizLoading, setQuizLoading] = useState(false)
  const [quizError, setQuizError] = useState<string | null>(null)

  useEffect(() => {
    getHealth()
      .then(setHealth)
      .catch(() => setHealth(null))
  }, [])

  const applyPreset = (preset: DemoPreset) => {
    setActivePresetId(preset.id)
    setProfile(preset.profile)
    setBookTitle(preset.sampleTitle)
    setExcerpt(preset.sampleExcerpt)
    setPrescription(null)
    setQuiz(null)
    setRxError(null)
    setQuizError(null)
  }

  const handleProfileChange = (next: PrescriptionRequest) => {
    setActivePresetId(null)
    setProfile(next)
  }

  const handleGlobalLanguage = (lang: LanguageCode) => {
    setProfile((prev) => ({ ...prev, language: lang }))
  }

  const handlePrescribe = async () => {
    setRxLoading(true)
    setRxError(null)
    try {
      const res = await createPrescription(profile)
      setPrescription(res)
    } catch (err) {
      setRxError(err instanceof Error ? err.message : 'Failed to create prescription')
    } finally {
      setRxLoading(false)
    }
  }

  const handleGenerateQuiz = async () => {
    setQuizLoading(true)
    setQuizError(null)
    try {
      const res = await generateQuiz(excerpt, bookTitle || 'Uploaded Excerpt', profile.language)
      setQuiz(res)
    } catch (err) {
      setQuizError(err instanceof Error ? err.message : 'Failed to generate quiz')
    } finally {
      setQuizLoading(false)
    }
  }

  const closeTour = () => {
    setTourOpen(false)
    try {
      localStorage.setItem(TOUR_KEY, 'true')
    } catch {
      // ignore storage errors
    }
  }

  const hasResults = Boolean(prescription || quiz || rxError || quizError)

  return (
    <div className="min-h-screen bg-[#F5F3EE] text-[#181715]">
      <ProductTour open={tourOpen} steps={TOUR_STEPS} onClose={closeTour} />

      <header className="sticky top-0 z-30 border-b border-[#E4DDD0] bg-[#FAF8F4]/95 backdrop-blur">
        <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <BrandMark />
            <div>
              <h1 className="font-editorial text-xl font-semibold leading-tight text-[#181715] sm:text-2xl">
                {LOCAL_APP_NAMES[profile.language]}
              </h1>
              <p className="text-xs text-[#5C564D] sm:text-[13px]">
                Read more &amp; remember what sticks
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {health && (
              <div
                title="Connected Sarvam AI models used by this app"
                className="hidden items-center gap-2 rounded-full border border-[#E4DDD0] bg-white px-3.5 py-1.5 text-xs font-medium text-[#5C564D] md:flex"
              >
                <span
                  className={`h-2 w-2 rounded-full ${
                    health.api_key_configured ? 'bg-[#2B5B4A]' : 'bg-amber-500'
                  }`}
                />
                <span>{health.models.chat} · Sarvam&apos;s latest TTS model</span>
              </div>
            )}

            <div
              title="Sets the language of AI-generated prescriptions, takeaways, quizzes, and audio (UI labels stay in English)"
              className="flex items-center gap-1.5 rounded-full border border-[#E4DDD0] bg-white px-3 py-1.5"
            >
              <Languages className="h-3.5 w-3.5 text-[#C24E27]" />
              <span className="hidden text-xs text-[#5C564D] lg:inline">Output:</span>
              <select
                data-tour="language"
                aria-label="Output language for results and audio"
                value={profile.language}
                onChange={(e) => handleGlobalLanguage(e.target.value as LanguageCode)}
                className="bg-transparent text-xs font-semibold text-[#181715] focus:outline-none sm:text-[13px]"
              >
                {LANGUAGES.map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.label}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={() => setTourOpen(true)}
              title="Replay the interactive step-by-step product tour"
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-[#E4DDD0] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#181715] transition hover:border-[#C24E27] sm:text-[13px]"
            >
              <HelpCircle className="h-4 w-4 text-[#C24E27]" />
              <span className="hidden sm:inline">Start tour</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1440px] px-4 py-5 sm:px-6 lg:px-8 lg:py-7">
        {health && !health.api_key_configured && (
          <div className="mb-5 flex items-center gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>
              Add your <code>SARVAM_API_KEY</code> to <code>.env</code> and restart the FastAPI
              backend to enable live Sarvam API calls.
            </span>
          </div>
        )}

        {/* Top quick-demo bar + crisp mobile-safe 3-step indicator */}
        <div className="mb-6 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <section
            data-tour="presets"
            className="flex flex-wrap items-center gap-2 rounded-2xl border border-[#E4DDD0] bg-white px-4 py-3 shadow-xs"
          >
            <div className="mr-1 flex items-center gap-1.5 text-sm font-semibold text-[#181715]">
              <Sparkles className="h-4 w-4 text-[#C24E27]" />
              <span>Try demo:</span>
            </div>
            {DEMO_PRESETS.map((preset) => {
              const isActive = activePresetId === preset.id
              return (
                <button
                  key={preset.id}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => applyPreset(preset)}
                  className={`min-h-[36px] rounded-lg border px-3 py-1.5 text-xs font-semibold transition sm:text-sm ${
                    isActive
                      ? 'border-[#C24E27] bg-[#C24E27] text-white shadow-xs'
                      : 'border-[#E4DDD0] bg-[#FAF8F4] text-[#181715] hover:border-[#C24E27] hover:bg-[#C24E27]/5'
                  }`}
                >
                  {preset.label}
                </button>
              )
            })}
          </section>

          <nav aria-label="Progress" className="grid grid-cols-3 gap-2">
            {[
              { id: 'step-1', num: 1, label: 'Plan', done: Boolean(prescription) },
              { id: 'step-2', num: 2, label: 'Excerpt', done: excerpt.trim().length >= 30 },
              { id: 'step-3', num: 3, label: 'Quiz', done: Boolean(quiz) },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() =>
                  document
                    .getElementById(item.id)
                    ?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                }
                className={`flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition sm:px-4 sm:text-sm ${
                  item.done
                    ? 'border-[#2B5B4A]/40 bg-[#2B5B4A]/10 text-[#2B5B4A]'
                    : 'border-[#E4DDD0] bg-white text-[#5C564D] hover:border-[#C24E27]/50 hover:text-[#181715]'
                }`}
              >
                {item.done ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                ) : (
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#EFE9DC] text-xs font-bold text-[#181715]">
                    {item.num}
                  </span>
                )}
                <span>{item.label}</span>
              </button>
            ))}
          </nav>
        </div>

        {/* Full-width 2-column desktop workspace, clean single-column on mobile */}
        <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
          {/* Left column: Inputs (Steps 1 & 2) */}
          <div className="space-y-6 lg:col-span-5">
            <div id="step-1" className="scroll-mt-24">
              <PrescriptionForm
                value={profile}
                onChange={handleProfileChange}
                onSubmit={() => void handlePrescribe()}
                loading={rxLoading}
              />
            </div>

            <div id="step-2" className="scroll-mt-24">
              <PageUploader
                language={profile.language}
                excerpt={excerpt}
                bookTitle={bookTitle}
                onExcerptChange={setExcerpt}
                onBookTitleChange={setBookTitle}
                onLoadSample={() => {
                  const p = DEMO_PRESETS[0]
                  setBookTitle(p.sampleTitle)
                  setExcerpt(p.sampleExcerpt)
                  setQuiz(null)
                  setQuizError(null)
                }}
                onGenerateQuiz={() => void handleGenerateQuiz()}
                quizLoading={quizLoading}
              />
            </div>
          </div>

          {/* Right column: Live Results Stage */}
          <div id="step-3" className="scroll-mt-24 space-y-6 lg:sticky lg:top-20 lg:col-span-7">
            {rxError && (
              <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                {rxError}
              </div>
            )}

            {quizError && (
              <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                {quizError}
              </div>
            )}

            {prescription && (
              <PrescriptionCard
                key={`${prescription.language}-${prescription.diagnosis_summary.slice(0, 24)}`}
                data={prescription}
                selectedLanguage={profile.language}
              />
            )}

            {quiz && (
              <RecallQuiz
                key={quiz.audio_recap_script.slice(0, 24)}
                quiz={quiz}
                sourceLanguage={profile.language}
                selectedLanguage={profile.language}
              />
            )}

            {!hasResults && (
              <div className="rounded-2xl border border-[#DEC0B7]/80 bg-white p-8 shadow-xs">
                <div className="flex flex-col items-center py-6 text-center">
                  <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#FCDCD2]/70 text-[#B84A24]">
                    <BookOpen className="h-7 w-7" />
                  </div>
                  <h2 className="font-editorial mt-4 text-3xl font-semibold text-[#1F1B17]">
                    Your reading workspace
                  </h2>
                  <p className="mt-2 max-w-md text-[15px] leading-relaxed text-[#57423B]">
                    Tap a quick demo preset or pick chips on the left to generate your personalized
                    books, best platform match, audio brief, and recall quiz right here.
                  </p>
                </div>

                <div className="mt-6 grid gap-3 border-t border-[#F0E6E0] pt-6 sm:grid-cols-3">
                  <div className="rounded-xl border border-[#DEC0B7]/70 bg-[#FCF2EB] p-4">
                    <BookOpen className="h-5 w-5 text-[#B84A24]" />
                    <h3 className="mt-2 text-sm font-semibold text-[#1F1B17]">2 Matched Books</h3>
                    <p className="mt-1 text-xs leading-relaxed text-[#57423B]">
                      Tailored to your blocker, daily pocket, and budget.
                    </p>
                  </div>
                  <div className="rounded-xl border border-[#DEC0B7]/70 bg-[#FCF2EB] p-4">
                    <Volume2 className="h-5 w-5 text-[#B84A24]" />
                    <h3 className="mt-2 text-sm font-semibold text-[#1F1B17]">Audio Brief</h3>
                    <p className="mt-1 text-xs leading-relaxed text-[#57423B]">
                      Spoken summary in your selected output language.
                    </p>
                  </div>
                  <div className="rounded-xl border border-[#DEC0B7]/70 bg-[#FCF2EB] p-4">
                    <FileQuestion className="h-5 w-5 text-[#396755]" />
                    <h3 className="mt-2 text-sm font-semibold text-[#1F1B17]">
                      3 Takeaways &amp; Quiz
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-[#57423B]">
                      Active recall from any printed or handwritten page.
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </main>

      <GitaFooter />
    </div>
  )
}
