import { useEffect, useState } from 'react'
import { AlertCircle, BookMarked, CheckCircle2, HelpCircle, Sparkles } from 'lucide-react'
import {
  createPrescription,
  generateQuiz,
  getHealth,
  type HealthResponse,
  type PrescriptionRequest,
  type PrescriptionResponse,
  type QuizGenerateResponse,
} from './api'
import { DEMO_PRESETS, type DemoPreset } from './demoPresets'
import { PageUploader } from './components/PageUploader'
import { PrescriptionCard } from './components/PrescriptionCard'
import { PrescriptionForm } from './components/PrescriptionForm'
import { ProductTour, type TourStep } from './components/ProductTour'
import { RecallQuiz } from './components/RecallQuiz'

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
    body: 'New here? Click Metro Commuter or Night Doomscroller to auto-fill a realistic reader profile and sample book excerpt.',
  },
  {
    target: 'language',
    badge: 'Step 2 of 5',
    title: 'Pick your language',
    body: 'Choose English (India) or any of 10 Indic languages like Hindi, Marathi, or Tamil. Your prescription and audio recap will follow this language.',
  },
  {
    target: 'prescribe-btn',
    badge: 'Step 3 of 5',
    title: 'Generate your Reading Prescription',
    body: 'Sarvam 105B recommends 2 books tailored to your schedule, picks the single best platform (Libby, Audible, Kindle…), and creates a spoken brief.',
  },
  {
    target: 'upload-btn',
    badge: 'Step 4 of 5',
    title: 'Upload a book page or PDF',
    body: 'Snap a photo of a physical page—even with underlines or margin notes—and Sarvam Vision extracts the clean text automatically.',
  },
  {
    target: 'extract-btn',
    badge: 'Step 5 of 5',
    title: 'Turn reading into memory',
    body: "Click here to get 3 crisp key takeaways, an audio recap powered by Sarvam's latest TTS model, and a 2-minute recall quiz graded in plain English.",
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
    setProfile(preset.profile)
    setBookTitle(preset.sampleTitle)
    setExcerpt(preset.sampleExcerpt)
    setPrescription(null)
    setQuiz(null)
    setRxError(null)
    setQuizError(null)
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

  return (
    <div className="min-h-screen bg-[#F8F5EE]">
      <ProductTour open={tourOpen} steps={TOUR_STEPS} onClose={closeTour} />

      <header className="border-b border-[#E6DFD1] bg-[#FBF9F4]/90 backdrop-blur">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#C85A32] text-white">
              <BookMarked className="h-5 w-5" />
            </div>
            <div>
              <h1 className="font-editorial text-xl font-semibold leading-none text-[#1F1D1A]">
                BookRx
              </h1>
              <p className="mt-0.5 text-[11px] text-[#665F55]">
                Read more books &amp; remember what sticks · Sarvam AI
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setTourOpen(true)}
              title="Replay the interactive step-by-step product tour"
              className="inline-flex items-center gap-1 rounded-full border border-[#E6DFD1] bg-white px-3 py-1 text-[11px] font-medium text-[#1F1D1A] transition hover:border-[#C85A32]"
            >
              <HelpCircle className="h-3.5 w-3.5 text-[#C85A32]" />
              <span>Start tour</span>
            </button>
            {health && (
              <div
                title="Connected Sarvam AI models used by this app"
                className="hidden items-center gap-1.5 rounded-full border border-[#E6DFD1] bg-white px-3 py-1 text-[11px] text-[#665F55] sm:flex"
              >
                <span
                  className={`h-2 w-2 rounded-full ${
                    health.api_key_configured ? 'bg-[#3D6B59]' : 'bg-amber-500'
                  }`}
                />
                <span>
                  {health.models.chat} · Sarvam&apos;s latest TTS model
                </span>
              </div>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-4xl space-y-6 px-5 py-8">
        {health && !health.api_key_configured && (
          <div className="flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>
              Add your <code>SARVAM_API_KEY</code> to <code>.env</code> and restart the FastAPI
              backend to enable live Sarvam API calls.
            </span>
          </div>
        )}

        <section
          data-tour="presets"
          title="Load a sample reader profile and excerpt so you can try the entire app in one click"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E6DFD1] bg-[#EFE9DC]/60 px-5 py-3.5"
        >
          <div className="flex items-center gap-2 text-xs font-medium text-[#1F1D1A]">
            <Sparkles className="h-4 w-4 text-[#C85A32]" />
            <span>Quick demo (no typing needed):</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {DEMO_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => applyPreset(preset)}
                title={`Pre-fills Step 1 and Step 2 with the "${preset.label}" sample profile`}
                className="rounded-lg border border-[#E6DFD1] bg-white px-3 py-1.5 text-xs font-medium text-[#1F1D1A] transition hover:border-[#C85A32]"
              >
                {preset.label}{' '}
                <span className="font-normal text-[#665F55]">· {preset.subtitle}</span>
              </button>
            ))}
          </div>
        </section>

        {/* Visual 3-step progress bar */}
        <nav aria-label="Progress" className="grid grid-cols-3 gap-2">
          {[
            { id: 'step-1', num: 1, label: 'Your Plan', done: Boolean(prescription) },
            { id: 'step-2', num: 2, label: 'Add Excerpt', done: excerpt.trim().length >= 30 },
            { id: 'step-3', num: 3, label: 'Listen & Quiz', done: Boolean(quiz) },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() =>
                document.getElementById(item.id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
              }
              className={`flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium transition ${
                item.done
                  ? 'border-[#3D6B59]/40 bg-[#3D6B59]/10 text-[#3D6B59]'
                  : 'border-[#E6DFD1] bg-white text-[#665F55] hover:border-[#C85A32]/50 hover:text-[#1F1D1A]'
              }`}
            >
              {item.done ? (
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
              ) : (
                <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#EFE9DC] text-[10px] font-semibold text-[#1F1D1A]">
                  {item.num}
                </span>
              )}
              <span className="truncate">{item.label}</span>
            </button>
          ))}
        </nav>

        <div id="step-1" className="scroll-mt-4">
          <PrescriptionForm
            value={profile}
            onChange={setProfile}
            onSubmit={() => void handlePrescribe()}
            loading={rxLoading}
          />
        </div>

        {rxError && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
            {rxError}
          </div>
        )}

        {prescription && (
          <PrescriptionCard
            key={`${prescription.language}-${prescription.diagnosis_summary.slice(0, 24)}`}
            data={prescription}
          />
        )}

        <div id="step-2" className="scroll-mt-4">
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

        {quizError && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
            {quizError}
          </div>
        )}

        <div id="step-3" className="scroll-mt-4">
          {quiz && <RecallQuiz quiz={quiz} language={profile.language} />}
        </div>
      </main>
    </div>
  )
}
