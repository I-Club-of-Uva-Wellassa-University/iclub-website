import { doc, serverTimestamp, writeBatch } from 'firebase/firestore'
import { db } from '../lib/firebase.js'
import { validateRegistrationInput } from '../features/register/formValidation.js'

function createServiceError(code, message) {
  const error = new Error(message)
  error.code = code
  return error
}

function mapSubmissionError(err) {
  const firebaseCode = err?.code || ''

  if (firebaseCode === 'permission-denied' || firebaseCode === 'already-exists') {
    return createServiceError(
      'duplicate-or-denied',
      'Registration could not be saved. This enrollment number may already be registered or the input was rejected.'
    )
  }

  if (
    firebaseCode === 'unavailable' ||
    firebaseCode === 'deadline-exceeded' ||
    firebaseCode === 'failed-precondition' ||
    firebaseCode === 'aborted'
  ) {
    return createServiceError(
      'network',
      'Network error while submitting registration. Please check your connection and try again.'
    )
  }

  return createServiceError('unknown', 'An unexpected error occurred while submitting registration.')
}

/**
 * Submit a student registration and receipt image atomically in one Firestore batch.
 * Requires a valid UWU ICT university email (@std.uwu.ac.lk).
 * Resolves to { ok: true }.
 * Throws an Error with .code in ['invalid-input', 'duplicate-or-denied', 'network', 'unknown'].
 */
export async function submitRegistration({
  fullName,
  enrollmentNo,
  email,
  studyYear,
  whatsapp,
  receiptDataUrl,
}) {
  const { valid, normalized } = validateRegistrationInput({
    fullName,
    enrollmentNo,
    email,
    studyYear,
    whatsapp,
    receiptDataUrl,
  })

  if (!valid || !normalized) {
    throw createServiceError('invalid-input', 'Please check your registration details and try again.')
  }

  const batch = writeBatch(db)
  const registrationRef = doc(db, 'registrations', normalized.enrollmentKey)
  const receiptRef = doc(db, 'receipts', normalized.enrollmentKey)

  batch.set(registrationRef, {
    fullName: normalized.fullName,
    enrollmentNo: normalized.enrollmentNo,
    enrollmentKey: normalized.enrollmentKey,
    email: normalized.email,
    studyYear: normalized.studyYear,
    whatsapp: normalized.whatsapp,
    status: 'pending',
    createdAt: serverTimestamp(),
  })

  batch.set(receiptRef, {
    enrollmentKey: normalized.enrollmentKey,
    image: normalized.receiptDataUrl,
    createdAt: serverTimestamp(),
  })

  try {
    await batch.commit()
    return { ok: true }
  } catch (err) {
    throw mapSubmissionError(err)
  }
}
