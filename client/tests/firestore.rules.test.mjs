import assert from 'node:assert/strict'
import test from 'node:test'
import { deleteApp, initializeApp } from 'firebase/app'
import {
  connectAuthEmulator,
  createUserWithEmailAndPassword,
  getAuth,
  signInWithEmailAndPassword,
  signOut,
} from 'firebase/auth'
import {
  collection,
  connectFirestoreEmulator,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  getFirestore,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore'

const PROJECT_ID = 'iclub-uwu'
const FIRESTORE_HOST = '127.0.0.1'
const FIRESTORE_PORT = 8080
const AUTH_URL = 'http://127.0.0.1:9099'
const VALID_JPEG = 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAA=='

function createClient(name) {
  const app = initializeApp(
    {
      apiKey: 'demo-api-key',
      authDomain: `${PROJECT_ID}.firebaseapp.com`,
      projectId: PROJECT_ID,
    },
    name
  )
  const auth = getAuth(app)
  const db = getFirestore(app)
  connectAuthEmulator(auth, AUTH_URL, { disableWarnings: true })
  connectFirestoreEmulator(db, FIRESTORE_HOST, FIRESTORE_PORT)
  return { app, auth, db }
}

async function clearEmulatorData() {
  const fsRes = await fetch(
    `http://${FIRESTORE_HOST}:${FIRESTORE_PORT}/emulator/v1/projects/${PROJECT_ID}/databases/(default)/documents`,
    { method: 'DELETE' }
  )
  assert.equal(fsRes.ok, true, 'Failed to clear Firestore emulator')

  const authRes = await fetch(`${AUTH_URL}/emulator/v1/projects/${PROJECT_ID}/accounts`, {
    method: 'DELETE',
  })
  assert.equal(authRes.ok, true, 'Failed to clear Auth emulator')
}

async function seedAdminDoc(uid, email) {
  const res = await fetch(
    `http://${FIRESTORE_HOST}:${FIRESTORE_PORT}/v1/projects/${PROJECT_ID}/databases/(default)/documents/admins/${uid}`,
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
  assert.equal(res.ok, true, `Failed to seed admin doc: ${await res.text()}`)
}

async function seedRegistrationAndReceipt(key = 'UWU-CST-22-001') {
  const regRes = await fetch(
    `http://${FIRESTORE_HOST}:${FIRESTORE_PORT}/v1/projects/${PROJECT_ID}/databases/(default)/documents/registrations/${key}`,
    {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer owner',
      },
      body: JSON.stringify({
        fields: {
          fullName: { stringValue: 'Kasun Perera' },
          enrollmentNo: { stringValue: 'UWU/CST/22/001' },
          enrollmentKey: { stringValue: key },
          studyYear: { integerValue: '2' },
          whatsapp: { stringValue: '0712345678' },
          status: { stringValue: 'pending' },
          createdAt: { timestampValue: new Date().toISOString() },
        },
      }),
    }
  )
  assert.equal(regRes.ok, true, 'Failed to seed registration')

  const recRes = await fetch(
    `http://${FIRESTORE_HOST}:${FIRESTORE_PORT}/v1/projects/${PROJECT_ID}/databases/(default)/documents/receipts/${key}`,
    {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer owner',
      },
      body: JSON.stringify({
        fields: {
          enrollmentKey: { stringValue: key },
          image: { stringValue: VALID_JPEG },
          createdAt: { timestampValue: new Date().toISOString() },
        },
      }),
    }
  )
  assert.equal(recRes.ok, true, 'Failed to seed receipt')
}

async function assertDenied(promise, label) {
  let failed = false
  let code = null
  try {
    await promise
  } catch (err) {
    failed = true
    code = err?.code
  }
  assert.equal(failed, true, `Expected ${label} to be denied, but it succeeded`)
  assert.ok(
    code === 'permission-denied' || code === 'PERMISSION_DENIED',
    `Expected permission-denied for ${label}, got ${code}`
  )
}

function validRegistrationPayload(key = 'UWU-CST-22-001') {
  return {
    fullName: 'Nimali Silva',
    enrollmentNo: key.replace(/-/g, '/'),
    enrollmentKey: key,
    studyYear: 2,
    whatsapp: '+94712345678',
    status: 'pending',
    createdAt: serverTimestamp(),
  }
}

test('Firestore security rules - Section 12 complete test suite', async (t) => {
  const pubClient = createClient('public-client')
  const nonAdminClient = createClient('non-admin-client')
  const adminClient = createClient('admin-client')

  t.after(async () => {
    await Promise.all([
      deleteApp(pubClient.app),
      deleteApp(nonAdminClient.app),
      deleteApp(adminClient.app),
    ])
  })

  await clearEmulatorData()

  // Create non-admin and admin users in Auth emulator
  const nonAdminCred = await createUserWithEmailAndPassword(
    nonAdminClient.auth,
    'student@example.com',
    'StrongPass123!'
  )
  const adminCred = await createUserWithEmailAndPassword(
    adminClient.auth,
    'admin@example.com',
    'StrongAdmin123!'
  )
  await seedAdminDoc(adminCred.user.uid, 'admin@example.com')

  await t.test('1. Public creates a valid registration + receipt -> allowed', async () => {
    await signOut(pubClient.auth)
    const key = 'UWU-CST-22-101'
    const batch = writeBatch(pubClient.db)
    batch.set(doc(pubClient.db, 'registrations', key), validRegistrationPayload(key))
    batch.set(doc(pubClient.db, 'receipts', key), {
      enrollmentKey: key,
      image: VALID_JPEG,
      createdAt: serverTimestamp(),
    })
    await batch.commit()
  })

  await t.test('2. Public registers with an existing enrollment key -> denied', async () => {
    const key = 'UWU-CST-22-101'
    const batch = writeBatch(pubClient.db)
    batch.set(doc(pubClient.db, 'registrations', key), validRegistrationPayload(key))
    batch.set(doc(pubClient.db, 'receipts', key), {
      enrollmentKey: key,
      image: VALID_JPEG,
      createdAt: serverTimestamp(),
    })
    await assertDenied(batch.commit(), 'duplicate registration')
  })

  await t.test('3. Public reads any registration or receipt -> denied', async () => {
    await assertDenied(getDoc(doc(pubClient.db, 'registrations', 'UWU-CST-22-101')), 'public get registration')
    await assertDenied(getDoc(doc(pubClient.db, 'receipts', 'UWU-CST-22-101')), 'public get receipt')
  })

  await t.test('4. Public lists registrations -> denied', async () => {
    await assertDenied(getDocs(collection(pubClient.db, 'registrations')), 'public list registrations')
  })

  await t.test('5. Public updates or deletes anything -> denied', async () => {
    await assertDenied(
      updateDoc(doc(pubClient.db, 'registrations', 'UWU-CST-22-101'), { status: 'accepted' }),
      'public update registration'
    )
    await assertDenied(
      deleteDoc(doc(pubClient.db, 'registrations', 'UWU-CST-22-101')),
      'public delete registration'
    )
    await assertDenied(
      deleteDoc(doc(pubClient.db, 'receipts', 'UWU-CST-22-101')),
      'public delete receipt'
    )
  })

  await t.test('6. Public sends status: "accepted" on create -> denied', async () => {
    const key = 'UWU-CST-22-102'
    const batch = writeBatch(pubClient.db)
    batch.set(doc(pubClient.db, 'registrations', key), {
      ...validRegistrationPayload(key),
      status: 'accepted',
    })
    batch.set(doc(pubClient.db, 'receipts', key), {
      enrollmentKey: key,
      image: VALID_JPEG,
      createdAt: serverTimestamp(),
    })
    await assertDenied(batch.commit(), 'status accepted on create')
  })

  await t.test('7. Public sends an extra field -> denied', async () => {
    const key = 'UWU-CST-22-103'
    const batch = writeBatch(pubClient.db)
    batch.set(doc(pubClient.db, 'registrations', key), {
      ...validRegistrationPayload(key),
      role: 'admin',
    })
    batch.set(doc(pubClient.db, 'receipts', key), {
      enrollmentKey: key,
      image: VALID_JPEG,
      createdAt: serverTimestamp(),
    })
    await assertDenied(batch.commit(), 'extra field on registration')
  })

  await t.test('8. Public sends a receipt bigger than the limit -> denied', async () => {
    const key = 'UWU-CST-22-104'
    const oversized = `data:image/jpeg;base64,${'A'.repeat(450000)}`
    const batch = writeBatch(pubClient.db)
    batch.set(doc(pubClient.db, 'registrations', key), validRegistrationPayload(key))
    batch.set(doc(pubClient.db, 'receipts', key), {
      enrollmentKey: key,
      image: oversized,
      createdAt: serverTimestamp(),
    })
    await assertDenied(batch.commit(), 'oversized receipt')
  })

  await t.test('9. Public sends a receipt that is not data:image/jpeg;base64,... -> denied', async () => {
    const key = 'UWU-CST-22-105'
    const batch = writeBatch(pubClient.db)
    batch.set(doc(pubClient.db, 'registrations', key), validRegistrationPayload(key))
    batch.set(doc(pubClient.db, 'receipts', key), {
      enrollmentKey: key,
      image: 'data:image/png;base64,iVBORw0KGgo=',
      createdAt: serverTimestamp(),
    })
    await assertDenied(batch.commit(), 'non-jpeg receipt')
  })

  await t.test('10. Public sends a receipt with no registration in the same batch -> denied', async () => {
    const key = 'UWU-CST-22-106'
    await assertDenied(
      setDoc(doc(pubClient.db, 'receipts', key), {
        enrollmentKey: key,
        image: VALID_JPEG,
        createdAt: serverTimestamp(),
      }),
      'orphan receipt'
    )
  })

  await t.test('11. Public tries to write to admins -> denied', async () => {
    await assertDenied(
      setDoc(doc(pubClient.db, 'admins', 'fake-admin'), {
        email: 'hacker@example.com',
        createdAt: serverTimestamp(),
      }),
      'public write to admins'
    )
  })

  await t.test('12. Logged-in user who is NOT in admins reads data -> denied', async () => {
    await signInWithEmailAndPassword(nonAdminClient.auth, 'student@example.com', 'StrongPass123!')
    assert.equal(nonAdminClient.auth.currentUser.uid, nonAdminCred.user.uid)

    await assertDenied(
      getDocs(collection(nonAdminClient.db, 'registrations')),
      'non-admin list registrations'
    )
    await assertDenied(
      getDoc(doc(nonAdminClient.db, 'receipts', 'UWU-CST-22-101')),
      'non-admin get receipt'
    )
    await assertDenied(
      getDoc(doc(nonAdminClient.db, 'admins', adminCred.user.uid)),
      'non-admin read admin doc'
    )
  })

  await t.test('13. Admin lists registrations -> allowed', async () => {
    await signInWithEmailAndPassword(adminClient.auth, 'admin@example.com', 'StrongAdmin123!')
    const snap = await getDocs(collection(adminClient.db, 'registrations'))
    assert.equal(snap.empty, false)
  })

  await t.test('14. Admin reads a receipt -> allowed (and list receipts -> denied)', async () => {
    const recSnap = await getDoc(doc(adminClient.db, 'receipts', 'UWU-CST-22-101'))
    assert.equal(recSnap.exists(), true)
    assert.equal(recSnap.data().image, VALID_JPEG)

    await assertDenied(getDocs(collection(adminClient.db, 'receipts')), 'admin list receipts')
  })

  await t.test('15. Admin accepts (changes only status, reviewedAt, reviewedBy) -> allowed', async () => {
    await updateDoc(doc(adminClient.db, 'registrations', 'UWU-CST-22-101'), {
      status: 'accepted',
      reviewedAt: serverTimestamp(),
      reviewedBy: adminCred.user.uid,
    })
    const updated = await getDoc(doc(adminClient.db, 'registrations', 'UWU-CST-22-101'))
    assert.equal(updated.data().status, 'accepted')
  })

  await t.test('16. Admin changes fullName -> denied', async () => {
    await assertDenied(
      updateDoc(doc(adminClient.db, 'registrations', 'UWU-CST-22-101'), {
        fullName: 'Tampered Name',
      }),
      'admin change fullName'
    )
  })

  await t.test('17. Admin removes (deletes registration and receipt) -> allowed', async () => {
    await seedRegistrationAndReceipt('UWU-CST-22-999')
    const batch = writeBatch(adminClient.db)
    batch.delete(doc(adminClient.db, 'registrations', 'UWU-CST-22-999'))
    batch.delete(doc(adminClient.db, 'receipts', 'UWU-CST-22-999'))
    await batch.commit()

    const regAfter = await getDoc(doc(adminClient.db, 'registrations', 'UWU-CST-22-999'))
    const recAfter = await getDoc(doc(adminClient.db, 'receipts', 'UWU-CST-22-999'))
    assert.equal(regAfter.exists(), false)
    assert.equal(recAfter.exists(), false)
  })
})
