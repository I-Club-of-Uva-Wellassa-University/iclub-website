import React from 'react'
import { RotateCcw, Search } from 'lucide-react'
import { STUDY_YEARS } from '../../services/adminService'

export default function Filters({
  studyYear,
  status,
  search,
  hasActiveFilters,
  onStudyYearChange,
  onStatusChange,
  onSearchChange,
  onClear,
}) {
  return (
    <section
      aria-label="Registration filters"
      className="rounded-2xl border border-sky-900/15 bg-[#EDF4FA] p-4 shadow-xs"
    >
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_auto]">
        <div>
          <label
            htmlFor="filter-enrollment"
            className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-sky-900/70"
          >
            Enrollment Number
          </label>
          <div className="relative">
            <Search
              size={15}
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-sky-900/45"
            />
            <input
              id="filter-enrollment"
              type="search"
              value={search}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search e.g. UWU/ICT/24/001"
              className="h-10 w-full rounded-xl border border-sky-900/15 bg-[#F6FAFD] pr-3 pl-9 text-sm text-sky-950 placeholder:text-sky-900/40 transition-colors focus:border-sky-700 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-700/15"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="filter-study-year"
            className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-sky-900/70"
          >
            Study Year
          </label>
          <select
            id="filter-study-year"
            value={studyYear}
            onChange={(e) => onStudyYearChange(e.target.value)}
            className="h-10 w-full rounded-xl border border-sky-900/15 bg-[#F6FAFD] px-3 text-sm text-sky-950 transition-colors focus:border-sky-700 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-700/15"
          >
            <option value="all">All study years</option>
            {STUDY_YEARS.map((yr) => (
              <option key={yr} value={String(yr)}>
                Year {yr}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="filter-status"
            className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-sky-900/70"
          >
            Status
          </label>
          <select
            id="filter-status"
            value={status}
            onChange={(e) => onStatusChange(e.target.value)}
            className="h-10 w-full rounded-xl border border-sky-900/15 bg-[#F6FAFD] px-3 text-sm text-sky-950 transition-colors focus:border-sky-700 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-700/15"
          >
            <option value="all">All statuses</option>
            <option value="pending">Pending</option>
            <option value="accepted">Accepted</option>
          </select>
        </div>

        <div className="flex items-end">
          <button
            type="button"
            disabled={!hasActiveFilters}
            onClick={onClear}
            className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl border border-sky-900/15 bg-[#E1EDF7] px-4 text-xs font-medium text-sky-950 transition-colors hover:border-sky-700/35 hover:bg-sky-300/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-700 disabled:cursor-not-allowed disabled:opacity-45 lg:w-auto"
          >
            <RotateCcw size={14} aria-hidden="true" />
            Clear filters
          </button>
        </div>
      </div>
    </section>
  )
}
