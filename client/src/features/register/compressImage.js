import { MAX_RECEIPT_CHARS, RECEIPT_TARGET_BYTES } from './formValidation'

// Shrinks a receipt photo in the browser, so the phone uploads about 250 KB
// instead of 5 to 12 MB. Output is always a JPEG data URL.

async function loadBitmap(file) {
  // createImageBitmap also fixes the rotation of phone photos
  if (typeof createImageBitmap === 'function') {
    try {
      return await createImageBitmap(file, { imageOrientation: 'from-image' })
    } catch {
      /* try the fallback below */
    }
  }
  const url = URL.createObjectURL(file)
  try {
    const img = new Image()
    img.decoding = 'async'
    img.src = url
    await img.decode()
    return img
  } finally {
    URL.revokeObjectURL(url)
  }
}

const toBlob = (canvas, quality) =>
  new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('encode-failed'))), 'image/jpeg', quality),
  )

const blobToDataUrl = (blob) =>
  new Promise((resolve, reject) => {
    const r = new FileReader()
    r.onload = () => resolve(r.result)
    r.onerror = () => reject(new Error('read-failed'))
    r.readAsDataURL(blob)
  })

export async function compressReceipt(file, { maxDim = 1600, targetBytes = RECEIPT_TARGET_BYTES } = {}) {
  let bitmap
  try {
    bitmap = await loadBitmap(file)
  } catch {
    const err = new Error('decode-failed')
    err.code = 'decode-failed'
    throw err
  }

  const srcW = bitmap.width
  const srcH = bitmap.height
  let scale = Math.min(1, maxDim / Math.max(srcW, srcH))
  let best = null

  // first lower the quality, and if still too big, make the picture smaller
  for (let round = 0; round < 4 && !best; round += 1) {
    const w = Math.max(1, Math.round(srcW * scale))
    const h = Math.max(1, Math.round(srcH * scale))
    const canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    const ctx = canvas.getContext('2d')
    ctx.fillStyle = '#ffffff' // PNG screenshots with transparency become white, not black
    ctx.fillRect(0, 0, w, h)
    ctx.drawImage(bitmap, 0, 0, w, h)

    for (const q of [0.85, 0.75, 0.65, 0.55, 0.45]) {
      const blob = await toBlob(canvas, q)
      if (blob.size <= targetBytes) {
        best = { blob, width: w, height: h }
        break
      }
    }
    scale *= 0.8
  }

  if (typeof bitmap.close === 'function') bitmap.close()

  if (!best) {
    const err = new Error('too-large')
    err.code = 'too-large'
    throw err
  }

  const dataUrl = await blobToDataUrl(best.blob)
  if (dataUrl.length > MAX_RECEIPT_CHARS) {
    const err = new Error('too-large')
    err.code = 'too-large'
    throw err
  }
  return { dataUrl, bytes: best.blob.size, width: best.width, height: best.height }
}
