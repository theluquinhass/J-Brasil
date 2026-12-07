export const PHOTO_SIZE = 400

/** Recorte quadrado centralizado (o maior possível) de uma imagem w×h. */
export function centerSquareCrop(width: number, height: number): { sx: number; sy: number; size: number } {
  const size = Math.min(width, height)
  return { sx: Math.round((width - size) / 2), sy: Math.round((height - size) / 2), size }
}

export type ProcessedPhoto = { blob: Blob; contentType: 'image/webp' | 'image/jpeg'; ext: 'webp' | 'jpg' }

function canvasToBlob(canvas: HTMLCanvasElement, type: string, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, type, quality))
}

/**
 * Converte a foto escolhida para um quadrado 400×400 em WebP, no navegador do admin.
 * Navegadores que não geram WebP (Safari antigo) recebem JPEG.
 */
export async function toSquarePhoto(file: File, size = PHOTO_SIZE): Promise<ProcessedPhoto> {
  if (!file.type.startsWith('image/')) throw new Error('O arquivo escolhido não é uma imagem.')
  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
  try {
    const { sx, sy, size: side } = centerSquareCrop(bitmap.width, bitmap.height)
    const canvas = document.createElement('canvas')
    canvas.width = size
    canvas.height = size
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('Não foi possível processar a imagem neste navegador.')
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(bitmap, sx, sy, side, side, 0, 0, size, size)

    const webp = await canvasToBlob(canvas, 'image/webp', 0.85)
    if (webp && webp.type === 'image/webp') return { blob: webp, contentType: 'image/webp', ext: 'webp' }
    const jpeg = await canvasToBlob(canvas, 'image/jpeg', 0.85)
    if (!jpeg) throw new Error('Não foi possível converter a imagem.')
    return { blob: jpeg, contentType: 'image/jpeg', ext: 'jpg' }
  } finally {
    bitmap.close()
  }
}
