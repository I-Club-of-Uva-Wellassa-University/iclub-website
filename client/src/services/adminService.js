import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
} from 'firebase/auth'
import {
  Timestamp,
  collection,
  doc,
  getCountFromServer,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  startAfter,
  where,
  writeBatch,
} from 'firebase/firestore'
import { auth, db } from '../lib/firebase.js'
import {
  computeMembershipExpiry,
  getDaysRemaining,
  normalizeEnrollmentKey,
} from '../features/register/formValidation.js'

const DEFAULT_PAGE_SIZE = 25

function createAdminError(code, message) {
  const error = new Error(message)
  error.code = code
  return error
}

function toPlainUser(user) {
  if (!user) return null
  return {
    uid: user.uid,
    email: user.email ?? '',
  }
}

function toIsoString(value) {
  if (!value) return null
  if (typeof value.toDate === 'function') {
    return value.toDate().toISOString()
  }
  if (value instanceof Date) {
    return value.toISOString()
  }
  return null
}

function toPlainRegistration(docSnap) {
  const data = docSnap.data()
  const expiresAt = toIsoString(data.expiresAt)
  return {
    enrollmentKey: data.enrollmentKey ?? docSnap.id,
    enrollmentNo: data.enrollmentNo ?? '',
    fullName: data.fullName ?? '',
    email: data.email ?? '',
    studyYear: data.studyYear ?? null,
    whatsapp: data.whatsapp ?? '',
    status: data.status ?? 'pending',
    createdAt: toIsoString(data.createdAt),
    reviewedAt: toIsoString(data.reviewedAt),
    reviewedBy: data.reviewedBy ?? null,
    expiresAt,
    daysRemaining: getDaysRemaining(expiresAt),
  }
}

function toPlainMemberBackup(docSnap) {
  const data = docSnap.data()
  const expiresAt = toIsoString(data.expiresAt)
  const daysRemaining = getDaysRemaining(expiresAt)
  return {
    enrollmentKey: data.enrollmentKey ?? docSnap.id,
    enrollmentNo: data.enrollmentNo ?? '',
    fullName: data.fullName ?? '',
    email: data.email ?? '',
    studyYear: data.studyYear ?? null,
    whatsapp: data.whatsapp ?? '',
    status: daysRemaining === 0 ? 'expired' : data.status ?? 'active',
    approvedAt: toIsoString(data.approvedAt),
    expiresAt,
    daysRemaining,
    approvedBy: data.approvedBy ?? null,
  }
}

async function checkIsAdmin(uid) {
  if (!uid) return false
  try {
    const adminSnap = await getDoc(doc(db, 'admins', uid))
    return adminSnap.exists()
  } catch {
    return false
  }
}

/**
 * Sign in an admin user and verify they are listed in `admins/{uid}`.
 */
export async function adminSignIn(email, password) {
  if (typeof email !== 'string' || !email.trim() || typeof password !== 'string' || !password) {
    throw createAdminError('invalid-input', 'Email and password are required.')
  }

  const credential = await signInWithEmailAndPassword(auth, email.trim(), password)
  const isAdmin = await checkIsAdmin(credential.user.uid)

  if (!isAdmin) {
    await signOut(auth)
    throw createAdminError('not-admin', 'This account does not have admin access.')
  }

  return toPlainUser(credential.user)
}

export async function adminSignOut() {
  await signOut(auth)
}

/**
 * Listen for auth state changes and check admin status.
 * Calls callback(user | null, isAdmin: boolean) with plain user data.
 * Returns the unsubscribe function.
 */
export function onAdminChange(callback) {
  return onAuthStateChanged(auth, async (user) => {
    if (!user) {
      callback(null, false)
      return
    }
    const isAdmin = await checkIsAdmin(user.uid)
    callback(toPlainUser(user), isAdmin)
  })
}

/**
 * List student registrations with optional studyYear, status, enrollment prefix search, and cursor pagination.
 * Returns { items, nextCursor } where every item and cursor is plain JSON-serializable data.
 */
export async function listRegistrations({
  studyYear,
  status,
  search,
  pageSize = DEFAULT_PAGE_SIZE,
  cursor = null,
} = {}) {
  const safePageSize = Number.isInteger(pageSize) && pageSize > 0 ? Math.min(pageSize, 100) : DEFAULT_PAGE_SIZE
  const constraints = []

  if (
    studyYear !== undefined &&
    studyYear !== null &&
    studyYear !== '' &&
    studyYear !== 'all'
  ) {
    const parsedYear = Number(studyYear)
    if (Number.isInteger(parsedYear)) {
      constraints.push(where('studyYear', '==', parsedYear))
    }
  }

  if (status && status !== 'all') {
    constraints.push(where('status', '==', status))
  }

  const searchPrefix = typeof search === 'string' ? normalizeEnrollmentKey(search) : ''

  if (searchPrefix) {
    constraints.push(where('enrollmentKey', '>=', searchPrefix))
    constraints.push(where('enrollmentKey', '<=', `${searchPrefix}\uf8ff`))
    constraints.push(orderBy('enrollmentKey', 'asc'))

    if (cursor?.enrollmentKey) {
      constraints.push(startAfter(cursor.enrollmentKey))
    }
  } else {
    constraints.push(orderBy('createdAt', 'desc'))

    if (cursor && typeof cursor.seconds === 'number' && typeof cursor.nanoseconds === 'number') {
      constraints.push(startAfter(new Timestamp(cursor.seconds, cursor.nanoseconds)))
    }
  }

  constraints.push(limit(safePageSize + 1))

  const snap = await getDocs(query(collection(db, 'registrations'), ...constraints))
  const hasMore = snap.docs.length > safePageSize
  const pageDocs = hasMore ? snap.docs.slice(0, safePageSize) : snap.docs
  const items = pageDocs.map(toPlainRegistration)

  let nextCursor = null
  if (hasMore && pageDocs.length > 0) {
    const lastDoc = pageDocs[pageDocs.length - 1]
    const lastData = lastDoc.data()
    if (searchPrefix) {
      nextCursor = { enrollmentKey: lastData.enrollmentKey ?? lastDoc.id }
    } else if (lastData.createdAt) {
      nextCursor = {
        seconds: lastData.createdAt.seconds,
        nanoseconds: lastData.createdAt.nanoseconds,
      }
    }
  }

  return { items, nextCursor }
}

/**
 * Fetch summary counts (total, pending, accepted) using server-side aggregation
 * without downloading registration documents.
 */
export async function getRegistrationCounts() {
  const registrationsRef = collection(db, 'registrations')
  const [totalSnap, pendingSnap, acceptedSnap] = await Promise.all([
    getCountFromServer(registrationsRef),
    getCountFromServer(query(registrationsRef, where('status', '==', 'pending'))),
    getCountFromServer(query(registrationsRef, where('status', '==', 'accepted'))),
  ])

  return {
    total: totalSnap.data().count,
    pending: pendingSnap.data().count,
    accepted: acceptedSnap.data().count,
  }
}

/**
 * Fetch the receipt data URL string for a given enrollment key.
 * Returns the data URL string, or null if not found.
 */
export async function getReceipt(enrollmentKey) {
  const key = normalizeEnrollmentKey(enrollmentKey)
  if (!key) {
    throw createAdminError('invalid-input', 'Invalid enrollment key.')
  }

  const snap = await getDoc(doc(db, 'receipts', key))
  if (!snap.exists()) return null
  return snap.data().image ?? null
}

/**
 * Mark a registration as accepted, set automatic 1-year expiration,
 * and write a separate backup record in `members/{enrollmentKey}` atomically.
 */
export async function acceptRegistration(enrollmentKey) {
  const key = normalizeEnrollmentKey(enrollmentKey)
  if (!key) {
    throw createAdminError('invalid-input', 'Invalid enrollment key.')
  }

  const currentUser = auth.currentUser
  if (!currentUser) {
    throw createAdminError('unauthenticated', 'Admin sign-in is required.')
  }

  const regRef = doc(db, 'registrations', key)
  const regSnap = await getDoc(regRef)
  if (!regSnap.exists()) {
    throw createAdminError('not-found', 'Registration record not found.')
  }

  const regData = regSnap.data()
  const expiresAtTs = Timestamp.fromDate(computeMembershipExpiry(new Date()))
  const memberRef = doc(db, 'members', key)
  const auditRef = doc(collection(db, 'audit_logs'))

  const batch = writeBatch(db)
  batch.update(regRef, {
    status: 'accepted',
    reviewedAt: serverTimestamp(),
    reviewedBy: currentUser.uid,
    expiresAt: expiresAtTs,
  })
  batch.set(memberRef, {
    enrollmentKey: key,
    enrollmentNo: regData.enrollmentNo ?? '',
    fullName: regData.fullName ?? '',
    email: regData.email ?? '',
    studyYear: regData.studyYear ?? null,
    whatsapp: regData.whatsapp ?? '',
    status: 'active',
    approvedAt: serverTimestamp(),
    expiresAt: expiresAtTs,
    approvedBy: currentUser.uid,
  })
  batch.set(auditRef, {
    action: 'accept',
    enrollmentKey: key,
    enrollmentNo: regData.enrollmentNo ?? '',
    email: regData.email ?? '',
    performedBy: currentUser.uid,
    performedAt: serverTimestamp(),
  })

  await batch.commit()

  const updatedSnap = await getDoc(regRef)
  return {
    ok: true,
    ...(updatedSnap.exists()
      ? toPlainRegistration(updatedSnap)
      : {
          enrollmentKey: key,
          status: 'accepted',
          expiresAt: expiresAtTs.toDate().toISOString(),
          daysRemaining: getDaysRemaining(expiresAtTs.toDate()),
        }),
  }
}

/**
 * List approved member backup records from `members` collection.
 */
export async function listMembersBackup() {
  const snap = await getDocs(query(collection(db, 'members'), orderBy('expiresAt', 'asc')))
  return snap.docs.map(toPlainMemberBackup)
}

/**
 * Remove an unapproved (pending) registration and its receipt in one atomic batch,
 * recording an immutable audit log entry. Approved registrations and member backups
 * cannot be deleted.
 */
export async function removeRegistration(enrollmentKey) {
  const key = normalizeEnrollmentKey(enrollmentKey)
  if (!key) {
    throw createAdminError('invalid-input', 'Invalid enrollment key.')
  }

  const currentUser = auth.currentUser
  if (!currentUser) {
    throw createAdminError('unauthenticated', 'Admin sign-in is required.')
  }

  const regRef = doc(db, 'registrations', key)
  const regSnap = await getDoc(regRef)
  if (!regSnap.exists()) {
    throw createAdminError('not-found', 'Registration record not found.')
  }

  const regData = regSnap.data()
  if (regData.status === 'accepted') {
    throw createAdminError(
      'cannot-delete-accepted',
      'Approved registrations cannot be deleted.'
    )
  }

  const batch = writeBatch(db)
  batch.delete(regRef)
  batch.delete(doc(db, 'receipts', key))
  batch.set(doc(collection(db, 'audit_logs')), {
    action: 'remove_pending',
    enrollmentKey: key,
    enrollmentNo: regData.enrollmentNo ?? '',
    email: regData.email ?? '',
    performedBy: currentUser.uid,
    performedAt: serverTimestamp(),
  })
  await batch.commit()

  return { ok: true }
}
