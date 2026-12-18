import React, { useState } from 'react'
import { CheckCircle2, Clock, Download, RefreshCw, ShieldCheck, Users } from 'lucide-react'
import ConfirmDialog from '../../components/ConfirmDialog'
import PageHeader from '../../components/PageHeader'
import Filters from './Filters'
import ReceiptModal from './ReceiptModal'
import RegistrationsTable from './RegistrationsTable'
import { useRegistrations } from './useRegistrations'

export default function RegistrationsModule() {
  const {
    items,
    loading,
    error,
    counts,
    filters,
    setStudyYear,
    setStatus,
    setSearch,
    clearFilters,
    retry,
    accept,
    remove,
    fetchReceipt,
    exportCsv,
    exportingCsv,
    exportMembersBackup,
    exportingBackup,
    acceptingKeys,
    removingKey,
    pagination,
  } = useRegistrations()

  const [receiptTargetKey, setReceiptTargetKey] = useState(null)
  const [confirmRemoveTarget, setConfirmRemoveTarget] = useState(null)

  const receiptRegistration = receiptTargetKey
    ? items.find((r) => r.enrollmentKey === receiptTargetKey) || null
    : null

  const handleConfirmRemove = async () => {
    if (!confirmRemoveTarget) return
    const target = confirmRemoveTarget
    const ok = await remove(target)
    if (ok) {
      setConfirmRemoveTarget(null)
      if (receiptTargetKey === target.enrollmentKey) {
        setReceiptTargetKey(null)
      }
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Membership · Module 1"
        title="Student Registrations"
        description="Review incoming iClub membership applications, inspect uploaded bank receipts, and approve verified payments."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={exportMembersBackup}
              disabled={exportingBackup}
              className="inline-flex items-center gap-2 rounded-xl border border-sky-900/15 bg-[#EDF4FA] px-3.5 py-2 text-xs font-medium text-sky-950 shadow-xs transition-colors hover:border-sky-700/35 hover:bg-[#E1EDF7] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-700 disabled:opacity-50"
            >
              <ShieldCheck size={14} aria-hidden="true" />
              {exportingBackup ? 'Backing up…' : 'Members Backup'}
            </button>
            <button
              type="button"
              onClick={exportCsv}
              disabled={exportingCsv}
              className="inline-flex items-center gap-2 rounded-xl border border-sky-900/15 bg-[#EDF4FA] px-3.5 py-2 text-xs font-medium text-sky-950 shadow-xs transition-colors hover:border-sky-700/35 hover:bg-[#E1EDF7] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-700 disabled:opacity-50"
            >
              <Download size={14} aria-hidden="true" />
              {exportingCsv ? 'Exporting…' : 'Export CSV'}
            </button>
            <button
              type="button"
              onClick={retry}
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-xl border border-sky-900/15 bg-[#EDF4FA] px-3.5 py-2 text-xs font-medium text-sky-950 shadow-xs transition-colors hover:border-sky-700/35 hover:bg-[#E1EDF7] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-700 disabled:opacity-50"
            >
              <RefreshCw size={14} className={loading ? 'animate-spin' : ''} aria-hidden="true" />
              Refresh
            </button>
          </div>
        }
      />

      {/* Summary counts bar */}
      <section aria-label="Registration totals" className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="flex items-center justify-between rounded-2xl border border-sky-900/15 bg-[#EDF4FA] px-4 py-3.5 shadow-xs">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-sky-900/65">
              Total Submissions
            </p>
            <p className="mt-1 text-2xl font-semibold text-sky-950">
              {counts.total ?? '—'}
            </p>
          </div>
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-sky-700/20 bg-[#E1EDF7] text-sky-800">
            <Users size={18} aria-hidden="true" />
          </div>
        </div>

        <div className="flex items-center justify-between rounded-2xl border border-sky-900/15 bg-[#EDF4FA] px-4 py-3.5 shadow-xs">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-sky-900/65">
              Pending Review
            </p>
            <p className="mt-1 text-2xl font-semibold text-amber-700">
              {counts.pending ?? '—'}
            </p>
          </div>
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-amber-300 bg-amber-50 text-amber-700">
            <Clock size={18} aria-hidden="true" />
          </div>
        </div>

        <div className="flex items-center justify-between rounded-2xl border border-sky-900/15 bg-[#EDF4FA] px-4 py-3.5 shadow-xs">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-sky-900/65">
              Accepted
            </p>
            <p className="mt-1 text-2xl font-semibold text-emerald-700">
              {counts.accepted ?? '—'}
            </p>
          </div>
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-emerald-300 bg-emerald-50 text-emerald-700">
            <CheckCircle2 size={18} aria-hidden="true" />
          </div>
        </div>
      </section>

      <Filters
        studyYear={filters.studyYear}
        status={filters.status}
        search={filters.search}
        hasActiveFilters={filters.hasActiveFilters}
        onStudyYearChange={setStudyYear}
        onStatusChange={setStatus}
        onSearchChange={setSearch}
        onClear={clearFilters}
      />

      <RegistrationsTable
        items={items}
        loading={loading}
        error={error}
        hasActiveFilters={filters.hasActiveFilters}
        onClearFilters={clearFilters}
        onRetry={retry}
        onViewReceipt={(row) => setReceiptTargetKey(row.enrollmentKey)}
        onAccept={accept}
        onRequestRemove={(row) => setConfirmRemoveTarget(row)}
        acceptingKeys={acceptingKeys}
        removingKey={removingKey}
        pagination={pagination}
      />

      <ReceiptModal
        registration={receiptRegistration}
        fetchReceipt={fetchReceipt}
        onClose={() => setReceiptTargetKey(null)}
        onAccept={accept}
        onRequestRemove={(row) => setConfirmRemoveTarget(row)}
        accepting={
          receiptRegistration
            ? acceptingKeys.has(receiptRegistration.enrollmentKey)
            : false
        }
        removing={
          receiptRegistration
            ? removingKey === receiptRegistration.enrollmentKey
            : false
        }
      />

      <ConfirmDialog
        open={Boolean(confirmRemoveTarget)}
        onClose={() => setConfirmRemoveTarget(null)}
        onConfirm={handleConfirmRemove}
        loading={
          confirmRemoveTarget
            ? removingKey === confirmRemoveTarget.enrollmentKey
            : false
        }
        title="Remove registration?"
        message={
          confirmRemoveTarget
            ? `Remove ${confirmRemoveTarget.fullName} (${confirmRemoveTarget.enrollmentNo})? The registration and the receipt will be deleted. This cannot be undone.`
            : ''
        }
        confirmLabel="Remove registration"
        cancelLabel="Keep"
        tone="danger"
      />
    </div>
  )
}
