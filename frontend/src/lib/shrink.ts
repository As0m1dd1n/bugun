/**
 * Уменьшает фото перед отправкой: хостинг принимает до 4,5 МБ за запрос.
 * EXIF (время и GPS) переносится в уменьшенную копию — без него визит не проверить.
 */
export async function shrinkPhoto(file: File): Promise<File> {
  if (file.size < 900_000 || !file.type.startsWith('image/')) return file
  try {
    const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
    const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(bitmap.width * scale)
    canvas.height = Math.round(bitmap.height * scale)
    canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
    const small = await new Promise<Blob | null>((done) => canvas.toBlob(done, 'image/jpeg', 0.85))
    if (!small || small.size >= file.size) return file
    const exif = readExif(new Uint8Array(await file.slice(0, 256 * 1024).arrayBuffer()))
    const parts: BlobPart[] = exif ? [small.slice(0, 2), exif, small.slice(2)] : [small]
    return new File(parts, file.name.replace(/\.\w+$/, '') + '.jpg', { type: 'image/jpeg', lastModified: file.lastModified })
  } catch {
    return file // формат, который браузер не открывает, — отправляем как есть
  }
}

/** Блок APP1 с EXIF из JPEG; ориентацию ставим «обычную», потому что canvas уже повернул картинку. */
function readExif(bytes: Uint8Array<ArrayBuffer>): Uint8Array<ArrayBuffer> | null {
  const view = new DataView(bytes.buffer)
  if (bytes.length < 4 || view.getUint16(0) !== 0xffd8) return null
  for (let at = 2; at + 10 < bytes.length && bytes[at] === 0xff; at += 2 + view.getUint16(at + 2)) {
    const end = at + 2 + view.getUint16(at + 2)
    if (view.getUint16(at) !== 0xffe1 || view.getUint32(at + 4) !== 0x45786966 || end > bytes.length) continue
    const exif = bytes.slice(at, end)
    resetOrientation(new DataView(exif.buffer, 10))
    return exif
  }
  return null
}

function resetOrientation(tiff: DataView<ArrayBufferLike>) {
  try {
    const little = tiff.getUint16(0) === 0x4949
    const ifd = tiff.getUint32(4, little)
    for (let i = 0; i < tiff.getUint16(ifd, little); i++) {
      const entry = ifd + 2 + i * 12
      if (tiff.getUint16(entry, little) === 0x0112) tiff.setUint16(entry + 8, 1, little)
    }
  } catch {
    // повреждённый EXIF — оставляем как есть
  }
}
