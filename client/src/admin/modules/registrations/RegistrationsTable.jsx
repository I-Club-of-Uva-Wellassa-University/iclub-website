import React, { useCallback, useMemo } from 'react'
import { Check, Eye, RotateCcw, Trash2, Users } from 'lucide-react'
import Badge from '../../components/Badge'
import DataTable from '../../components/DataTable'
import EmptyState from '../../components/EmptyState'
import Spinner from '../../components/Spinner'
import { usePermission } from '../../hooks/usePermission'
import { getDaysRemaining } from '../../services/adminService'

function formatDateTime(iso) {
  if (!iso) return '—'
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return '—'
  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function formatExpiryLabel(row) {
  if (row.status !== 'accepted') return null
  const days = typeof row.daysRemaining === 'number' ? row.daysRemaining : getDaysRemaining(row.expiresAt)
  if (days === null) return null
  if (days <= 0) return 'Expired (0 days left)'
  return `${days} ${days === 1 ? 'day' : 'days'} left`
}

function renderMembershipBadge(row) {
  if (row.status !== 'accepted') {
    return (
      <Badge dot variant="pending">
        Pending
      </Badge>
    )
  }

  const days = typeof row.daysRemaining === 'number' ? row.daysRemaining : getDaysRemaining(row.expiresAt)
  const isExpired = days !== null && days <= 0

  return (
    <div className="flex flex-col items-start gap-1">
      <Badge dot variant={isExpired ? 'danger' : 'accepted'}>
        {isExpired ? 'Expired' : 'Accepted'}
      </Badge>
      {days !== null && (
        <span className="whitespace-nowrap text-[11px] font-medium text-sky-900/70">
          {formatExpiryLabel(row)}
        </span>
      )}
    </div>
  )
}

export default function RegistrationsTable({
  items,
  loading,
  error,
  hasActiveFilters,
  onClearFilters,
  onRetry,
  onViewReceipt,
  onAccept,
  onRequestRemove,
  acceptingKeys,
  removingKey,
  pagination,
}) {
  const { can } = usePermission()

  const renderActions = useCallback(
    (row, compact = false) => {
      const isAccepted = row.status === 'accepted'
      const isAccepting = acceptingKeys.has(row.enrollmentKey)
      const isRemoving = removingKey === row.enrollmentKey

      return (
        <div
          className={
            compact
              ? 'mt-3.5 flex flex-wrap items-center gap-2 border-t border-sky-900/10 pt-3'
              : 'inline-flex items-center justify-end gap-1.5'
          }
        >
          <button
            type="button"
            onClick={() => onViewReceipt(row)}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-sky-900/15 bg-[#E1EDF7] px-3 py-1.5 text-xs font-medium text-sky-950 transition-colors hover:border-sky-700/35 hover:bg-sky-300/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-700"
          >
            <Eye size={13} aria-hidden="true" />
            <span>Receipt</span>
          </button>

          {can('registrations.accept') && (
            <button
              type="button"
              disabled={isAccepted || isAccepting || isRemoving}
              onClick={() => onAccept(row.enrollmentKey)}
              className={
                isAccepted
                  ? 'inline-flex items-center justify-center gap-1 rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-800'
                  : 'inline-flex items-center justify-center gap-1 rounded-lg bg-sky-900 px-3 py-1.5 text-xs font-semibold text-sky-50 transition-colors hover:bg-sky-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-700 disabled:opacity-50'
              }
            >
              {isAccepting ? (
                <Spinner size="xs" label="Accepting" />
              ) : (
                <Check size={13} aria-hidden="true" />
              )}
              <span>{isAccepted ? 'Accepted' : 'Accept'}</span>
            </button>
          )}

          {!isAccepted && can('registrations.remove') && (
            <button
              type="button"
              disabled={isRemoving || isAccepting}
              onClick={() => onRequestRemove(row)}
              aria-label={`Remove ${row.fullName}`}
              className="inline-flex items-center justify-center gap-1 rounded-lg border border-sky-900/15 bg-[#EDF4FA] px-3 py-1.5 text-xs font-medium text-rose-700 transition-colors hover:border-rose-300 hover:bg-rose-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 disabled:opacity-50"
            >
              <Trash2 size={13} aria-hidden="true" />
              <span className={compact ? 'inline' : 'hidden xl:inline'}>Remove</span>
            </button>
          )}
        </div>
      )
    },
    [acceptingKeys, removingKey, can, onViewReceipt, onAccept, onRequestRemove],
  )

  const columns = useMemo(
    () => [
      {
        key: 'fullName',
        label: 'Full Name',
        render: (row) => (
          <div>
            <p className="font-medium text-sky-950">{row.fullName}</p>
            {row.email && (
              <p className="font-mono text-[11px] text-sky-900/65">{row.email}</p>
            )}
          </div>
        ),
      },
      {
        key: 'enrollmentNo',
        label: 'Enrollment No',
        render: (row) => (
          <span className="font-mono text-xs font-medium text-sky-800">
            {row.enrollmentNo}
          </span>
        ),
      },
      {
        key: 'studyYear',
        label: 'Study Year',
        render: (row) => (
          <span className="whitespace-nowrap text-sky-950">Year {row.studyYear}</span>
        ),
      },
      {
        key: 'whatsapp',
        label: 'WhatsApp',
        render: (row) => (
          <span className="font-mono text-xs text-sky-900/80">{row.whatsapp}</span>
        ),
      },
      {
        key: 'status',
        label: 'Membership',
        render: (row) => renderMembershipBadge(row),
      },
      {
        key: 'createdAt',
        label: 'Registered At',
        render: (row) => (
          <span className="whitespace-nowrap text-xs text-sky-900/65">
            {formatDateTime(row.createdAt)}
          </span>
        ),
      },
      {
        key: 'actions',
        label: 'Actions',
        headerClassName: 'text-right',
        cellClassName: 'text-right',
        render: (row) => renderActions(row, false),
      },
    ],
    [renderActions],
  )

  const renderMobileCard = useCallback(
    (row) => (
      <div>
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate font-semibold text-sky-950">{row.fullName}</p>
            <p className="mt-0.5 font-mono text-xs font-medium text-sky-800">
              {row.enrollmentNo}
            </p>
            {row.email && (
              <p className="mt-0.5 truncate font-mono text-[11px] text-sky-900/65">
                {row.email}
              </p>
            )}
          </div>
          {renderMembershipBadge(row)}
        </div>

        <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-xs">
          <div>
            <dt className="text-sky-900/60">Study Year</dt>
            <dd className="mt-0.5 font-medium text-sky-950">Year {row.studyYear}</dd>
          </div>
          <div>
            <dt className="text-sky-900/60">WhatsApp</dt>
            <dd className="mt-0.5 font-mono text-sky-950">{row.whatsapp}</dd>
          </div>
          <div className="col-span-2">
            <dt className="text-sky-900/60">Registered At</dt>
            <dd className="mt-0.5 text-sky-900/80">{formatDateTime(row.createdAt)}</dd>
          </div>
        </dl>

        {renderActions(row, true)}
      </div>
    ),
    [renderActions],
  )

  const emptyState = (
    <EmptyState
      icon={Users}
      title={
        hasActiveFilters
          ? 'No registrations match these filters'
          : 'No registrations yet'
      }
      description={
        hasActiveFilters
          ? 'Try adjusting the study year, status, or enrollment search.'
          : 'New student submissions will appear here automatically.'
      }
      action={
        hasActiveFilters && (
          <button
            type="button"
            onClick={onClearFilters}
            className="inline-flex items-center gap-2 rounded-xl border border-sky-900/15 bg-[#E1EDF7] px-4 py-2 text-xs font-medium text-sky-950 transition-colors hover:bg-sky-300/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-700"
          >
            <RotateCcw size={14} aria-hidden="true" />
            Clear filters
          </button>
        )
      }
    />
  )

  return (
    <DataTable
      caption="Student registrations list"
      columns={columns}
      data={items}
      keyField="enrollmentKey"
      loading={loading}
      error={error}
      onRetry={onRetry}
      emptyState={emptyState}
      pagination={pagination}
      renderMobileCard={renderMobileCard}
    />
  )
}
