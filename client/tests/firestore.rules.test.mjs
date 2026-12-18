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
  Timestamp,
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

async function seedRegistrationAndReceipt(key = 'UWU-ICT-24-001') {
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
          enrollmentNo: { stringValue: 'UWU/ICT/24/001' },
          enrollmentKey: { stringValue: key },
          email: { stringValue: 'ict24001@std.uwu.ac.lk' },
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

function oneYearFromNowTimestamp() {
  const d = new Date()
  d.setFullYear(d.getFullYear() + 1)
  return Timestamp.fromDate(d)
}

function validRegistrationPayload(key = 'UWU-ICT-24-001', email = 'ict24001@std.uwu.ac.lk') {
  return {
    fullName: 'Nimali Silva',
    enrollmentNo: key.replace(/-/g, '/'),
    enrollmentKey: key,
    email,
    studyYear: 2,
    whatsapp: '+94712345678',
    status: 'pending',
    createdAt: serverTimestamp(),
  }
}

test('Firestore security rules - Section 12 + ICT email + 1-year expiry + members backup', async (t) => {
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

  await t.test('1. Public creates a valid registration + receipt with ICT email -> allowed', async () => {
    await signOut(pubClient.auth)
    const key = 'UWU-ICT-24-101'
    const batch = writeBatch(pubClient.db)
    batch.set(
      doc(pubClient.db, 'registrations', key),
      validRegistrationPayload(key, 'ict24101@std.uwu.ac.lk')
    )
    batch.set(doc(pubClient.db, 'receipts', key), {
      enrollmentKey: key,
      image: VALID_JPEG,
      createdAt: serverTimestamp(),
    })
    await batch.commit()
  })

  await t.test('2. Public registers with an existing enrollment key -> denied', async () => {
    const key = 'UWU-ICT-24-101'
    const batch = writeBatch(pubClient.db)
    batch.set(doc(pubClient.db, 'registrations', key), validRegistrationPayload(key))
    batch.set(doc(pubClient.db, 'receipts', key), {
      enrollmentKey: key,
      image: VALID_JPEG,
      createdAt: serverTimestamp(),
    })
    await assertDenied(batch.commit(), 'duplicate registration')
  })

  await t.test('3. Public reads any registration, receipt, or members backup -> denied', async () => {
    await assertDenied(getDoc(doc(pubClient.db, 'registrations', 'UWU-ICT-24-101')), 'public get registration')
    await assertDenied(getDoc(doc(pubClient.db, 'receipts', 'UWU-ICT-24-101')), 'public get receipt')
    await assertDenied(getDocs(collection(pubClient.db, 'members')), 'public list members')
  })

  await t.test('4. Public lists registrations -> denied', async () => {
    await assertDenied(getDocs(collection(pubClient.db, 'registrations')), 'public list registrations')
  })

  await t.test('5. Public updates or deletes anything -> denied', async () => {
    await assertDenied(
      updateDoc(doc(pubClient.db, 'registrations', 'UWU-ICT-24-101'), { status: 'accepted' }),
      'public update registration'
    )
    await assertDenied(
      deleteDoc(doc(pubClient.db, 'registrations', 'UWU-ICT-24-101')),
      'public delete registration'
    )
    await assertDenied(
      deleteDoc(doc(pubClient.db, 'receipts', 'UWU-ICT-24-101')),
      'public delete receipt'
    )
  })

  await t.test('6. Public sends status: "accepted" on create -> denied', async () => {
    const key = 'UWU-ICT-24-102'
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
    const key = 'UWU-ICT-24-103'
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
    const key = 'UWU-ICT-24-104'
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
    const key = 'UWU-ICT-24-105'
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
    const key = 'UWU-ICT-24-106'
    await assertDenied(
      setDoc(doc(pubClient.db, 'receipts', key), {
        enrollmentKey: key,
        image: VALID_JPEG,
        createdAt: serverTimestamp(),
      }),
      'orphan receipt'
    )
  })

  await t.test('11. Public tries to write to admins or members -> denied', async () => {
    await assertDenied(
      setDoc(doc(pubClient.db, 'admins', 'fake-admin'), {
        email: 'hacker@example.com',
        createdAt: serverTimestamp(),
      }),
      'public write to admins'
    )
    await assertDenied(
      setDoc(doc(pubClient.db, 'members', 'UWU-ICT-24-999'), {
        enrollmentKey: 'UWU-ICT-24-999',
        enrollmentNo: 'UWU/ICT/24/999',
        fullName: 'Hacker',
        email: 'ict24999@std.uwu.ac.lk',
        studyYear: 2,
        whatsapp: '0712345678',
        status: 'active',
        approvedAt: serverTimestamp(),
        expiresAt: oneYearFromNowTimestamp(),
        approvedBy: 'fake',
      }),
      'public write to members'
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
      getDocs(collection(nonAdminClient.db, 'members')),
      'non-admin list members'
    )
    await assertDenied(
      getDoc(doc(nonAdminClient.db, 'receipts', 'UWU-ICT-24-101')),
      'non-admin get receipt'
    )
    await assertDenied(
      getDoc(doc(nonAdminClient.db, 'admins', adminCred.user.uid)),
      'non-admin read admin doc'
    )
  })

  await t.test('13. Public submits non-ICT degree, short enrollment, or non-UWU email -> denied', async () => {
    for (const badEmail of ['cst24107@std.uwu.ac.lk', 'ict24107@gmail.com', 'ict24107@uwu.ac.lk']) {
      const key = 'UWU-ICT-24-107'
      const batch = writeBatch(pubClient.db)
      batch.set(doc(pubClient.db, 'registrations', key), validRegistrationPayload(key, badEmail))
      batch.set(doc(pubClient.db, 'receipts', key), {
        enrollmentKey: key,
        image: VALID_JPEG,
        createdAt: serverTimestamp(),
      })
      await assertDenied(batch.commit(), `invalid email ${badEmail}`)
    }

    for (const [badKey, badNo] of [
      ['ICT-24-108', 'ICT/24/108'],
      ['UWU-CST-24-108', 'UWU/CST/24/108'],
    ]) {
      const batch = writeBatch(pubClient.db)
      batch.set(doc(pubClient.db, 'registrations', badKey), {
        ...validRegistrationPayload(badKey, 'ict24108@std.uwu.ac.lk'),
        enrollmentNo: badNo,
      })
      batch.set(doc(pubClient.db, 'receipts', badKey), {
        enrollmentKey: badKey,
        image: VALID_JPEG,
        createdAt: serverTimestamp(),
      })
      await assertDenied(batch.commit(), `invalid enrollment ${badNo}`)
    }
  })

  await t.test('14. Admin lists registrations -> allowed', async () => {
    await signInWithEmailAndPassword(adminClient.auth, 'admin@example.com', 'StrongAdmin123!')
    const snap = await getDocs(collection(adminClient.db, 'registrations'))
    assert.equal(snap.empty, false)
  })

  await t.test('15. Admin reads a receipt -> allowed (and list receipts -> denied)', async () => {
    const recSnap = await getDoc(doc(adminClient.db, 'receipts', 'UWU-ICT-24-101'))
    assert.equal(recSnap.exists(), true)
    assert.equal(recSnap.data().image, VALID_JPEG)

    await assertDenied(getDocs(collection(adminClient.db, 'receipts')), 'admin list receipts')
  })

  await t.test('16. Admin accepts with 1-year expiry + writes members backup -> allowed', async () => {
    const expiryTs = oneYearFromNowTimestamp()
    const batch = writeBatch(adminClient.db)
    batch.update(doc(adminClient.db, 'registrations', 'UWU-ICT-24-101'), {
      status: 'accepted',
      reviewedAt: serverTimestamp(),
      reviewedBy: adminCred.user.uid,
      expiresAt: expiryTs,
    })
    batch.set(doc(adminClient.db, 'members', 'UWU-ICT-24-101'), {
      enrollmentKey: 'UWU-ICT-24-101',
      enrollmentNo: 'UWU/ICT/24/101',
      fullName: 'Nimali Silva',
      email: 'ict24101@std.uwu.ac.lk',
      studyYear: 2,
      whatsapp: '+94712345678',
      status: 'active',
      approvedAt: serverTimestamp(),
      expiresAt: expiryTs,
      approvedBy: adminCred.user.uid,
    })
    await batch.commit()

    const updated = await getDoc(doc(adminClient.db, 'registrations', 'UWU-ICT-24-101'))
    assert.equal(updated.data().status, 'accepted')
    const memberSnap = await getDoc(doc(adminClient.db, 'members', 'UWU-ICT-24-101'))
    assert.equal(memberSnap.exists(), true)
  })

  await t.test('17. Admin changes fullName or accepts without 1-year expiry -> denied', async () => {
    await assertDenied(
      updateDoc(doc(adminClient.db, 'registrations', 'UWU-ICT-24-101'), {
        fullName: 'Tampered Name',
      }),
      'admin change fullName'
    )
    await assertDenied(
      updateDoc(doc(adminClient.db, 'registrations', 'UWU-ICT-24-101'), {
        status: 'accepted',
        expiresAt: Timestamp.fromDate(new Date(Date.now() + 7 * 86400000)),
      }),
      'admin invalid expiry duration'
    )
  })

  await t.test('18. Admin removes pending registration + receipt (and accepted/members/audit_logs delete is denied)', async () => {
    // Attempting to delete an accepted registration, its receipt, or members backup must be denied
    await assertDenied(
      deleteDoc(doc(adminClient.db, 'registrations', 'UWU-ICT-24-101')),
      'admin delete accepted registration'
    )
    await assertDenied(
      deleteDoc(doc(adminClient.db, 'receipts', 'UWU-ICT-24-101')),
      'admin delete accepted receipt'
    )
    await assertDenied(
      deleteDoc(doc(adminClient.db, 'members', 'UWU-ICT-24-101')),
      'admin delete members backup'
    )

    // Removing a pending registration + receipt + creating an immutable audit log is allowed
    await seedRegistrationAndReceipt('UWU-ICT-24-999')
    const auditRef = doc(collection(adminClient.db, 'audit_logs'))
    const batch = writeBatch(adminClient.db)
    batch.delete(doc(adminClient.db, 'registrations', 'UWU-ICT-24-999'))
    batch.delete(doc(adminClient.db, 'receipts', 'UWU-ICT-24-999'))
    batch.set(auditRef, {
      action: 'remove_pending',
      enrollmentKey: 'UWU-ICT-24-999',
      enrollmentNo: 'UWU/ICT/24/999',
      email: 'ict24999@std.uwu.ac.lk',
      performedBy: adminCred.user.uid,
      performedAt: serverTimestamp(),
    })
    await batch.commit()

    const regAfter = await getDoc(doc(adminClient.db, 'registrations', 'UWU-ICT-24-999'))
    const recAfter = await getDoc(doc(adminClient.db, 'receipts', 'UWU-ICT-24-999'))
    assert.equal(regAfter.exists(), false)
    assert.equal(recAfter.exists(), false)

    // Audit logs cannot be modified or deleted even by an admin
    await assertDenied(
      updateDoc(auditRef, { action: 'accept' }),
      'admin update audit log'
    )
    await assertDenied(
      deleteDoc(auditRef),
      'admin delete audit log'
    )
  })
})
