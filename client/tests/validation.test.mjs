import assert from 'node:assert/strict'
import test from 'node:test'
import {
  MAX_RECEIPT_DATA_URL_LENGTH,
  isValidWhatsapp,
  normalizeEnrollment,
  normalizeWhatsapp,
  validateRegistrationInput,
} from '../src/shared/validation.js'
import { buildRegistrationsCsv } from '../src/services/exportService.js'

test('normalizeEnrollment trims, uppercases, and replaces slashes with dashes', () => {
  assert.equal(normalizeEnrollment('  abc/21/001 '), 'ABC-21-001')
  assert.equal(normalizeEnrollment('UWU/CST/22/045'), 'UWU-CST-22-045')
  assert.equal(normalizeEnrollment('uwu-iit-23-009'), 'UWU-IIT-23-009')
})

test('isValidWhatsapp validates normalized phone formats', () => {
  assert.equal(normalizeWhatsapp(' 071 234-5678 '), '0712345678')
  assert.equal(isValidWhatsapp('0712345678'), true)
  assert.equal(isValidWhatsapp('+94712345678'), true)
  assert.equal(isValidWhatsapp('12345'), false)
  assert.equal(isValidWhatsapp('abc1234567'), false)
})

test('validateRegistrationInput accepts valid payload and rejects invalid fields', () => {
  const validReceipt = 'data:image/jpeg;base64,/9j/4AAQSkZJRg=='
  const ok = validateRegistrationInput({
    fullName: '  Kasun Perera  ',
    enrollmentNo: ' uwu/cst/22/001 ',
    studyYear: 2,
    whatsapp: '+94 71 234 5678',
    receiptDataUrl: validReceipt,
  })

  assert.equal(ok.valid, true)
  assert.equal(ok.normalized.enrollmentKey, 'UWU-CST-22-001')
  assert.equal(ok.normalized.enrollmentNo, 'uwu/cst/22/001')
  assert.equal(ok.normalized.whatsapp, '+94712345678')

  const bad = validateRegistrationInput({
    fullName: 'Al',
    enrollmentNo: 'A',
    studyYear: 9,
    whatsapp: 'invalid',
    receiptDataUrl: 'data:image/png;base64,' + 'A'.repeat(MAX_RECEIPT_DATA_URL_LENGTH),
  })
  assert.equal(bad.valid, false)
  assert.ok(bad.errors.fullName)
  assert.ok(bad.errors.enrollmentNo)
  assert.ok(bad.errors.studyYear)
  assert.ok(bad.errors.whatsapp)
  assert.ok(bad.errors.receiptDataUrl)
})

test('buildRegistrationsCsv formats rows without receipts and escapes quotes', () => {
  const csv = buildRegistrationsCsv([
    {
      enrollmentNo: 'UWU/CST/22/001',
      enrollmentKey: 'UWU-CST-22-001',
      fullName: 'Kasun "KP" Perera',
      studyYear: 2,
      whatsapp: '+94712345678',
      status: 'accepted',
      createdAt: '2026-12-17T10:00:00.000Z',
      reviewedAt: '2026-12-17T11:00:00.000Z',
      reviewedBy: 'admin-uid-1',
    },
  ])

  const lines = csv.split('\r\n')
  assert.equal(lines.length, 2)
  assert.match(lines[0], /"Enrollment No","Enrollment Key","Full Name"/)
  assert.match(lines[1], /"Kasun ""KP"" Perera"/)
  assert.match(lines[1], /"\+94712345678"/)
})
