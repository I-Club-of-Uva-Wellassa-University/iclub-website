import assert from 'node:assert/strict'
import test from 'node:test'
import {
  MAX_RECEIPT_CHARS,
  computeMembershipExpiry,
  getDaysRemaining,
  isValidEnrollment,
  isValidIctEmail,
  isValidWhatsapp,
  normalizeEmail,
  normalizeEnrollment,
  normalizeEnrollmentKey,
  normalizeWhatsapp,
  validateRegistrationInput,
} from '../src/features/register/formValidation.js'
import { buildMembersBackupCsv, buildRegistrationsCsv } from '../src/services/exportService.js'

test('normalizeEnrollment & isValidEnrollment enforce full UWU/ICT/YY/NNN format', () => {
  assert.deepEqual(normalizeEnrollment('  uwu/ict/24/001 '), {
    enrollmentNo: 'UWU/ICT/24/001',
    enrollmentKey: 'UWU-ICT-24-001',
  })
  assert.equal(normalizeEnrollmentKey('uwu / ict / 22 / 045'), 'UWU-ICT-22-045')
  assert.equal(normalizeEnrollmentKey('uwu-ict-23-009'), 'UWU-ICT-23-009')

  assert.equal(isValidEnrollment('UWU/ICT/24/001'), true)
  assert.equal(isValidEnrollment('uwu/ict/22/105'), true)
  assert.equal(isValidEnrollment('ICT/24/001'), false)
  assert.equal(isValidEnrollment('UWU/CST/24/001'), false)
  assert.equal(isValidEnrollment('UWU/ICT/2024/001'), false)
})

test('isValidIctEmail allows only UWU ICT student emails with @std.uwu.ac.lk domain', () => {
  assert.equal(normalizeEmail(' ICT24001@STD.UWU.AC.LK '), 'ict24001@std.uwu.ac.lk')
  assert.equal(isValidIctEmail('ict24001@std.uwu.ac.lk'), true)
  assert.equal(isValidIctEmail('ICT21001@std.uwu.ac.lk'), true)

  // Non-ICT degrees or wrong domains must be rejected
  assert.equal(isValidIctEmail('cst24001@std.uwu.ac.lk'), false)
  assert.equal(isValidIctEmail('iit24001@std.uwu.ac.lk'), false)
  assert.equal(isValidIctEmail('ict24001@gmail.com'), false)
  assert.equal(isValidIctEmail('ict24001@uwu.ac.lk'), false)
  assert.equal(isValidIctEmail('ict24001@std.uwu.ac.lk.evil.com'), false)
  assert.equal(isValidIctEmail('student@std.uwu.ac.lk'), false)
})

test('isValidWhatsapp validates normalized phone formats', () => {
  assert.equal(normalizeWhatsapp(' 071 (234)-5678 '), '0712345678')
  assert.equal(isValidWhatsapp('0712345678'), true)
  assert.equal(isValidWhatsapp('+94712345678'), true)
  assert.equal(isValidWhatsapp('12345'), false)
  assert.equal(isValidWhatsapp('abc1234567'), false)
})

test('validateRegistrationInput accepts valid payload and rejects invalid fields', () => {
  const validReceipt = 'data:image/jpeg;base64,/9j/4AAQSkZJRg=='
  const ok = validateRegistrationInput({
    fullName: '  Kasun Perera  ',
    enrollmentNo: ' uwu/ict/24/001 ',
    email: ' ICT24001@std.uwu.ac.lk ',
    studyYear: 2,
    whatsapp: '+94 71 234 5678',
    receiptDataUrl: validReceipt,
  })

  assert.equal(ok.valid, true)
  assert.equal(ok.normalized.enrollmentKey, 'UWU-ICT-24-001')
  assert.equal(ok.normalized.enrollmentNo, 'UWU/ICT/24/001')
  assert.equal(ok.normalized.email, 'ict24001@std.uwu.ac.lk')
  assert.equal(ok.normalized.whatsapp, '+94712345678')

  const bad = validateRegistrationInput({
    fullName: 'Al',
    enrollmentNo: 'ICT/24/001',
    email: 'cst24001@std.uwu.ac.lk',
    studyYear: 9,
    whatsapp: 'invalid',
    receiptDataUrl: 'data:image/png;base64,' + 'A'.repeat(MAX_RECEIPT_CHARS),
  })
  assert.equal(bad.valid, false)
  assert.ok(bad.errors.fullName)
  assert.ok(bad.errors.enrollmentNo)
  assert.ok(bad.errors.email)
  assert.ok(bad.errors.studyYear)
  assert.ok(bad.errors.whatsapp)
  assert.ok(bad.errors.receipt)
})

test('computeMembershipExpiry and getDaysRemaining handle 1-year expiry and auto-expiration', () => {
  const approvedAt = new Date('2026-12-18T00:00:00.000Z')
  const expiresAt = computeMembershipExpiry(approvedAt)
  assert.equal(expiresAt.toISOString(), '2027-12-18T00:00:00.000Z')

  assert.equal(getDaysRemaining(expiresAt, approvedAt), 365)
  assert.equal(getDaysRemaining(expiresAt, new Date('2027-12-17T00:00:00.000Z')), 1)
  assert.equal(getDaysRemaining(expiresAt, new Date('2027-12-18T00:00:00.000Z')), 0)
  assert.equal(getDaysRemaining(expiresAt, new Date('2028-01-01T00:00:00.000Z')), 0)
})

test('buildRegistrationsCsv and buildMembersBackupCsv format rows without receipts', () => {
  const csv = buildRegistrationsCsv([
    {
      enrollmentNo: 'UWU/ICT/24/001',
      enrollmentKey: 'UWU-ICT-24-001',
      fullName: 'Kasun "KP" Perera',
      email: 'ict24001@std.uwu.ac.lk',
      studyYear: 2,
      whatsapp: '+94712345678',
      status: 'accepted',
      createdAt: '2026-12-17T10:00:00.000Z',
      reviewedAt: '2026-12-17T11:00:00.000Z',
      expiresAt: '2027-12-17T11:00:00.000Z',
      daysRemaining: 365,
      reviewedBy: 'admin-uid-1',
    },
  ])

  const lines = csv.split('\r\n')
  assert.equal(lines.length, 2)
  assert.match(lines[0], /"Email".*"Expires At","Days Remaining"/)
  assert.match(lines[1], /"ict24001@std\.uwu\.ac\.lk"/)
  assert.match(lines[1], /"365"/)

  const backupCsv = buildMembersBackupCsv([
    {
      enrollmentNo: 'UWU/ICT/24/001',
      enrollmentKey: 'UWU-ICT-24-001',
      fullName: 'Kasun Perera',
      email: 'ict24001@std.uwu.ac.lk',
      studyYear: 2,
      whatsapp: '+94712345678',
      status: 'active',
      approvedAt: '2026-12-17T11:00:00.000Z',
      expiresAt: '2027-12-17T11:00:00.000Z',
      daysRemaining: 0,
      approvedBy: 'admin-uid-1',
    },
  ])
  const backupLines = backupCsv.split('\r\n')
  assert.equal(backupLines.length, 2)
  assert.match(backupLines[1], /"expired"/)
})
