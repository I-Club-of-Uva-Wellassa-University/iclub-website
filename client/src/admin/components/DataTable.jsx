import React from 'react'
import { AlertCircle, ChevronLeft, ChevronRight, RefreshCw } from 'lucide-react'
import EmptyState from './EmptyState'
import Spinner from './Spinner'
import { cn } from '@/lib/utils'

/**
 * Reusable data table with loading, error, empty, pagination, and optional
 * mobile/tablet card view (`renderMobileCard`) for small viewports.
 */
export default function DataTable({
  columns,
  data = [],
  keyField = 'id',
  loading = false,
  error = null,
  onRetry,
  emptyState,
  pagination,
  renderMobileCard,
  caption,
}) {
  if (error) {
    return (
      <div
        role="alert"
        className="flex flex-col items-center justify-center rounded-2xl border border-rose-300 bg-[#EDF4FA] px-6 py-12 text-center"
      >
        <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl border border-rose-300 bg-rose-50 text-rose-600">
          <AlertCircle size={20} aria-hidden="true" />
        </div>
        <p className="text-sm font-semibold text-sky-950">Failed to load records</p>
        <p className="mt-1 max-w-md text-sm text-sky-900/75">{error}</p>
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="mt-4 inline-flex items-center gap-2 rounded-xl border border-sky-900/15 bg-[#E1EDF7] px-4 py-2 text-sm font-medium text-sky-950 transition-colors hover:bg-sky-300/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-700"
          >
            <RefreshCw size={15} aria-hidden="true" />
            Try again
          </button>
        )}
      </div>
    )
  }

  if (loading && data.length === 0) {
    return (
      <div className="overflow-hidden rounded-2xl border border-sky-900/15 bg-[#EDF4FA]">
        <div className="flex items-center justify-center gap-3 border-b border-sky-900/10 px-6 py-4 text-sm text-sky-900/75">
          <Spinner size="sm" label="Loading table" />
          <span>Loading records…</span>
        </div>
        <div className="divide-y divide-sky-900/10 p-4">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div key={idx} className="flex items-center gap-4 py-3.5">
              <div className="h-4 w-1/3 animate-pulse rounded bg-sky-900/10 sm:w-1/4" />
              <div className="h-4 w-1/4 animate-pulse rounded bg-sky-900/10 sm:w-1/6" />
              <div className="hidden h-4 w-1/6 animate-pulse rounded bg-sky-900/10 sm:block" />
              <div className="ml-auto h-7 w-20 animate-pulse rounded-lg bg-sky-900/10 sm:w-24" />
            </div>
          ))}
        </div>
      </div>
    )
  }

  if (!loading && data.length === 0) {
    return emptyState || <EmptyState />
  }

  const getRowKey = (row) =>
    typeof keyField === 'function' ? keyField(row) : row[keyField]

  return (
    <div className="overflow-hidden rounded-2xl border border-sky-900/15 bg-[#EDF4FA] shadow-xs">
      {loading && (
        <div
          aria-label="Refreshing records"
          className="flex items-center justify-end gap-2 border-b border-sky-900/10 bg-[#E1EDF7] px-4 py-1.5 text-xs font-medium text-sky-900"
        >
          <Spinner size="xs" label="Refreshing" />
          Updating…
        </div>
      )}

      {/* Mobile / small-tablet stacked cards */}
      {renderMobileCard && (
        <div className="divide-y divide-sky-900/10 md:hidden">
          {data.map((row) => (
            <div key={getRowKey(row)} className="p-4">
              {renderMobileCard(row)}
            </div>
          ))}
        </div>
      )}

      {/* Tablet & desktop table */}
      <div className={cn('relative overflow-x-auto', renderMobileCard && 'hidden md:block')}>
        <table className="w-full border-collapse text-left text-sm">
          {caption && <caption className="sr-only">{caption}</caption>}
          <thead>
            <tr className="border-b border-sky-900/15 bg-[#E1EDF7] text-xs font-semibold uppercase tracking-wider text-sky-900/70">
              {columns.map((col) => (
                <th
                  key={col.key}
                  scope="col"
                  className={cn('whitespace-nowrap px-4 py-3.5', col.headerClassName)}
                >
                  {col.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-sky-900/10">
            {data.map((row) => (
              <tr key={getRowKey(row)} className="transition-colors hover:bg-[#E4EFF8]">
                {columns.map((col) => (
                  <td
                    key={col.key}
                    className={cn('px-4 py-3.5 align-middle text-sky-950', col.cellClassName)}
                  >
                    {col.render ? col.render(row) : row[col.key]}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {pagination && (
        <div className="flex flex-col gap-3 border-t border-sky-900/15 bg-[#E1EDF7] px-4 py-3 text-xs text-sky-900/75 sm:flex-row sm:items-center sm:justify-between">
          <div>
            Showing <span className="font-semibold text-sky-950">{pagination.from}</span>
            {' – '}
            <span className="font-semibold text-sky-950">{pagination.to}</span>
            {typeof pagination.total === 'number' && (
              <>
                {' of '}
                <span className="font-semibold text-sky-950">{pagination.total}</span>
              </>
            )}
            {' · '}Page {pagination.page}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={!pagination.hasPrev || loading}
              onClick={pagination.onPrev}
              className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg border border-sky-900/15 bg-[#EDF4FA] px-3 py-2 text-xs font-medium text-sky-950 transition-colors hover:border-sky-700/35 hover:bg-sky-300/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-700 disabled:cursor-not-allowed disabled:opacity-40 sm:flex-initial sm:py-1.5"
            >
              <ChevronLeft size={14} aria-hidden="true" />
              Previous
            </button>
            <button
              type="button"
              disabled={!pagination.hasNext || loading}
              onClick={pagination.onNext}
              className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg border border-sky-900/15 bg-[#EDF4FA] px-3 py-2 text-xs font-medium text-sky-950 transition-colors hover:border-sky-700/35 hover:bg-sky-300/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-700 disabled:cursor-not-allowed disabled:opacity-40 sm:flex-initial sm:py-1.5"
            >
              Next
              <ChevronRight size={14} aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
