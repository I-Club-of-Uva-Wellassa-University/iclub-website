/**
 * UI-only service adapter matching the backend contract in
 * 01_BACKEND_REGISTRATION_GUIDE.md (Section 9).
 *
 * When the backend developer delivers `client/src/services/` and
 * `client/src/shared/validation.js`, swap these implementations with imports
 * from those modules without modifying any UI components.
 */
import {
  PAGE_SIZE,
  STUDY_YEARS,
  buildMockReceiptDataUrl,
  createInitialRegistrations,
  normalizeEnrollment,
} from './mockData'

export { STUDY_YEARS, normalizeEnrollment }

// Temporary UI preview toggle so the dashboard opens without signing in first.
// Set to `false` when testing login-first gating or wiring real Firebase Auth.
const DEV_BYPASS_AUTH = true

const PREVIEW_ADMIN_USER = {
  uid: 'uid-admin-preview',
  email: 'admin@iclub.uwu.ac.lk',
  displayName: 'iClub Admin',
}

let registrationsStore = createInitialRegistrations()
let currentUser = DEV_BYPASS_AUTH ? PREVIEW_ADMIN_USER : null
let currentIsAdmin = DEV_BYPASS_AUTH
const authListeners = new Set()

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

function emitAuth() {
  authListeners.forEach((cb) => {
    try {
      cb(currentUser, currentIsAdmin)
    } catch {
      // ignore listener error
    }
  })
}

function createServiceError(code, message) {
  const err = new Error(message)
  err.code = code
  return err
}

/**
 * Subscribe to admin auth state changes.
 * Mirrors `onAdminChange(callback)` where `callback(user | null, isAdmin: boolean)`.
 */
export function onAdminChange(callback) {
  authListeners.add(callback)

  // Brief async resolution prevents login flash while session is checked.
  const timer = setTimeout(() => {
    callback(currentUser, currentIsAdmin)
  }, 220)

  return () => {
    clearTimeout(timer)
    authListeners.delete(callback)
  }
}

/**
 * UI-only sign-in simulation.
 * Supports testing:
 * - Standard admin sign-in (any valid email + password >= 6 chars)
 * - Simulated wrong credentials (`simulateError: 'invalid-credentials'` or password === 'wrongpass')
 * - Simulated network offline (`simulateError: 'network'`)
 * - Simulated non-admin account (`roleMode: 'non-admin'` or email starting with `student@`)
 */
export async function adminSignIn(email, password, options = {}) {
  await delay(450)

  const trimmedEmail = String(email || '').trim().toLowerCase()
  const rawPassword = String(password || '')

  if (options.simulateError === 'network') {
    throw createServiceError('auth/network-request-failed', 'No connection')
  }

  if (
    options.simulateError === 'invalid-credentials' ||
    !trimmedEmail ||
    !rawPassword ||
    rawPassword.length < 6 ||
    rawPassword === 'wrongpass'
  ) {
    throw createServiceError('auth/invalid-credential', 'Wrong email or password')
  }

  const isNonAdmin =
    options.roleMode === 'non-admin' || trimmedEmail.startsWith('student@')

  currentUser = {
    uid: isNonAdmin ? 'uid-non-admin-preview' : 'uid-admin-preview',
    email: trimmedEmail,
    displayName: isNonAdmin ? 'Club Member' : 'iClub Admin',
  }
  currentIsAdmin = !isNonAdmin
  emitAuth()

  return { user: currentUser, isAdmin: currentIsAdmin }
}

export async function adminSignOut() {
  await delay(200)
  currentUser = null
  currentIsAdmin = false
  emitAuth()
}

/**
 * Paginated, filtered list of registrations (max 25 per page by default).
 * Mirrors `listRegistrations({ studyYear, status, search, pageSize, cursor })`.
 */
export async function listRegistrations({
  studyYear = 'all',
  status = 'all',
  search = '',
  pageSize = PAGE_SIZE,
  cursor = 0,
} = {}) {
  await delay(260)

  if (!currentUser || !currentIsAdmin) {
    throw createServiceError('permission-denied', 'You do not have permission to view registrations.')
  }

  const normalizedQuery = normalizeEnrollment(search)

  const filtered = registrationsStore.filter((item) => {
    if (studyYear !== 'all' && Number(item.studyYear) !== Number(studyYear)) {
      return false
    }
    if (status !== 'all' && item.status !== status) {
      return false
    }
    if (normalizedQuery) {
      const matchesKey = item.enrollmentKey.startsWith(normalizedQuery)
      const matchesDisplay = item.enrollmentNo.toUpperCase().includes(String(search).trim().toUpperCase())
      if (!matchesKey && !matchesDisplay) return false
    }
    return true
  })

  const offset = typeof cursor === 'number' && cursor >= 0 ? cursor : 0
  const items = filtered.slice(offset, offset + pageSize)
  const nextOffset = offset + items.length
  const nextCursor = nextOffset < filtered.length ? nextOffset : null

  return {
    items: items.map((row) => ({ ...row })),
    nextCursor,
    total: filtered.length,
  }
}

/**
 * Returns summary counts without returning all registration rows.
 */
export async function getRegistrationCounts() {
  await delay(180)

  if (!currentUser || !currentIsAdmin) {
    throw createServiceError('permission-denied', 'Unauthorized')
  }

  let pending = 0
  let accepted = 0
  for (const row of registrationsStore) {
    if (row.status === 'accepted') accepted += 1
    else pending += 1
  }

  return {
    total: registrationsStore.length,
    pending,
    accepted,
  }
}

/**
 * Fetches a single receipt data URL on demand (only when modal opens).
 */
export async function getReceipt(enrollmentKey) {
  await delay(380)

  if (!currentUser || !currentIsAdmin) {
    throw createServiceError('permission-denied', 'Unauthorized')
  }

  const record = registrationsStore.find((r) => r.enrollmentKey === enrollmentKey)
  if (!record) {
    throw createServiceError('not-found', 'Receipt could not be found for this registration.')
  }

  const dataUrl = buildMockReceiptDataUrl(record)
  if (!dataUrl || !dataUrl.startsWith('data:image/')) {
    throw createServiceError('unavailable', 'Unable to decode receipt preview image.')
  }

  return dataUrl
}

export async function acceptRegistration(enrollmentKey) {
  await delay(280)

  if (!currentUser || !currentIsAdmin) {
    throw createServiceError('permission-denied', 'Unauthorized')
  }

  const idx = registrationsStore.findIndex((r) => r.enrollmentKey === enrollmentKey)
  if (idx === -1) {
    throw createServiceError('not-found', 'Registration record not found.')
  }

  const updated = {
    ...registrationsStore[idx],
    status: 'accepted',
    reviewedAt: new Date().toISOString(),
    reviewedBy: currentUser.uid,
  }

  registrationsStore = [
    ...registrationsStore.slice(0, idx),
    updated,
    ...registrationsStore.slice(idx + 1),
  ]

  return { ...updated }
}

export async function removeRegistration(enrollmentKey) {
  await delay(300)

  if (!currentUser || !currentIsAdmin) {
    throw createServiceError('permission-denied', 'Unauthorized')
  }

  const exists = registrationsStore.some((r) => r.enrollmentKey === enrollmentKey)
  if (!exists) {
    throw createServiceError('not-found', 'Registration record not found.')
  }

  registrationsStore = registrationsStore.filter((r) => r.enrollmentKey !== enrollmentKey)
  return { ok: true }
}
