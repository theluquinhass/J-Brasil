/**
 * CSV para abrir no Excel em português: separador ";" e BOM UTF-8 (acentos corretos).
 * Campos com ; " ou quebra de linha vão entre aspas, com aspas duplicadas.
 */
export function toCsv(header: string[], rows: (string | number | null | undefined)[][], separator = ';'): string {
  const cell = (v: string | number | null | undefined) => {
    const s = v == null ? '' : String(v)
    // Evita injeção de fórmula ao abrir no Excel (=, +, -, @ no início).
    const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s
    return /["\r\n]/.test(safe) || safe.includes(separator) ? `"${safe.replace(/"/g, '""')}"` : safe
  }
  const lines = [header, ...rows].map((r) => r.map(cell).join(separator))
  return '﻿' + lines.join('\r\n') + '\r\n'
}
