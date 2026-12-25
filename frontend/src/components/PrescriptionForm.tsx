import { Loader2, Sparkles } from 'lucide-react'
import { LANGUAGES, type LanguageCode, type PrescriptionRequest } from '../api'

interface PrescriptionFormProps {
  value: PrescriptionRequest
  onChange: (next: PrescriptionRequest) => void
  onSubmit: () => void
  loading: boolean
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
      <div className="mb-4 flex items-center justify-between gap-2">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#C85A32]">
            Step 1 · 60-Second Diagnostic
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

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block">
          <span className="mb-1 block text-xs font-medium text-[#665F55]">
            Biggest reading blocker
          </span>
          <input
            required
            value={value.blocker}
            onChange={(e) => update('blocker', e.target.value)}
            placeholder="e.g., Tired eyes after screen work, night doomscrolling"
            className="w-full rounded-lg border border-[#E6DFD1] bg-[#FBF9F4] px-3 py-2 text-sm focus:border-[#C85A32] focus:outline-none"
          />
        </label>

        <label className="block">
          <span className="mb-1 block text-xs font-medium text-[#665F55]">Daily time pocket</span>
          <input
            required
            value={value.daily_pocket}
            onChange={(e) => update('daily_pocket', e.target.value)}
            placeholder="e.g., 15 min morning chai, 30 min commute"
            className="w-full rounded-lg border border-[#E6DFD1] bg-[#FBF9F4] px-3 py-2 text-sm focus:border-[#C85A32] focus:outline-none"
          />
        </label>

        <label className="block">
          <span className="mb-1 block text-xs font-medium text-[#665F55]">
            Budget &amp; format preference
          </span>
          <input
            required
            value={value.budget_format}
            onChange={(e) => update('budget_format', e.target.value)}
            placeholder="e.g., Free library borrow, or audiobook under ₹500/mo"
            className="w-full rounded-lg border border-[#E6DFD1] bg-[#FBF9F4] px-3 py-2 text-sm focus:border-[#C85A32] focus:outline-none"
          />
        </label>

        <label className="block">
          <span className="mb-1 block text-xs font-medium text-[#665F55]">
            Current goal or mood
          </span>
          <input
            required
            value={value.goal_mood}
            onChange={(e) => update('goal_mood', e.target.value)}
            placeholder="e.g., Habit psychology, Indian history, calm essays"
            className="w-full rounded-lg border border-[#E6DFD1] bg-[#FBF9F4] px-3 py-2 text-sm focus:border-[#C85A32] focus:outline-none"
          />
        </label>
      </div>

      <div className="mt-5 flex justify-end">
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
          {loading ? 'Diagnosing…' : 'Generate Prescription'}
        </button>
      </div>
    </form>
  )
}
