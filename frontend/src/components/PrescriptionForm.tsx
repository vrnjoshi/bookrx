import { Loader2, Sparkles } from 'lucide-react'
import { LANGUAGES, type LanguageCode, type PrescriptionRequest } from '../api'

interface PrescriptionFormProps {
  value: PrescriptionRequest
  onChange: (next: PrescriptionRequest) => void
  onSubmit: () => void
  loading: boolean
}

const BLOCKER_CHIPS = [
  'Tired eyes after screens',
  'Phone doomscrolling at night',
  'Dense non-fiction drop-off',
  'No quiet time at home',
]

const POCKET_CHIPS = [
  '15 min morning chai',
  '30 min metro/bus commute',
  '15 min before bed',
  '20 min evening walk',
]

const BUDGET_CHIPS = [
  'Free / Libby library borrow',
  'Under ₹500/mo · Audiobook',
  'Kindle / e-book sync',
  'Physical paperback',
]

const MOOD_CHIPS = [
  'Habits & psychology',
  'Calm reflective essays',
  'Gripping non-fiction',
  'Fiction page-turner',
]

function ChipRow({
  options,
  selected,
  onPick,
}: {
  options: string[]
  selected: string
  onPick: (val: string) => void
}) {
  return (
    <div className="mb-1.5 flex flex-wrap gap-1.5">
      {options.map((opt) => {
        const active = selected === opt
        return (
          <button
            key={opt}
            type="button"
            onClick={() => onPick(opt)}
            className={`rounded-full border px-2.5 py-0.5 text-[11px] transition ${
              active
                ? 'border-[#C85A32] bg-[#C85A32] font-medium text-white'
                : 'border-[#E6DFD1] bg-[#FBF9F4] text-[#665F55] hover:border-[#C85A32]/60 hover:text-[#1F1D1A]'
            }`}
          >
            {opt}
          </button>
        )
      })}
    </div>
  )
}

export function PrescriptionForm({ value, onChange, onSubmit, loading }: PrescriptionFormProps) {
  const update = <K extends keyof PrescriptionRequest>(key: K, val: PrescriptionRequest[K]) =>
    onChange({ ...value, [key]: val })

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        onSubmit()
      }}
      className="rounded-2xl border border-[#E6DFD1] bg-white p-6 shadow-xs"
    >
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#C85A32]">
            Step 1 · Tap to pick (or type)
          </p>
          <h2 className="font-editorial text-xl text-[#1F1D1A]">Get your Reading Prescription</h2>
        </div>
        <select
          data-tour="language"
          aria-label="Output language"
          title="Pick the language for your reading prescription and audio brief"
          value={value.language}
          onChange={(e) => update('language', e.target.value as LanguageCode)}
          className="rounded-lg border border-[#E6DFD1] bg-[#FBF9F4] px-3 py-1.5 text-sm text-[#1F1D1A] focus:border-[#C85A32] focus:outline-none"
        >
          {LANGUAGES.map((l) => (
            <option key={l.code} value={l.code}>
              {l.label}
            </option>
          ))}
        </select>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div className="block">
          <span className="mb-1.5 block text-xs font-semibold text-[#1F1D1A]">
            What stops you from reading?
          </span>
          <ChipRow
            options={BLOCKER_CHIPS}
            selected={value.blocker}
            onPick={(v) => update('blocker', v)}
          />
          <input
            required
            aria-label="Biggest reading blocker"
            value={value.blocker}
            onChange={(e) => update('blocker', e.target.value)}
            placeholder="Or type your own…"
            className="w-full rounded-lg border border-[#E6DFD1] bg-[#FBF9F4] px-3 py-2 text-sm focus:border-[#C85A32] focus:outline-none"
          />
        </div>

        <div className="block">
          <span className="mb-1.5 block text-xs font-semibold text-[#1F1D1A]">
            Best daily time pocket
          </span>
          <ChipRow
            options={POCKET_CHIPS}
            selected={value.daily_pocket}
            onPick={(v) => update('daily_pocket', v)}
          />
          <input
            required
            aria-label="Daily time pocket"
            value={value.daily_pocket}
            onChange={(e) => update('daily_pocket', e.target.value)}
            placeholder="Or type your own…"
            className="w-full rounded-lg border border-[#E6DFD1] bg-[#FBF9F4] px-3 py-2 text-sm focus:border-[#C85A32] focus:outline-none"
          />
        </div>

        <div className="block">
          <span className="mb-1.5 block text-xs font-semibold text-[#1F1D1A]">
            Budget &amp; format
          </span>
          <ChipRow
            options={BUDGET_CHIPS}
            selected={value.budget_format}
            onPick={(v) => update('budget_format', v)}
          />
          <input
            required
            aria-label="Budget and format preference"
            value={value.budget_format}
            onChange={(e) => update('budget_format', e.target.value)}
            placeholder="Or type your own…"
            className="w-full rounded-lg border border-[#E6DFD1] bg-[#FBF9F4] px-3 py-2 text-sm focus:border-[#C85A32] focus:outline-none"
          />
        </div>

        <div className="block">
          <span className="mb-1.5 block text-xs font-semibold text-[#1F1D1A]">
            What are you in the mood for?
          </span>
          <ChipRow
            options={MOOD_CHIPS}
            selected={value.goal_mood}
            onPick={(v) => update('goal_mood', v)}
          />
          <input
            required
            aria-label="Current goal or mood"
            value={value.goal_mood}
            onChange={(e) => update('goal_mood', e.target.value)}
            placeholder="Or type your own…"
            className="w-full rounded-lg border border-[#E6DFD1] bg-[#FBF9F4] px-3 py-2 text-sm focus:border-[#C85A32] focus:outline-none"
          />
        </div>
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-2">
        <span className="text-[11px] text-[#665F55]">
          Takes ~3 seconds · powered by Sarvam 105B
        </span>
        <button
          data-tour="prescribe-btn"
          type="submit"
          disabled={loading}
          title="Uses Sarvam 105B to match 2 books, pick your best platform, and write an audio brief"
          className="inline-flex items-center gap-2 rounded-xl bg-[#C85A32] px-5 py-2.5 text-sm font-medium text-white transition hover:bg-[#A64422] disabled:opacity-60"
        >
          {loading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Sparkles className="h-4 w-4" />
          )}
          {loading ? 'Building plan…' : 'Build My Reading Plan'}
        </button>
      </div>
    </form>
  )
}
