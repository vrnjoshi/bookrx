import { useRef, useState } from 'react'
import { FileUp, Loader2 } from 'lucide-react'
import { pollParseJob, uploadDocumentForParse, type LanguageCode } from '../api'

interface PageUploaderProps {
  language: LanguageCode
  excerpt: string
  bookTitle: string
  onExcerptChange: (text: string) => void
  onBookTitleChange: (title: string) => void
  onGenerateQuiz: () => void
  quizLoading: boolean
}

export function PageUploader({
  language,
  excerpt,
  bookTitle,
  onExcerptChange,
  onBookTitleChange,
  onGenerateQuiz,
  quizLoading,
}: PageUploaderProps) {
  const inputRef = useRef<HTMLInputElement | null>(null)
  const [contentType, setContentType] = useState<'printed' | 'handwritten' | 'mixed'>('mixed')
  const [parsingStatus, setParsingStatus] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const handleFile = async (file: File) => {
    setError(null)
    setParsingStatus('Uploading to Sarvam Document Parse…')
    try {
      const { job_id } = await uploadDocumentForParse(file, language, contentType)
      onBookTitleChange(file.name)

      for (let attempt = 0; attempt < 30; attempt++) {
        await new Promise((r) => setTimeout(r, 2000))
        const status = await pollParseJob(job_id)
        setParsingStatus(`Sarvam Parse status: ${status.status}…`)

        if (status.status === 'completed' || status.status === 'partially_completed') {
          if (status.extracted_text) {
            onExcerptChange(status.extracted_text)
            setParsingStatus(null)
          } else {
            setError(status.error ?? 'No text extracted from document.')
            setParsingStatus(null)
          }
          return
        }
        if (['failed', 'rejected', 'cancelled'].includes(status.status)) {
          setError(status.error ?? 'Document parse failed.')
          setParsingStatus(null)
          return
        }
      }
      setError('Document parse is still running. Please try again in a moment.')
      setParsingStatus(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed')
      setParsingStatus(null)
    }
  }

  return (
    <div className="rounded-2xl border border-[#E6DFD1] bg-white p-6 shadow-xs">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#C85A32]">
            Step 2 · Document Parse (Sarvam Vision)
          </p>
          <h2 className="font-editorial text-xl text-[#1F1D1A]">
            Upload a book page or paste an excerpt
          </h2>
        </div>

        <div className="flex items-center gap-2">
          <select
            aria-label="Page content type"
            value={contentType}
            onChange={(e) => setContentType(e.target.value as 'printed' | 'handwritten' | 'mixed')}
            className="rounded-lg border border-[#E6DFD1] bg-[#FBF9F4] px-2.5 py-1.5 text-xs text-[#1F1D1A]"
          >
            <option value="mixed">Printed + Margin Notes</option>
            <option value="printed">Printed Only</option>
            <option value="handwritten">Handwritten</option>
          </select>
          <input
            ref={inputRef}
            type="file"
            accept=".pdf,image/png,image/jpeg,image/webp"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0]
              if (f) void handleFile(f)
              e.target.value = ''
            }}
          />
          <button
            data-tour="upload-btn"
            type="button"
            onClick={() => inputRef.current?.click()}
            disabled={Boolean(parsingStatus)}
            title="Upload a PDF or photo of a physical book page (even with margin notes)"
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E6DFD1] bg-[#FBF9F4] px-3 py-1.5 text-xs font-medium text-[#1F1D1A] transition hover:bg-[#EFE9DC] disabled:opacity-50"
          >
            {parsingStatus ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin text-[#C85A32]" />
            ) : (
              <FileUp className="h-3.5 w-3.5 text-[#C85A32]" />
            )}
            Upload PDF / Photo
          </button>
        </div>
      </div>

      {parsingStatus && (
        <p className="mb-3 rounded-lg bg-[#FBF9F4] px-3 py-2 text-xs text-[#665F55]">
          {parsingStatus}
        </p>
      )}
      {error && (
        <p className="mb-3 rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">{error}</p>
      )}

      <input
        value={bookTitle}
        onChange={(e) => onBookTitleChange(e.target.value)}
        placeholder="Book or chapter title"
        className="mb-2.5 w-full rounded-lg border border-[#E6DFD1] bg-[#FBF9F4] px-3 py-1.5 text-xs focus:border-[#C85A32] focus:outline-none"
      />
      <textarea
        rows={5}
        value={excerpt}
        onChange={(e) => onExcerptChange(e.target.value)}
        placeholder="Paste a passage or upload a PDF/page photo above (supports printed + handwritten margin notes)…"
        className="w-full rounded-lg border border-[#E6DFD1] bg-[#FBF9F4] p-3 text-sm leading-relaxed focus:border-[#C85A32] focus:outline-none"
      />

      <div className="mt-4 flex justify-end">
        <button
          data-tour="extract-btn"
          type="button"
          onClick={onGenerateQuiz}
          disabled={quizLoading || excerpt.trim().length < 30}
          title="Creates 3 key takeaways, a spoken audio recap, and a 2-question recall quiz"
          className="inline-flex items-center gap-2 rounded-xl bg-[#3D6B59] px-5 py-2.5 text-sm font-medium text-white transition hover:bg-[#2F5445] disabled:opacity-50"
        >
          {quizLoading && <Loader2 className="h-4 w-4 animate-spin" />}
          {quizLoading ? 'Building recall quiz…' : 'Extract Takeaways & Quiz'}
        </button>
      </div>
    </div>
  )
}
