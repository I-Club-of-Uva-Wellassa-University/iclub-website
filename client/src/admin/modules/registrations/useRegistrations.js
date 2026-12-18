import { useCallback, useEffect, useMemo, useState } from 'react'
import { useDebounce } from '../../hooks/useDebounce'
import { useToast } from '../../hooks/useToast'
import {
  PAGE_SIZE,
  acceptRegistration,
  exportMembersBackupCsv,
  exportRegistrationsCsv,
  getReceipt,
  getRegistrationCounts,
  listRegistrations,
  removeRegistration,
} from '../../services/adminService'

export function useRegistrations() {
  const { notify } = useToast()

  const [studyYear, setStudyYearState] = useState('all')
  const [status, setStatusState] = useState('all')
  const [search, setSearchState] = useState('')
  const debouncedSearch = useDebounce(search, 300)

  // Cursor stack enables cursor-based Next / Previous pagination.
  const [cursorStack, setCursorStack] = useState([null])
  const [reloadTick, setReloadTick] = useState(0)

  const currentCursor = cursorStack[cursorStack.length - 1]
  const currentPage = cursorStack.length

  const queryKey = useMemo(
    () =>
      JSON.stringify({
        studyYear,
        status,
        debouncedSearch,
        currentCursor,
        reloadTick,
      }),
    [studyYear, status, debouncedSearch, currentCursor, reloadTick],
  )

  const [listState, setListState] = useState({
    key: null,
    items: [],
    nextCursor: null,
    total: null,
    error: null,
  })

  const [counts, setCounts] = useState({
    total: null,
    pending: null,
    accepted: null,
  })

  const [acceptingKeys, setAcceptingKeys] = useState(() => new Set())
  const [removingKey, setRemovingKey] = useState(null)

  useEffect(() => {
    let cancelled = false

    listRegistrations({
      studyYear,
      status,
      search: debouncedSearch,
      pageSize: PAGE_SIZE,
      cursor: currentCursor,
    })
      .then((res) => {
        if (cancelled) return
        setListState({
          key: queryKey,
          items: res.items,
          nextCursor: res.nextCursor,
          total: typeof res.total === 'number' ? res.total : null,
          error: null,
        })
      })
      .catch((err) => {
        if (cancelled) return
        setListState((prev) => ({
          ...prev,
          key: queryKey,
          error: err?.message || 'Unable to load registrations.',
        }))
      })

    return () => {
      cancelled = true
    }
  }, [queryKey, studyYear, status, debouncedSearch, currentCursor])

  useEffect(() => {
    let cancelled = false
    getRegistrationCounts()
      .then((res) => {
        if (!cancelled) setCounts(res)
      })
      .catch(() => {
        // Summary counts are non-critical; leave null if unavailable.
      })
    return () => {
      cancelled = true
    }
  }, [reloadTick])

  const setStudyYear = useCallback((nextYear) => {
    setStudyYearState(nextYear)
    setCursorStack([null])
  }, [])

  const setStatus = useCallback((nextStatus) => {
    setStatusState(nextStatus)
    setCursorStack([null])
  }, [])

  const setSearch = useCallback((nextSearch) => {
    setSearchState(nextSearch)
    setCursorStack([null])
  }, [])

  const clearFilters = useCallback(() => {
    setStudyYearState('all')
    setStatusState('all')
    setSearchState('')
    setCursorStack([null])
  }, [])

  const retry = useCallback(() => {
    setReloadTick((t) => t + 1)
  }, [])

  const goNextPage = useCallback(() => {
    if (listState.nextCursor === null || listState.nextCursor === undefined) return
    setCursorStack((prev) => [...prev, listState.nextCursor])
  }, [listState.nextCursor])

  const goPrevPage = useCallback(() => {
    setCursorStack((prev) => (prev.length > 1 ? prev.slice(0, -1) : prev))
  }, [])

  const accept = useCallback(
    async (enrollmentKey) => {
      const target = listState.items.find((r) => r.enrollmentKey === enrollmentKey)
      if (!target || target.status === 'accepted') return false

      const previousItem = { ...target }
      const optimisticItem = {
        ...target,
        status: 'accepted',
        reviewedAt: new Date().toISOString(),
      }

      setAcceptingKeys((prev) => new Set(prev).add(enrollmentKey))
      setListState((prev) => ({
        ...prev,
        items: prev.items.map((item) =>
          item.enrollmentKey === enrollmentKey ? optimisticItem : item,
        ),
      }))
      setCounts((prev) =>
        typeof prev.pending === 'number' && typeof prev.accepted === 'number'
          ? {
              ...prev,
              pending: Math.max(0, prev.pending - 1),
              accepted: prev.accepted + 1,
            }
          : prev,
      )

      try {
        const updated = await acceptRegistration(enrollmentKey)
        setListState((prev) => ({
          ...prev,
          items: prev.items.map((item) =>
            item.enrollmentKey === enrollmentKey ? updated : item,
          ),
        }))
        notify({
          type: 'success',
          title: 'Registration accepted',
          message: `${target.fullName} (${target.enrollmentNo}) marked as accepted.`,
        })
        return true
      } catch (err) {
        // Roll back optimistic state on failure
        setListState((prev) => ({
          ...prev,
          items: prev.items.map((item) =>
            item.enrollmentKey === enrollmentKey ? previousItem : item,
          ),
        }))
        setCounts((prev) =>
          typeof prev.pending === 'number' && typeof prev.accepted === 'number'
            ? {
                ...prev,
                pending: prev.pending + 1,
                accepted: Math.max(0, prev.accepted - 1),
              }
            : prev,
        )
        notify({
          type: 'error',
          title: 'Accept failed',
          message: err?.message || 'Could not update registration status.',
        })
        return false
      } finally {
        setAcceptingKeys((prev) => {
          const next = new Set(prev)
          next.delete(enrollmentKey)
          return next
        })
      }
    },
    [listState.items, notify],
  )

  const remove = useCallback(
    async (registration) => {
      if (!registration) return false
      const { enrollmentKey, fullName, enrollmentNo, status: prevStatus } = registration
      setRemovingKey(enrollmentKey)

      try {
        await removeRegistration(enrollmentKey)
        setListState((prev) => ({
          ...prev,
          items: prev.items.filter((item) => item.enrollmentKey !== enrollmentKey),
          total: typeof prev.total === 'number' ? Math.max(0, prev.total - 1) : null,
        }))
        setCounts((prev) =>
          typeof prev.total === 'number'
            ? {
                total: Math.max(0, prev.total - 1),
                pending:
                  prevStatus === 'pending'
                    ? Math.max(0, (prev.pending || 0) - 1)
                    : prev.pending,
                accepted:
                  prevStatus === 'accepted'
                    ? Math.max(0, (prev.accepted || 0) - 1)
                    : prev.accepted,
              }
            : prev,
        )
        notify({
          type: 'info',
          title: 'Registration removed',
          message: `${fullName} (${enrollmentNo}) and receipt were deleted.`,
        })
        return true
      } catch (err) {
        notify({
          type: 'error',
          title: 'Remove failed',
          message: err?.message || 'Could not remove registration.',
        })
        return false
      } finally {
        setRemovingKey(null)
      }
    },
    [notify],
  )

  const fetchReceipt = useCallback((enrollmentKey) => {
    return getReceipt(enrollmentKey)
  }, [])

  const [exportingCsv, setExportingCsv] = useState(false)
  const [exportingBackup, setExportingBackup] = useState(false)

  const exportCsv = useCallback(async () => {
    if (exportingCsv) return
    setExportingCsv(true)
    try {
      const { count } = await exportRegistrationsCsv({ studyYear, status })
      notify({
        type: 'success',
        title: 'CSV exported',
        message: `Downloaded ${count} registration${count === 1 ? '' : 's'}.`,
      })
    } catch (err) {
      notify({
        type: 'error',
        title: 'Export failed',
        message: err?.message || 'Could not export registrations.',
      })
    } finally {
      setExportingCsv(false)
    }
  }, [exportingCsv, studyYear, status, notify])

  const exportMembersBackup = useCallback(async () => {
    if (exportingBackup) return
    setExportingBackup(true)
    try {
      const { count } = await exportMembersBackupCsv()
      notify({
        type: 'success',
        title: 'Member backup downloaded',
        message: `Backed up ${count} approved member${count === 1 ? '' : 's'}.`,
      })
    } catch (err) {
      notify({
        type: 'error',
        title: 'Backup failed',
        message: err?.message || 'Could not download member backup.',
      })
    } finally {
      setExportingBackup(false)
    }
  }, [exportingBackup, notify])

  const loading = listState.key !== queryKey
  const hasActiveFilters =
    studyYear !== 'all' || status !== 'all' || search.trim().length > 0

  const offset = typeof currentCursor === 'number' ? currentCursor : (currentPage - 1) * PAGE_SIZE
  const from = listState.items.length > 0 ? offset + 1 : 0
  const to = offset + listState.items.length

  return {
    items: listState.items,
    loading,
    error: listState.error,
    counts,
    filters: {
      studyYear,
      status,
      search,
      hasActiveFilters,
    },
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
    pagination: {
      page: currentPage,
      from,
      to,
      total: listState.total,
      hasPrev: currentPage > 1,
      hasNext: listState.nextCursor !== null && listState.nextCursor !== undefined,
      onPrev: goPrevPage,
      onNext: goNextPage,
    },
  }
}
