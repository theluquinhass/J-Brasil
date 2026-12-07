import { describe, expect, it } from 'vitest'
import { centerSquareCrop } from './image'

describe('centerSquareCrop', () => {
  it('foto em pé: corta em cima e embaixo', () => {
    expect(centerSquareCrop(3000, 4000)).toEqual({ sx: 0, sy: 500, size: 3000 })
  })

  it('foto deitada: corta nas laterais', () => {
    expect(centerSquareCrop(1920, 1080)).toEqual({ sx: 420, sy: 0, size: 1080 })
  })

  it('foto quadrada: não corta', () => {
    expect(centerSquareCrop(800, 800)).toEqual({ sx: 0, sy: 0, size: 800 })
  })

  it('arredonda deslocamentos ímpares', () => {
    expect(centerSquareCrop(401, 400)).toEqual({ sx: 1, sy: 0, size: 400 })
  })
})
