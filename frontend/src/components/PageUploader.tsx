import { useRef, useState } from 'react'
import { FileText, FileUp, Loader2 } from 'lucide-react'
import { pollParseJob, uploadDocumentForParse, type LanguageCode } from '../api'

interface PageUploaderProps {
  language: LanguageCode
  excerpt: string
  bookTitle: string
  onExcerptChange: (text: string) => void
  onBookTitleChange: (title: string) => void
  onLoadSample?: () => void
  onGenerateQuiz: () => void
  quizLoading: boolean
}

export function PageUploader({
  language,
  excerpt,
  bookTitle,
  onExcerptChange,
  onBookTitleChange,
  onLoadSample,
  onGenerateQuiz,
  quizLoading,
}: PageUploaderProps) {
  const inputRef = useRef<HTMLInputElement | null>(null)
  const [contentType, setContentType] = useState<'printed' | 'handwritten' | 'mixed'>('mixed')
  const [parsingStatus, setParsingStatus] = useState<string | null>(null)
  const [uploadedName, setUploadedName] = useState<string | null>(null)
  const [dragging, setDragging] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleFile = async (file: File) => {
    setError(null)
    setUploadedName(file.name)
    setParsingStatus('Uploading to Sarvam Document Parse…')
    try {
      const { job_id } = await uploadDocumentForParse(file, language, contentType)
      onBookTitleChange(file.name)

      for (let attempt = 0; attempt < 30; attempt++) {
        await new Promise((r) => setTimeout(r, 2000))
        const status = await pollParseJob(job_id)
        setParsingStatus(`Extracting text (${status.status})…`)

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
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#C85A32]">
            Step 2 · Scan a page or paste text
          </p>
          <h2 className="font-editorial text-xl text-[#1F1D1A]">Add a book excerpt</h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {onLoadSample && (
            <button
              type="button"
              onClick={onLoadSample}
              className="rounded-lg border border-[#E6DFD1] bg-[#FBF9F4] px-2.5 py-1.5 text-xs font-medium text-[#665F55] transition hover:border-[#C85A32] hover:text-[#1F1D1A]"
            >
              Use sample excerpt
            </button>
          )}
          <select
            aria-label="Page content type"
            title="Tell Sarvam Vision whether your page has printed text, handwriting, or both"
            value={contentType}
            onChange={(e) => setContentType(e.target.value as 'printed' | 'handwritten' | 'mixed')}
            className="rounded-lg border border-[#E6DFD1] bg-[#FBF9F4] px-2.5 py-1.5 text-xs text-[#1F1D1A]"
          >
            <option value="mixed">Printed + Margin Notes</option>
            <option value="printed">Printed Only</option>
            <option value="handwritten">Handwritten</option>
          </select>
        </div>
      </div>

      {/* Drag-and-drop upload zone */}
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
        disabled={Boolean(parsingStatus)}
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => {
          e.preventDefault()
          setDragging(true)
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault()
          setDragging(false)
          const f = e.dataTransfer.files?.[0]
          if (f) void handleFile(f)
        }}
        title="Upload a PDF or photo of a physical book page (even with margin notes)"
        className={`mb-4 flex w-full flex-col items-center justify-center rounded-xl border-2 border-dashed px-4 py-5 text-center transition ${
          dragging
            ? 'border-[#C85A32] bg-[#C85A32]/5'
            : 'border-[#E6DFD1] bg-[#FBF9F4] hover:border-[#C85A32]/60'
        } disabled:opacity-60`}
      >
        {parsingStatus ? (
          <>
            <Loader2 className="h-5 w-5 animate-spin text-[#C85A32]" />
            <span className="mt-1.5 text-xs font-medium text-[#1F1D1A]">{parsingStatus}</span>
          </>
        ) : uploadedName ? (
          <>
            <FileText className="h-5 w-5 text-[#3D6B59]" />
            <span className="mt-1.5 text-xs font-medium text-[#1F1D1A]">{uploadedName}</span>
            <span className="mt-0.5 text-[11px] text-[#665F55]">
              Click or drop another PDF / photo to replace
            </span>
          </>
        ) : (
          <>
            <FileUp className="h-5 w-5 text-[#C85A32]" />
            <span className="mt-1.5 text-xs font-medium text-[#1F1D1A]">
              Drop a PDF or book page photo here, or click to browse
            </span>
            <span className="mt-0.5 text-[11px] text-[#665F55]">
              Supports printed pages &amp; handwritten margin notes · Max 10 MB
            </span>
          </>
        )}
      </button>

      {error && (
        <p className="mb-3 rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">{error}</p>
      )}

      <input
        value={bookTitle}
        onChange={(e) => onBookTitleChange(e.target.value)}
        placeholder="Book or chapter title (optional)"
        className="mb-2.5 w-full rounded-lg border border-[#E6DFD1] bg-[#FBF9F4] px-3 py-1.5 text-xs focus:border-[#C85A32] focus:outline-none"
      />
      <textarea
        rows={4}
        value={excerpt}
        onChange={(e) => onExcerptChange(e.target.value)}
        placeholder="…or paste a short passage right here."
        className="w-full rounded-lg border border-[#E6DFD1] bg-[#FBF9F4] p-3 text-sm leading-relaxed focus:border-[#C85A32] focus:outline-none"
      />

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs text-[#5C564D]">
          {excerpt.length > 16000
            ? `${excerpt.length.toLocaleString()} chars · uses first 16,000 for quiz`
            : excerpt.length > 0
              ? `${excerpt.length.toLocaleString()} chars · creates 3 takeaways & quiz`
              : 'Creates 3 takeaways, audio recap & a 2-question quiz'}
        </span>
        <button
          data-tour="extract-btn"
          type="button"
          onClick={onGenerateQuiz}
          disabled={quizLoading || excerpt.trim().length < 30}
          title="Creates 3 key takeaways, a spoken audio recap, and a 2-question recall quiz"
          className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#2B5B4A] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#214739] disabled:opacity-50"
        >
          {quizLoading && <Loader2 className="h-4 w-4 animate-spin" />}
          {quizLoading ? 'Building recall quiz…' : 'Create Takeaways & Quiz'}
        </button>
      </div>
    </div>
  )
}
