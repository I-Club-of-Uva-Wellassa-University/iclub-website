import { listMembersBackup, listRegistrations } from './adminService.js'

const CSV_HEADERS = [
  'Enrollment No',
  'Enrollment Key',
  'Full Name',
  'Email',
  'Study Year',
  'WhatsApp',
  'Status',
  'Created At',
  'Reviewed At',
  'Expires At',
  'Days Remaining',
  'Reviewed By',
]

const MEMBER_BACKUP_HEADERS = [
  'Enrollment No',
  'Enrollment Key',
  'Full Name',
  'Email',
  'Study Year',
  'WhatsApp',
  'Membership Status',
  'Approved At',
  'Expires At',
  'Days Remaining',
  'Approved By',
]

function escapeCsvCell(value) {
  if (value === null || value === undefined) return '""'
  const str = String(value).replace(/"/g, '""')
  return `"${str}"`
}

function triggerCsvDownload(csvContent, filename) {
  const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')

  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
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
      item.email,
      item.studyYear,
      item.whatsapp,
      item.daysRemaining === 0 ? 'expired' : item.status,
      item.createdAt,
      item.reviewedAt,
      item.expiresAt,
      item.daysRemaining,
      item.reviewedBy,
    ]
      .map(escapeCsvCell)
      .join(',')
  )

  return [headerRow, ...rows].join('\r\n')
}

/**
 * Convert approved member backup records into CSV text.
 */
export function buildMembersBackupCsv(members = []) {
  const headerRow = MEMBER_BACKUP_HEADERS.map(escapeCsvCell).join(',')
  const rows = members.map((member) =>
    [
      member.enrollmentNo,
      member.enrollmentKey,
      member.fullName,
      member.email,
      member.studyYear,
      member.whatsapp,
      member.daysRemaining === 0 ? 'expired' : member.status,
      member.approvedAt,
      member.expiresAt,
      member.daysRemaining,
      member.approvedBy,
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

  const dateStamp = new Date().toISOString().slice(0, 10)
  triggerCsvDownload(buildRegistrationsCsv(allItems), `iclub-registrations-${dateStamp}.csv`)

  return { count: allItems.length }
}

/**
 * Fetch all approved member backup records from `members` collection
 * and download a separate CSV backup file.
 */
export async function exportMembersBackupCsv() {
  const members = await listMembersBackup()
  const dateStamp = new Date().toISOString().slice(0, 10)
  triggerCsvDownload(buildMembersBackupCsv(members), `iclub-members-backup-${dateStamp}.csv`)

  return { count: members.length }
}
