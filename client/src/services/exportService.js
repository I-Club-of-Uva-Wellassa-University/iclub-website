import { listRegistrations } from './adminService.js'

const CSV_HEADERS = [
  'Enrollment No',
  'Enrollment Key',
  'Full Name',
  'Study Year',
  'WhatsApp',
  'Status',
  'Created At',
  'Reviewed At',
  'Reviewed By',
]

function escapeCsvCell(value) {
  if (value === null || value === undefined) return '""'
  const str = String(value).replace(/"/g, '""')
  return `"${str}"`
}

/**
 * Convert plain registration objects (without receipts) into CSV text.
 */
export function buildRegistrationsCsv(items = []) {
  const headerRow = CSV_HEADERS.map(escapeCsvCell).join(',')
  const rows = items.map((item) =>
    [
      item.enrollmentNo,
      item.enrollmentKey,
      item.fullName,
      item.studyYear,
      item.whatsapp,
      item.status,
      item.createdAt,
      item.reviewedAt,
      item.reviewedBy,
    ]
      .map(escapeCsvCell)
      .join(',')
  )

  return [headerRow, ...rows].join('\r\n')
}

/**
 * Fetch all registrations matching the optional filter (without receipts)
 * and trigger a CSV download in the browser.
 */
export async function exportRegistrationsCsv({ studyYear, status } = {}) {
  const allItems = []
  let cursor = null

  do {
    const page = await listRegistrations({
      studyYear,
      status,
      pageSize: 100,
      cursor,
    })
    allItems.push(...page.items)
    cursor = page.nextCursor
  } while (cursor)

  const csvContent = buildRegistrationsCsv(allItems)
  const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const dateStamp = new Date().toISOString().slice(0, 10)
  const link = document.createElement('a')

  link.href = url
  link.download = `iclub-registrations-${dateStamp}.csv`
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)

  return { count: allItems.length }
}
