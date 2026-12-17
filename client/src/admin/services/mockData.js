/**
 * UI-only sample data and constants mirroring the backend schema
 * described in 01_BACKEND_REGISTRATION_GUIDE.md.
 *
 * Kept strictly in memory; never persisted to localStorage, sessionStorage,
 * or cookies.
 */

export const STUDY_YEARS = [1, 2, 3, 4]

export const PAGE_SIZE = 25

export function normalizeEnrollment(raw = '') {
  return String(raw).trim().toUpperCase().replace(/\//g, '-')
}

const SAMPLE_NAMES = [
  'Kasun Perera',
  'Nethmi Jayawardena',
  'Dinithi Senanayake',
  'Tharindu Bandara',
  'Kavindi Wijesinghe',
  'Sachini Fernando',
  'Ravindu Wickramasinghe',
  'Dilshan Herath',
  'Chathura Dissanayake',
  'Oshadi Rathnayake',
  'Isuru Gunasekara',
  'Malithi Karunaratne',
  'Pasindu Ekanayake',
  'Hiruni Rajapaksa',
  'Shehan Silva',
  'Amaya Ranasinghe',
  'Supun Jayasinghe',
  'Nimasha Abeysekara',
  'Bhanuka Liyanage',
  'Piyumi Samarasinghe',
  'Danushka Alwis',
  'Sewwandi Gamage',
  'Hasitha Kodituwakku',
  'Ayesha Munasinghe',
  'Nadeesha Pathirana',
  'Kusal Mendis',
  'Sanduni Kumari',
  'Chamara Weerasinghe',
  'Thilini Madushani',
  'Gayan Samarakoon',
  'Ruwanthi Hewage',
  'Lahiru Madhushanka',
]

export function createInitialRegistrations() {
  const baseTime = new Date('2026-12-17T18:30:00+05:30').getTime()

  return SAMPLE_NAMES.map((fullName, index) => {
    const year = (index % 4) + 1
    const batch = 25 - year
    const seq = String(index + 1).padStart(3, '0')
    const enrollmentNo = `UWU/ICT/${batch}/${seq}`
    const enrollmentKey = normalizeEnrollment(enrollmentNo)
    const isAccepted = index % 3 === 1
    const createdAt = new Date(baseTime - index * 47 * 60 * 1000).toISOString()
    const reviewedAt = isAccepted
      ? new Date(baseTime - index * 47 * 60 * 1000 + 22 * 60 * 1000).toISOString()
      : null

    return {
      fullName,
      enrollmentNo,
      enrollmentKey,
      studyYear: year,
      whatsapp: `07${(index % 8) + 1}${String(1234567 + index * 3719).slice(0, 7)}`,
      status: isAccepted ? 'accepted' : 'pending',
      createdAt,
      reviewedAt,
      reviewedBy: isAccepted ? 'admin-ui-preview' : null,
    }
  })
}

/**
 * Generates an on-demand JPEG data URL receipt preview (only called when
 * the admin clicks "View receipt", mirroring `receipts/{enrollmentKey}`).
 */
export function buildMockReceiptDataUrl(record) {
  if (typeof document === 'undefined') {
    return ''
  }

  const canvas = document.createElement('canvas')
  canvas.width = 760
  canvas.height = 980
  const ctx = canvas.getContext('2d')
  if (!ctx) return ''

  // Paper background
  ctx.fillStyle = '#F8FAFC'
  ctx.fillRect(0, 0, canvas.width, canvas.height)

  // Header band
  ctx.fillStyle = '#04202E'
  ctx.fillRect(0, 0, canvas.width, 136)

  ctx.fillStyle = '#89CBDB'
  ctx.font = 'bold 26px sans-serif'
  ctx.fillText('BANK PAYMENT SLIP · UI PREVIEW', 44, 58)

  ctx.fillStyle = '#E1F2FA'
  ctx.font = '16px sans-serif'
  ctx.fillText('iClub of Uva Wellassa University · Annual Membership Fee', 44, 94)

  // Inner receipt card
  ctx.strokeStyle = '#CBD5E1'
  ctx.lineWidth = 2
  ctx.strokeRect(44, 176, 672, 620)

  const rows = [
    ['Receipt Reference', `UWU-TXN-${record.enrollmentKey}`],
    ['Beneficiary', 'iClub — Department of ICT, UWU'],
    ['Student Name', record.fullName],
    ['Enrollment Number', record.enrollmentNo],
    ['Study Year', `Year ${record.studyYear}`],
    ['Amount Paid', 'LKR 400.00'],
    ['Payment Channel', 'Bank Transfer / Slip Upload'],
    ['Submitted At', new Date(record.createdAt).toLocaleString()],
    ['Verification Status', record.status.toUpperCase()],
  ]

  let y = 236
  rows.forEach(([label, val], i) => {
    if (i % 2 === 0) {
      ctx.fillStyle = '#F1F5F9'
      ctx.fillRect(60, y - 28, 640, 48)
    }

    ctx.fillStyle = '#475569'
    ctx.font = '600 15px sans-serif'
    ctx.fillText(label, 78, y)

    ctx.fillStyle = '#0F172A'
    ctx.font = 'bold 16px monospace'
    ctx.fillText(String(val), 310, y)
    y += 58
  })

  // Stamp
  ctx.save()
  ctx.translate(545, 725)
  ctx.rotate(-0.14)
  ctx.strokeStyle = '#0F5E83'
  ctx.lineWidth = 3
  ctx.strokeRect(-110, -28, 220, 56)
  ctx.fillStyle = '#0F5E83'
  ctx.font = 'bold 18px sans-serif'
  ctx.textAlign = 'center'
  ctx.fillText('RECEIVED · 400 LKR', 0, 7)
  ctx.restore()

  ctx.fillStyle = '#64748B'
  ctx.font = '13px sans-serif'
  ctx.fillText(
    'Generated locally in UI preview mode. Production receipts load from receipts/{enrollmentKey}.',
    44,
    850,
  )

  return canvas.toDataURL('image/jpeg', 0.85)
}
