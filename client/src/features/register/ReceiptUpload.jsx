import { useRef, useState } from 'react'
import { ImagePlus, LoaderCircle, CircleAlert, RefreshCw, Trash2 } from 'lucide-react'
import { compressReceipt } from './compressImage'
import { MAX_RAW_FILE_BYTES } from './formValidation'

const kb = (bytes) => `${Math.max(1, Math.round(bytes / 1024))} KB`

// Returns a message if the file is not allowed, or '' if it is fine.
function checkFile(file) {
  const name = file.name.toLowerCase()
  const type = file.type.toLowerCase()
  if (file.size === 0) return 'This file is empty. Please choose your receipt again.'
  if (type === 'application/pdf' || name.endsWith('.pdf'))
    return 'PDF files are not supported. Please take a screenshot of the receipt and upload that.'
  if (type.includes('heic') || type.includes('heif') || name.endsWith('.heic') || name.endsWith('.heif'))
    return 'This photo format (HEIC) is not supported. Please upload a JPG or PNG, or take a screenshot of the receipt.'
  const okType = type === 'image/jpeg' || type === 'image/png' || name.endsWith('.jpg') || name.endsWith('.jpeg') || name.endsWith('.png')
  if (!okType) return 'Please upload a JPG or PNG image of your receipt.'
  if (file.size > MAX_RAW_FILE_BYTES) return 'This file is too big. Please take a screenshot of the receipt instead.'
  return ''
}

const ReceiptUpload = ({ id, value, onChange, error, disabled, onBusyChange }) => {
  const inputRef = useRef(null)
  const [busy, setBusy] = useState(false)
  const [localError, setLocalError] = useState('')
  const [dragging, setDragging] = useState(false)

  const shownError = localError || error
  const errorId = `${id}-error`

  const handleFile = async (file) => {
    if (!file) return
    setLocalError('')
    const problem = checkFile(file)
    if (problem) {
      setLocalError(problem)
      return
    }
    setBusy(true)
    onBusyChange?.(true) // the page pauses the 3D scene, so the phone can work faster
    await new Promise((resolve) => setTimeout(resolve, 60)) // let the screen update first
    try {
      const result = await compressReceipt(file)
      onChange(result)
    } catch (e) {
      onChange(null)
      setLocalError(
        e?.code === 'too-large'
          ? 'We could not make this image small enough. Please crop it or take a screenshot.'
          : 'We could not read this image. Please try another photo or a screenshot.',
      )
    } finally {
      setBusy(false)
      onBusyChange?.(false)
    }
  }

  const onInputChange = (e) => {
    const file = e.target.files?.[0]
    e.target.value = '' // lets the student pick the same file again
    handleFile(file)
  }

  const onDrop = (e) => {
    e.preventDefault()
    setDragging(false)
    if (disabled || busy) return
    handleFile(e.dataTransfer.files?.[0])
  }

  return (
    <div>
      <input
        ref={inputRef}
        id={id}
        type="file"
        accept="image/jpeg,image/png"
        className="sr-only"
        onChange={onInputChange}
        disabled={disabled || busy}
        aria-describedby={shownError ? errorId : undefined}
      />

      {value && !busy ? (
        <div className="rounded-2xl border border-night-900/15 bg-white/70 p-3">
          <div className="flex items-center justify-center overflow-hidden rounded-xl bg-night-900/5">
            <img src={value.dataUrl} alt="Preview of your payment receipt" className="max-h-56 w-full object-contain" />
          </div>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm text-night-900/70">Receipt ready · {kb(value.bytes)}</p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => inputRef.current?.click()}
                disabled={disabled}
                className="flex h-9 items-center gap-1.5 rounded-full border border-night-900/15 bg-white/70 px-3.5 text-sm font-medium text-night-900 transition hover:bg-white disabled:opacity-50"
              >
                <RefreshCw size={14} /> Change
              </button>
              <button
                type="button"
                onClick={() => {
                  setLocalError('')
                  onChange(null)
                }}
                disabled={disabled}
                className="flex h-9 items-center gap-1.5 rounded-full border border-night-900/15 bg-white/70 px-3.5 text-sm font-medium text-night-900 transition hover:bg-white disabled:opacity-50"
              >
                <Trash2 size={14} /> Remove
              </button>
            </div>
          </div>
        </div>
      ) : (
        <label
          htmlFor={id}
          onDragOver={(e) => {
            e.preventDefault()
            setDragging(true)
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
          className={`flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed px-4 py-8 text-center transition focus-within:ring-4 focus-within:ring-sky-500/20 ${
            shownError ? 'border-red-500/60 bg-red-50/60' : dragging ? 'border-sky-500 bg-sky-300/30' : 'border-sky-700/30 bg-white/50 hover:border-sky-500 hover:bg-white/70'
          } ${disabled || busy ? 'pointer-events-none opacity-70' : ''}`}
        >
          {busy ? (
            <>
              <LoaderCircle className="animate-spin text-sky-700" size={30} />
              <span className="text-sm font-medium text-night-900">Preparing image…</span>
            </>
          ) : (
            <>
              <span className="flex h-12 w-12 items-center justify-center rounded-full bg-sky-300/50 text-sky-800">
                <ImagePlus size={24} />
              </span>
              <span className="text-sm font-medium text-night-900">Tap to upload your payment receipt</span>
              <span className="text-xs text-night-900/60">JPG or PNG photo or screenshot. For a PDF, take a screenshot.</span>
            </>
          )}
        </label>
      )}

      {shownError && (
        <p id={errorId} role="alert" className="mt-2 flex items-start gap-1.5 text-sm text-red-600">
          <CircleAlert size={16} className="mt-0.5 shrink-0" />
          <span>{shownError}</span>
        </p>
      )}
    </div>
  )
}

export default ReceiptUpload
