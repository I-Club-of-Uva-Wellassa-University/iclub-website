import assert from 'node:assert/strict'
import test from 'node:test'
import { deleteApp } from 'firebase/app'
import { createUserWithEmailAndPassword } from 'firebase/auth'
import { app, auth } from '../src/lib/firebase.js'
import {
  acceptRegistration,
  adminSignIn,
  adminSignOut,
  getReceipt,
  getRegistrationCounts,
  listRegistrations,
  removeRegistration,
  submitRegistration,
} from '../src/services/index.js'

const PROJECT_ID = 'iclub-uwu'
const FIRESTORE_URL = 'http://127.0.0.1:8080'
const AUTH_URL = 'http://127.0.0.1:9099'
const VALID_JPEG = 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAA=='

async function clearEmulators() {
  await fetch(
    `${FIRESTORE_URL}/emulator/v1/projects/${PROJECT_ID}/databases/(default)/documents`,
    { method: 'DELETE' }
  )
  await fetch(`${AUTH_URL}/emulator/v1/projects/${PROJECT_ID}/accounts`, {
    method: 'DELETE',
  })
}

async function seedAdminDoc(uid, email) {
  const res = await fetch(
    `${FIRESTORE_URL}/v1/projects/${PROJECT_ID}/databases/(default)/documents/admins/${uid}`,
    {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer owner',
      },
      body: JSON.stringify({
        fields: {
          email: { stringValue: email },
          createdAt: { timestampValue: new Date().toISOString() },
        },
      }),
    }
  )
  assert.equal(res.ok, true)
}

test('Service layer end-to-end integration against Firebase Emulators', async (t) => {
  t.after(async () => {
    await deleteApp(app)
  })
  await clearEmulators()

  // Seed 1 non-admin and 1 admin user
  await createUserWithEmailAndPassword(auth, 'service-nonadmin@example.com', 'Password123!')
  const adminCred = await createUserWithEmailAndPassword(
    auth,
    'service-admin@example.com',
    'AdminPass123!'
  )
  await seedAdminDoc(adminCred.user.uid, 'service-admin@example.com')
  await adminSignOut()

  // 1. Submit invalid input -> throws invalid-input
  await assert.rejects(
    () =>
      submitRegistration({
        fullName: 'A',
        enrollmentNo: 'UWU/CST/22/001',
        studyYear: 2,
        whatsapp: '0712345678',
        receiptDataUrl: VALID_JPEG,
      }),
    (err) => err.code === 'invalid-input'
  )

  // 2. Submit valid registrations
  const r1 = await submitRegistration({
    fullName: 'Kasun Perera',
    enrollmentNo: 'uwu/cst/22/001',
    studyYear: 2,
    whatsapp: '071 234 5678',
    receiptDataUrl: VALID_JPEG,
  })
  assert.deepEqual(r1, { ok: true })

  await submitRegistration({
    fullName: 'Amaya Fernando',
    enrollmentNo: 'UWU/IIT/21/015',
    studyYear: 3,
    whatsapp: '+94771234567',
    receiptDataUrl: VALID_JPEG,
  })

  // 3. Duplicate submission with normalized key -> duplicate-or-denied
  await assert.rejects(
    () =>
      submitRegistration({
        fullName: 'Kasun Perera',
        enrollmentNo: 'UWU/CST/22/001',
        studyYear: 2,
        whatsapp: '0712345678',
        receiptDataUrl: VALID_JPEG,
      }),
    (err) => err.code === 'duplicate-or-denied'
  )

  // 4. Non-admin sign in -> rejected with not-admin
  await assert.rejects(
    () => adminSignIn('service-nonadmin@example.com', 'Password123!'),
    (err) => err.code === 'not-admin'
  )

  // 5. Admin sign in -> succeeds
  const adminUser = await adminSignIn('service-admin@example.com', 'AdminPass123!')
  assert.equal(adminUser.uid, adminCred.user.uid)
  assert.equal(adminUser.email, 'service-admin@example.com')

  // 6. List registrations with 'all' filters, pagination & search
  const countsBefore = await getRegistrationCounts()
  assert.deepEqual(countsBefore, { total: 2, pending: 2, accepted: 0 })

  const allList = await listRegistrations({ studyYear: 'all', status: 'all', cursor: null })
  assert.equal(allList.items.length, 2)

  const page1 = await listRegistrations({ pageSize: 1 })
  assert.equal(page1.items.length, 1)
  assert.ok(page1.nextCursor)
  const page2 = await listRegistrations({ pageSize: 1, cursor: page1.nextCursor })
  assert.equal(page2.items.length, 1)
  assert.equal(page2.nextCursor, null)

  // Search by prefix (case-insensitive with slashes)
  const searched = await listRegistrations({ search: 'uwu/cst' })
  assert.equal(searched.items.length, 1)
  assert.equal(searched.items[0].enrollmentKey, 'UWU-CST-22-001')

  // Filter by studyYear
  const year3 = await listRegistrations({ studyYear: 3 })
  assert.equal(year3.items.length, 1)
  assert.equal(year3.items[0].enrollmentKey, 'UWU-IIT-21-015')

  // 7. Get receipt
  const receipt = await getReceipt('UWU/CST/22/001')
  assert.equal(receipt, VALID_JPEG)

  // 8. Accept registration returns full plain registration object
  const acceptedRow = await acceptRegistration('UWU-CST-22-001')
  assert.equal(acceptedRow.ok, true)
  assert.equal(acceptedRow.fullName, 'Kasun Perera')
  assert.equal(acceptedRow.status, 'accepted')
  assert.equal(acceptedRow.reviewedBy, adminCred.user.uid)
  assert.ok(acceptedRow.reviewedAt)

  const countsAfterAccept = await getRegistrationCounts()
  assert.deepEqual(countsAfterAccept, { total: 2, pending: 1, accepted: 1 })

  const acceptedList = await listRegistrations({ status: 'accepted' })
  assert.equal(acceptedList.items.length, 1)
  assert.equal(acceptedList.items[0].reviewedBy, adminCred.user.uid)
  assert.ok(acceptedList.items[0].reviewedAt)

  // 9. Remove registration + receipt
  await removeRegistration('UWU-CST-22-001')
  const afterRemove = await listRegistrations()
  assert.equal(afterRemove.items.length, 1)
  assert.equal(await getReceipt('UWU-CST-22-001'), null)

  await adminSignOut()
})
