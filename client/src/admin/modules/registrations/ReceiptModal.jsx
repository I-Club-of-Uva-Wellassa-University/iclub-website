import React, { useEffect, useState } from 'react'
import {
  AlertCircle,
  Check,
  Maximize2,
  Minimize2,
  RefreshCw,
  Trash2,
  ZoomIn,
  ZoomOut,
} from 'lucide-react'
import Badge from '../../components/Badge'
import Modal from '../../components/Modal'
import Spinner from '../../components/Spinner'
import { usePermission } from '../../hooks/usePermission'
import { getDaysRemaining } from '../../services/adminService'

function formatDateTime(iso) {
  if (!iso) return '—'
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return '—'
  return date.toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export default function ReceiptModal({
  registration,
  fetchReceipt,
  onClose,
  onAccept,
  onRequestRemove,
  accepting = false,
  removing = false,
}) {
  const { can } = usePermission()
  const enrollmentKey = registration?.enrollmentKey || null

  const [receiptState, setReceiptState] = useState({
    key: null,
    url: null,
    error: null,
  })
  const [reloadTick, setReloadTick] = useState(0)
  const [zoom, setZoom] = useState(1)
  const [fullView, setFullView] = useState(false)

  const requestKey = enrollmentKey ? `${enrollmentKey}:${reloadTick}` : null

  useEffect(() => {
    if (!enrollmentKey) return undefined
    let cancelled = false

    fetchReceipt(enrollmentKey)
      .then((dataUrl) => {
        if (cancelled) return
        if (typeof dataUrl !== 'string' || !dataUrl.startsWith('data:image/')) {
          setReceiptState({
            key: requestKey,
            url: null,
            error: 'Invalid receipt image format.',
          })
          return
        }
        setReceiptState({
          key: requestKey,
          url: dataUrl,
          error: null,
        })
      })
      .catch((err) => {
        if (cancelled) return
        setReceiptState({
          key: requestKey,
          url: null,
          error: err?.message || 'Unable to load receipt image.',
        })
      })

    return () => {
      cancelled = true
    }
  }, [enrollmentKey, requestKey, fetchReceipt])

  const loading = Boolean(requestKey && receiptState.key !== requestKey)
  const receiptUrl = receiptState.key === requestKey ? receiptState.url : null
  const error = receiptState.key === requestKey ? receiptState.error : null

  const handleClose = () => {
    setZoom(1)
    setFullView(false)
    onClose?.()
  }

  const canAccept =
    registration?.status !== 'accepted' && can('registrations.accept')
  const canRemove =
    registration?.status !== 'accepted' && can('registrations.remove')
  const daysRemaining = registration
    ? (typeof registration.daysRemaining === 'number'
        ? registration.daysRemaining
        : getDaysRemaining(registration.expiresAt))
    : null
  const isExpired = registration?.status === 'accepted' && daysRemaining !== null && daysRemaining <= 0

  return (
    <Modal
      open={Boolean(registration)}
      onClose={handleClose}
      size={fullView ? 'xl' : 'lg'}
      title="Payment Receipt Verification"
      description={
        registration
          ? `${registration.fullName} · ${registration.enrollmentNo}`
          : undefined
      }
      footer={
        registration && (
          <div className="flex w-full flex-wrap items-center justify-between gap-3">
            <span className="text-xs text-sky-900/70">
              Loaded on demand · Annual fee: 400 LKR
            </span>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleClose}
                className="rounded-xl border border-sky-900/15 bg-[#EDF4FA] px-4 py-2 text-sm font-medium text-sky-950 transition-colors hover:bg-sky-300/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-700"
              >
                Close
              </button>

              {canRemove && (
                <button
                  type="button"
                  disabled={removing || accepting}
                  onClick={() => onRequestRemove(registration)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-rose-300 bg-rose-50 px-4 py-2 text-sm font-medium text-rose-700 transition-colors hover:bg-rose-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 disabled:opacity-50"
                >
                  <Trash2 size={15} aria-hidden="true" />
                  Remove
                </button>
              )}

              {canAccept && (
                <button
                  type="button"
                  disabled={accepting || removing}
                  onClick={() => onAccept(registration.enrollmentKey)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-sky-900 px-4 py-2 text-sm font-semibold text-sky-50 transition-colors hover:bg-sky-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-700 disabled:opacity-55"
                >
                  {accepting ? (
                    <Spinner size="xs" label="Accepting" />
                  ) : (
                    <Check size={15} aria-hidden="true" />
                  )}
                  Accept Payment
                </button>
              )}
            </div>
          </div>
        )
      }
    >
      {registration && (
        <div className="grid gap-5 md:grid-cols-[240px_1fr]">
          {/* Student details panel */}
          <aside className="grid grid-cols-2 gap-3 rounded-2xl border border-sky-900/15 bg-[#E1EDF7] p-4 text-sm md:block md:space-y-3">
            <div>
              <p className="text-[11px] font-medium uppercase tracking-wider text-sky-900/65">
                Status
              </p>
              <div className="mt-1">
                <Badge
                  dot
                  variant={
                    isExpired
                      ? 'danger'
                      : registration.status === 'accepted'
                        ? 'accepted'
                        : 'pending'
                  }
                >
                  {isExpired ? 'Expired' : registration.status === 'accepted' ? 'Accepted' : 'Pending'}
                </Badge>
              </div>
            </div>

            {registration.status === 'accepted' && daysRemaining !== null && (
              <div>
                <p className="text-[11px] font-medium uppercase tracking-wider text-sky-900/65">
                  Membership Validity
                </p>
                <p className="mt-0.5 text-xs font-semibold text-sky-950">
                  {isExpired ? 'Expired (0 days left)' : `${daysRemaining} ${daysRemaining === 1 ? 'day' : 'days'} remaining`}
                </p>
                {registration.expiresAt && (
                  <p className="text-[11px] text-sky-900/65">
                    Expires {formatDateTime(registration.expiresAt)}
                  </p>
                )}
              </div>
            )}

            <div>
              <p className="text-[11px] font-medium uppercase tracking-wider text-sky-900/65">
                Full Name
              </p>
              <p className="mt-0.5 font-medium text-sky-950">{registration.fullName}</p>
            </div>

            {registration.email && (
              <div>
                <p className="text-[11px] font-medium uppercase tracking-wider text-sky-900/65">
                  University Email
                </p>
                <p className="mt-0.5 break-all font-mono text-xs text-sky-900">
                  {registration.email}
                </p>
              </div>
            )}

            <div>
              <p className="text-[11px] font-medium uppercase tracking-wider text-sky-900/65">
                Enrollment Number
              </p>
              <p className="mt-0.5 font-mono text-xs font-medium text-sky-800">
                {registration.enrollmentNo}
              </p>
            </div>

            <div>
              <p className="text-[11px] font-medium uppercase tracking-wider text-sky-900/65">
                Study Year
              </p>
              <p className="mt-0.5 text-sky-950">Year {registration.studyYear}</p>
            </div>

            <div>
              <p className="text-[11px] font-medium uppercase tracking-wider text-sky-900/65">
                WhatsApp
              </p>
              <p className="mt-0.5 font-mono text-xs text-sky-950">
                {registration.whatsapp}
              </p>
            </div>

            <div>
              <p className="text-[11px] font-medium uppercase tracking-wider text-sky-900/65">
                Submitted At
              </p>
              <p className="mt-0.5 text-xs text-sky-900/75">
                {formatDateTime(registration.createdAt)}
              </p>
            </div>
          </aside>

          {/* Receipt image preview panel */}
          <div className="flex flex-col overflow-hidden rounded-2xl border border-sky-900/15 bg-[#DCE9F4]">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-sky-900/15 bg-[#E1EDF7] px-3.5 py-2.5">
              <span className="text-xs font-medium text-sky-950">
                Receipt Image ({Math.round(zoom * 100)}%)
              </span>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.max(0.75, +(z - 0.25).toFixed(2)))}
                  disabled={!receiptUrl || zoom <= 0.75}
                  aria-label="Zoom out receipt"
                  className="flex h-7 w-7 items-center justify-center rounded-lg border border-sky-900/15 bg-[#EDF4FA] text-sky-950 transition-colors hover:bg-sky-300/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-700 disabled:opacity-40"
                >
                  <ZoomOut size={14} />
                </button>
                <button
                  type="button"
                  onClick={() => setZoom(1)}
                  disabled={!receiptUrl}
                  className="rounded-lg border border-sky-900/15 bg-[#EDF4FA] px-2 py-1 text-[11px] font-medium text-sky-950 transition-colors hover:bg-sky-300/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-700 disabled:opacity-40"
                >
                  Reset
                </button>
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.min(2.5, +(z + 0.25).toFixed(2)))}
                  disabled={!receiptUrl || zoom >= 2.5}
                  aria-label="Zoom in receipt"
                  className="flex h-7 w-7 items-center justify-center rounded-lg border border-sky-900/15 bg-[#EDF4FA] text-sky-950 transition-colors hover:bg-sky-300/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-700 disabled:opacity-40"
                >
                  <ZoomIn size={14} />
                </button>
                <button
                  type="button"
                  onClick={() => setFullView((v) => !v)}
                  disabled={!receiptUrl}
                  aria-label={fullView ? 'Exit expanded view' : 'Expand receipt view'}
                  className="ml-1 flex h-7 items-center gap-1 rounded-lg border border-sky-900/15 bg-[#EDF4FA] px-2 text-[11px] font-medium text-sky-950 transition-colors hover:bg-sky-300/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-700 disabled:opacity-40"
                >
                  {fullView ? <Minimize2 size={13} /> : <Maximize2 size={13} />}
                  <span className="hidden sm:inline">
                    {fullView ? 'Compact' : 'Full size'}
                  </span>
                </button>
              </div>
            </div>

            <div className="flex min-h-[320px] max-h-[58vh] items-center justify-center overflow-auto p-4">
              {loading ? (
                <div className="flex flex-col items-center gap-3 text-sky-900/70">
                  <Spinner size="lg" label="Loading payment receipt" />
                  <p className="text-xs">Fetching receipt image…</p>
                </div>
              ) : error ? (
                <div role="alert" className="flex flex-col items-center text-center">
                  <AlertCircle size={26} className="mb-2 text-rose-600" aria-hidden="true" />
                  <p className="text-sm font-medium text-sky-950">Could not load receipt</p>
                  <p className="mt-1 max-w-xs text-xs text-sky-900/75">{error}</p>
                  <button
                    type="button"
                    onClick={() => setReloadTick((t) => t + 1)}
                    className="mt-3 inline-flex items-center gap-1.5 rounded-xl border border-sky-900/15 bg-[#EDF4FA] px-3.5 py-1.5 text-xs font-medium text-sky-950 hover:bg-sky-300/30"
                  >
                    <RefreshCw size={13} aria-hidden="true" />
                    Retry
                  </button>
                </div>
              ) : receiptUrl ? (
                <img
                  src={receiptUrl}
                  alt={`Payment receipt for ${registration.fullName}`}
                  style={{ width: `${Math.round(zoom * 100)}%` }}
                  className="max-w-none rounded-lg border border-sky-900/15 bg-white shadow-sm transition-[width] duration-150"
                />
              ) : null}
            </div>
          </div>
        </div>
      )}
    </Modal>
  )
}
