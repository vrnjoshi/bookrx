import { useEffect, useState } from 'react'

const GITA_VERSES = [
  'न हि ज्ञानेन सदृशं पवित्रमिह विद्यते ॥ ४.३८ ॥',
  'श्रद्धावान्लभते ज्ञानं तत्परः संयतेन्द्रियः ॥ ४.३९ ॥',
  'योगः कर्मसु कौशलम् ॥ २.५० ॥',
  'कर्मण्येवाधिकारस्ते मा फलेषु कदाचन ॥ २.४७ ॥',
  'अभ्यासेन तु कौन्तेय वैराग्येण च गृह्यते ॥ ६.३५ ॥',
  'उद्धरेदात्मनात्मानं नात्मानमवसादयेत् ॥ ६.५ ॥',
  'तद्बुद्धयस्तदात्मानस्तन्निष्ठास्तत्परायणाः ॥ ५.१७ ॥',
]

export function GitaFooter() {
  const [index, setIndex] = useState(() => Math.floor(Math.random() * GITA_VERSES.length))

  useEffect(() => {
    const id = window.setInterval(() => {
      setIndex((i) => (i + 1) % GITA_VERSES.length)
    }, 18000)
    return () => window.clearInterval(id)
  }, [])

  return (
    <footer className="mt-10 border-t border-[#E4DDD0] bg-[#FAF8F4]">
      <div className="mx-auto flex max-w-[1440px] flex-col items-center justify-center gap-1 px-4 py-6 text-center sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={() => setIndex((i) => (i + 1) % GITA_VERSES.length)}
          title="Click for another Sanskrit verse"
          className="cursor-pointer rounded-lg px-3 py-1 transition hover:bg-[#EFE9DC]/60"
        >
          <p
            key={index}
            className="animate-reveal font-editorial text-base tracking-wide text-[#5C564D] sm:text-lg"
          >
            {GITA_VERSES[index]}
          </p>
        </button>
      </div>
    </footer>
  )
}
