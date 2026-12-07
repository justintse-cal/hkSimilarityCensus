export function formatInteger(value: number): string {
  return Math.round(value).toLocaleString('en-HK')
}

export function formatDecimal(value: number, digits = 1): string {
  return value.toLocaleString('en-HK', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  })
}

export function formatCurrency(value: number): string {
  return `HK$${Math.round(value).toLocaleString('en-HK')}`
}

export function formatScore(value: number, digits = 3): string {
  return value.toFixed(digits)
}

export function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-HK', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024).toLocaleString('en-HK')} KB`
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`
}
