// Unified validation & membership helpers shared by the registration form,
// services, and admin dashboard. Firestore security rules enforce the same limits.
// TBD: confirm the real study-year options and enrollment format with the club.
export const STUDY_YEARS = [
  { value: 1, label: '1st Year' },
  { value: 2, label: '2nd Year' },
  { value: 3, label: '3rd Year' },
  { value: 4, label: '4th Year' },
]

export const STUDY_YEAR_VALUES = STUDY_YEARS.map((y) => y.value)

export const FULL_NAME_MIN = 3
export const FULL_NAME_MAX = 100
export const ENROLLMENT_MIN = 3
export const ENROLLMENT_MAX = 30
export const EMAIL_MAX = 60

// Receipt limits. The security rules must use the same numbers.
export const RECEIPT_TARGET_BYTES = 250 * 1024 // we shrink the image to about this size
export const TARGET_RECEIPT_MAX_BYTES = RECEIPT_TARGET_BYTES
export const MAX_RECEIPT_CHARS = 450000 // hard limit for the data URL text
export const MAX_RECEIPT_DATA_URL_LENGTH = MAX_RECEIPT_CHARS
export const MAX_RAW_FILE_BYTES = 25 * 1024 * 1024 // refuse huge originals before we even try
export const RECEIPT_DATA_URL_PREFIX = 'data:image/jpeg;base64,'

export const ANNUAL_FEE_LKR = 400 // TBD: the club must confirm any second fee rule
export const MEMBERSHIP_DURATION_DAYS = 365
export const REGISTRATION_STATUSES = ['pending', 'accepted']

// Only UWU ICT student emails and full UWU/ICT/YY/NNN enrollment numbers are allowed
export const ICT_EMAIL_REGEX = /^ict[0-9]{4,6}@std\.uwu\.ac\.lk$/
export const ENROLLMENT_NO_REGEX = /^UWU\/ICT\/[0-9]{2}\/[0-9]{3,4}$/
export const ENROLLMENT_KEY_REGEX = /^UWU-ICT-[0-9]{2}-[0-9]{3,4}$/
export const WHATSAPP_REGEX = /^\+?[0-9]{9,15}$/
const BASE64_JPEG_REGEX = /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/

// "uwu/ict/24/001" -> enrollmentNo "UWU/ICT/24/001", key "UWU-ICT-24-001".
// A Firestore document ID cannot contain "/".
export function normalizeEnrollment(raw) {
  const cleaned = String(raw ?? '').trim().replace(/\s+/g, '').toUpperCase()
  const enrollmentNo = cleaned.replace(/-/g, '/')
  const enrollmentKey = enrollmentNo.replace(/\//g, '-')
  return { enrollmentNo, enrollmentKey }
}

export function normalizeEnrollmentKey(raw) {
  if (typeof raw !== 'string') return ''
  return normalizeEnrollment(raw).enrollmentKey
}

export function isValidEnrollment(raw) {
  const { enrollmentNo, enrollmentKey } = normalizeEnrollment(raw)
  return (
    enrollmentNo.length >= ENROLLMENT_MIN &&
    enrollmentNo.length <= ENROLLMENT_MAX &&
    enrollmentKey.length >= ENROLLMENT_MIN &&
    enrollmentKey.length <= ENROLLMENT_MAX &&
    ENROLLMENT_NO_REGEX.test(enrollmentNo)
  )
}

export function normalizeEmail(raw) {
  if (typeof raw !== 'string') return ''
  return raw.trim().toLowerCase()
}

export function isValidIctEmail(raw) {
  const email = normalizeEmail(raw)
  return email.length > 0 && email.length <= EMAIL_MAX && ICT_EMAIL_REGEX.test(email)
}

// Removes spaces, dashes and brackets: "077 123-4567" -> "0771234567"
export function normalizeWhatsapp(raw) {
  return String(raw ?? '').replace(/[\s\-()]/g, '')
}

// TBD: final WhatsApp format. For now: optional "+" and 9 to 15 digits (same as the rules draft).
export function isValidWhatsapp(raw) {
  return WHATSAPP_REGEX.test(normalizeWhatsapp(raw))
}

export function isValidFullName(raw) {
  const name = String(raw ?? '').trim().replace(/\s+/g, ' ')
  // letters (any language, including Sinhala and Tamil marks), spaces, dot, apostrophe, hyphen
  return (
    name.length >= FULL_NAME_MIN &&
    name.length <= FULL_NAME_MAX &&
    /\p{L}/u.test(name) &&
    /^[\p{L}\p{M}\s.'’-]+$/u.test(name)
  )
}

export function isValidStudyYear(value) {
  const num = Number(value)
  return Number.isInteger(num) && STUDY_YEAR_VALUES.includes(num)
}

export function isValidReceiptDataUrl(dataUrl) {
  if (typeof dataUrl !== 'string') return false
  if (dataUrl.length <= RECEIPT_DATA_URL_PREFIX.length) return false
  if (dataUrl.length > MAX_RECEIPT_CHARS) return false
  return BASE64_JPEG_REGEX.test(dataUrl)
}

// Returns an object with one message per wrong field. Empty object = everything is fine.
export function validateRegistration({
  fullName,
  enrollmentNo,
  email,
  studyYear,
  whatsapp,
  receiptDataUrl,
} = {}) {
  const errors = {}
  if (!String(fullName ?? '').trim()) errors.fullName = 'Please enter your full name.'
  else if (!isValidFullName(fullName)) errors.fullName = 'Use letters only (3 to 100 characters).'

  if (!String(enrollmentNo ?? '').trim()) errors.enrollmentNo = 'Please enter your enrollment number.'
  else if (!isValidEnrollment(enrollmentNo))
    errors.enrollmentNo = 'Use the full UWU ICT format (e.g. UWU/ICT/24/001).'

  if (!String(email ?? '').trim()) errors.email = 'Please enter your university ICT email.'
  else if (!isValidIctEmail(email))
    errors.email = 'Only UWU ICT student emails are allowed (e.g. ict24001@std.uwu.ac.lk).'

  if (!studyYear) errors.studyYear = 'Please choose your current study year.'
  else if (!isValidStudyYear(studyYear)) errors.studyYear = 'Please choose a valid study year.'

  if (!String(whatsapp ?? '').trim()) errors.whatsapp = 'Please enter your WhatsApp number.'
  else if (!isValidWhatsapp(whatsapp)) errors.whatsapp = 'Enter a valid number, for example 0771234567.'

  if (!receiptDataUrl) errors.receipt = 'Please upload your payment receipt.'
  else if (!isValidReceiptDataUrl(receiptDataUrl))
    errors.receipt = 'Please upload a valid JPEG receipt image within the size limit.'

  return errors
}

/**
 * Validate and normalize all student registration fields before submitting to Firestore.
 */
export function validateRegistrationInput(input = {}) {
  const errors = validateRegistration(input)
  const valid = Object.keys(errors).length === 0

  if (!valid) {
    return { valid: false, errors, normalized: null }
  }

  const { enrollmentNo, enrollmentKey } = normalizeEnrollment(input.enrollmentNo)

  return {
    valid: true,
    errors,
    normalized: {
      fullName: String(input.fullName).trim().replace(/\s+/g, ' '),
      enrollmentNo,
      enrollmentKey,
      email: normalizeEmail(input.email),
      studyYear: Number(input.studyYear),
      whatsapp: normalizeWhatsapp(input.whatsapp),
      receiptDataUrl: input.receiptDataUrl,
    },
  }
}

/**
 * Compute membership expiration Date (1 calendar year from approval date).
 */
export function computeMembershipExpiry(fromDate = new Date()) {
  const base = fromDate instanceof Date ? new Date(fromDate.getTime()) : new Date(fromDate)
  base.setFullYear(base.getFullYear() + 1)
  return base
}

/**
 * Compute whole days remaining until membership expiry (0 if expired, null if no expiry).
 */
export function getDaysRemaining(expiresAt, now = new Date()) {
  if (!expiresAt) return null
  const expiryTime = expiresAt instanceof Date ? expiresAt.getTime() : new Date(expiresAt).getTime()
  if (Number.isNaN(expiryTime)) return null
  const diffMs = expiryTime - now.getTime()
  if (diffMs <= 0) return 0
  return Math.ceil(diffMs / 86400000)
}
