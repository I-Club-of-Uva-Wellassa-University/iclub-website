export const STUDY_YEARS = [1, 2, 3, 4]

export const STUDY_YEAR_OPTIONS = [
  { value: 1, label: '1st Year' },
  { value: 2, label: '2nd Year' },
  { value: 3, label: '3rd Year' },
  { value: 4, label: '4th Year' },
]

export const FULL_NAME_MIN = 3
export const FULL_NAME_MAX = 100

export const ENROLLMENT_MIN = 3
export const ENROLLMENT_MAX = 30

export const RECEIPT_DATA_URL_PREFIX = 'data:image/jpeg;base64,'
export const MAX_RECEIPT_DATA_URL_LENGTH = 450000
export const TARGET_RECEIPT_MAX_BYTES = 300 * 1024

export const WHATSAPP_REGEX = /^\+?[0-9]{9,15}$/
export const REGISTRATION_STATUSES = ['pending', 'accepted']

const BASE64_JPEG_REGEX = /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/

/**
 * Normalize an enrollment number into a Firestore-safe document key.
 * Trims whitespace, converts to uppercase, and replaces `/` with `-`.
 */
export function normalizeEnrollment(raw) {
  if (typeof raw !== 'string') return ''
  return raw.trim().toUpperCase().replace(/\//g, '-')
}

/**
 * Normalize a WhatsApp number by trimming and removing spaces or hyphens.
 */
export function normalizeWhatsapp(raw) {
  if (typeof raw !== 'string') return ''
  return raw.trim().replace(/[\s-]/g, '')
}

export function isValidFullName(raw) {
  if (typeof raw !== 'string') return false
  const len = raw.trim().length
  return len >= FULL_NAME_MIN && len <= FULL_NAME_MAX
}

export function isValidEnrollment(raw) {
  if (typeof raw !== 'string') return false
  const trimmed = raw.trim()
  const key = normalizeEnrollment(trimmed)
  return (
    trimmed.length >= ENROLLMENT_MIN &&
    trimmed.length <= ENROLLMENT_MAX &&
    key.length >= ENROLLMENT_MIN &&
    key.length <= ENROLLMENT_MAX
  )
}

export function isValidStudyYear(year) {
  const num = Number(year)
  return Number.isInteger(num) && STUDY_YEARS.includes(num)
}

export function isValidWhatsapp(raw) {
  const normalized = normalizeWhatsapp(raw)
  return WHATSAPP_REGEX.test(normalized)
}

export function isValidReceiptDataUrl(dataUrl) {
  if (typeof dataUrl !== 'string') return false
  if (dataUrl.length <= RECEIPT_DATA_URL_PREFIX.length) return false
  if (dataUrl.length > MAX_RECEIPT_DATA_URL_LENGTH) return false
  return BASE64_JPEG_REGEX.test(dataUrl)
}

/**
 * Validate and normalize all student registration fields before submitting.
 */
export function validateRegistrationInput({
  fullName,
  enrollmentNo,
  studyYear,
  whatsapp,
  receiptDataUrl,
} = {}) {
  const errors = {}

  if (!isValidFullName(fullName)) {
    errors.fullName = `Full name must be between ${FULL_NAME_MIN} and ${FULL_NAME_MAX} characters.`
  }

  if (!isValidEnrollment(enrollmentNo)) {
    errors.enrollmentNo = `Enrollment number must be between ${ENROLLMENT_MIN} and ${ENROLLMENT_MAX} characters.`
  }

  if (!isValidStudyYear(studyYear)) {
    errors.studyYear = 'Please select a valid study year.'
  }

  if (!isValidWhatsapp(whatsapp)) {
    errors.whatsapp = 'Please enter a valid WhatsApp number (9 to 15 digits).'
  }

  if (!isValidReceiptDataUrl(receiptDataUrl)) {
    errors.receiptDataUrl = 'Please upload a valid JPEG receipt image within the size limit.'
  }

  const valid = Object.keys(errors).length === 0

  return {
    valid,
    errors,
    normalized: valid
      ? {
          fullName: fullName.trim(),
          enrollmentNo: enrollmentNo.trim(),
          enrollmentKey: normalizeEnrollment(enrollmentNo),
          studyYear: Number(studyYear),
          whatsapp: normalizeWhatsapp(whatsapp),
          receiptDataUrl,
        }
      : null,
  }
}
