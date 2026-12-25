import type { LanguageCode, PrescriptionRequest } from './api'

export interface DemoPreset {
  id: string
  label: string
  subtitle: string
  profile: PrescriptionRequest
  sampleTitle: string
  sampleExcerpt: string
}

export const DEMO_PRESETS: DemoPreset[] = [
  {
    id: 'commuter',
    label: 'Metro Commuter',
    subtitle: 'Tired eyes, 30-min train ride',
    profile: {
      blocker: 'Tired eyes after 9 hours of screen work; I fall asleep after 2 pages at night',
      daily_pocket: '30 min morning & evening metro commute',
      budget_format: 'Under ₹500/mo, prefers audio or easy e-book sync',
      goal_mood: 'Practical psychology & habit systems that stick',
      language: 'en-IN' as LanguageCode,
    },
    sampleTitle: 'Habit Loops & Cue Design (Excerpt)',
    sampleExcerpt:
      'Every habit follows a four-step pattern: cue, craving, response, and reward. The cue triggers your brain to initiate a behavior by predicting a reward. Most people try to change their habits by focusing on willpower during the response step, when the highest-leverage change is actually redesigning the environment so the cue is obvious and the friction is low. When a new reading habit is anchored to an existing daily routine—like pouring morning chai—you stop relying on motivation.',
  },
  {
    id: 'doomscroller',
    label: 'Night Doomscroller',
    subtitle: '15 min before bed, free library',
    profile: {
      blocker: 'Late-night phone doomscrolling destroys my sleep and focus',
      daily_pocket: '15 min winding down before sleep',
      budget_format: 'Free or library borrow (Libby), distraction-free',
      goal_mood: 'Gripping narrative non-fiction or calm reflective essays',
      language: 'hi-IN' as LanguageCode,
    },
    sampleTitle: 'Attention Recovery Note (Excerpt)',
    sampleExcerpt:
      'Deep reading is not just a hobby; it is a cognitive counterweight to fragmented feeds. When you switch between short-form notifications, your working memory pays an attention residue tax—part of your mind stays stuck on the previous clip even after you look away. Even twelve uninterrupted minutes with a single chapter trains your brain to rebuild sustained focus and improves sleep onset compared to backlit scrolling.',
  },
]
