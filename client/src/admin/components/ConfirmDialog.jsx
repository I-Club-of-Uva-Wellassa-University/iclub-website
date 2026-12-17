import React from 'react'
import { AlertTriangle } from 'lucide-react'
import Modal from './Modal'
import Spinner from './Spinner'

export default function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title = 'Confirm action',
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  tone = 'danger',
  loading = false,
}) {
  const isDanger = tone === 'danger'

  return (
    <Modal
      open={open}
      onClose={loading ? undefined : onClose}
      size="sm"
      closeOnBackdrop={!loading}
      footer={
        <>
          <button
            type="button"
            disabled={loading}
            onClick={onClose}
            className="rounded-xl border border-sky-900/15 bg-[#EDF4FA] px-4 py-2 text-sm font-medium text-sky-950 transition-colors hover:bg-sky-300/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-700 disabled:opacity-50"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={onConfirm}
            className={
              isDanger
                ? 'inline-flex items-center gap-2 rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-rose-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 disabled:opacity-60'
                : 'inline-flex items-center gap-2 rounded-xl bg-sky-900 px-4 py-2 text-sm font-semibold text-sky-50 transition-colors hover:bg-sky-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-700 disabled:opacity-60'
            }
          >
            {loading && <Spinner size="xs" label="Processing" />}
            {confirmLabel}
          </button>
        </>
      }
    >
      <div className="flex items-start gap-3.5">
        <div
          className={
            isDanger
              ? 'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-rose-300 bg-rose-50 text-rose-600'
              : 'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-sky-700/20 bg-[#E1EDF7] text-sky-800'
          }
        >
          <AlertTriangle size={20} aria-hidden="true" />
        </div>
        <div className="min-w-0">
          <h3 className="text-base font-semibold text-sky-950">{title}</h3>
          <p className="mt-1.5 text-sm leading-relaxed text-sky-900/80">{message}</p>
        </div>
      </div>
    </Modal>
  )
}
