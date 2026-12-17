// Form-side rules for the registration page (kept inside the form feature on purpose).
// The backend developer owns src/shared/validation.js and the Firestore rules; the rules there
// are the real protection. Keep these numbers the same as the backend rules.
// TBD: confirm the real study-year options with the club.
export const STUDY_YEARS = [
  { value: 1, label: '1st Year' },
  { value: 2, label: '2nd Year' },
  { value: 3, label: '3rd Year' },
  { value: 4, label: '4th Year' },
]

// Receipt limits. The security rules must use the same numbers.
export const RECEIPT_TARGET_BYTES = 250 * 1024 // we shrink the image to about this size
export const MAX_RECEIPT_CHARS = 450000 // hard limit for the data URL text
export const MAX_RAW_FILE_BYTES = 25 * 1024 * 1024 // refuse huge originals before we even try

export const ANNUAL_FEE_LKR = 400 // TBD: the club must confirm any second fee rule

// "ABC/21/001" -> key "ABC-21-001". A Firestore document ID cannot contain "/".
// Used everywhere, so the same student always gets the same key.
export function normalizeEnrollment(raw) {
  const enrollmentNo = String(raw ?? '').trim().replace(/\s+/g, ' ')
  const enrollmentKey = enrollmentNo.toUpperCase().replace(/\s+/g, '').replace(/\//g, '-')
  return { enrollmentNo, enrollmentKey }
}

// TBD: the real enrollment number format. For now: 3 to 30 letters, digits, "/" or "-".
export function isValidEnrollment(raw) {
  const { enrollmentNo } = normalizeEnrollment(raw)
  return enrollmentNo.length >= 3 && enrollmentNo.length <= 30 && /^[A-Za-z0-9/\- ]+$/.test(enrollmentNo)
}

// Removes spaces, dashes and brackets: "077 123-4567" -> "0771234567"
export function normalizeWhatsapp(raw) {
  return String(raw ?? '').replace(/[\s\-()]/g, '')
}

// TBD: final WhatsApp format. For now: optional "+" and 9 to 15 digits (same as the rules draft).
export function isValidWhatsapp(raw) {
  return /^\+?[0-9]{9,15}$/.test(normalizeWhatsapp(raw))
}

export function isValidFullName(raw) {
  const name = String(raw ?? '').trim().replace(/\s+/g, ' ')
  // letters (any language, including Sinhala and Tamil marks), spaces, dot, apostrophe, hyphen
  return name.length >= 3 && name.length <= 100 && /\p{L}/u.test(name) && /^[\p{L}\p{M}\s.'’-]+$/u.test(name)
}

export function isValidStudyYear(value) {
  return STUDY_YEARS.some((y) => String(y.value) === String(value))
}

// Returns an object with one message per wrong field. Empty object = everything is fine.
export function validateRegistration({ fullName, enrollmentNo, studyYear, whatsapp, receiptDataUrl }) {
  const errors = {}
  if (!String(fullName ?? '').trim()) errors.fullName = 'Please enter your full name.'
  else if (!isValidFullName(fullName)) errors.fullName = 'Use letters only (3 to 100 characters).'

  if (!String(enrollmentNo ?? '').trim()) errors.enrollmentNo = 'Please enter your enrollment number.'
  else if (!isValidEnrollment(enrollmentNo))
    errors.enrollmentNo = 'Check your enrollment number (letters, numbers, "/" or "-" only).'

  if (!studyYear) errors.studyYear = 'Please choose your current study year.'
  else if (!isValidStudyYear(studyYear)) errors.studyYear = 'Please choose a valid study year.'

  if (!String(whatsapp ?? '').trim()) errors.whatsapp = 'Please enter your WhatsApp number.'
  else if (!isValidWhatsapp(whatsapp)) errors.whatsapp = 'Enter a valid number, for example 0771234567.'

  if (!receiptDataUrl) errors.receipt = 'Please upload your payment receipt.'
  return errors
}
