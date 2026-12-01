export const formatNumber = (value) =>
  new Intl.NumberFormat('es-PE', { maximumFractionDigits: 0 }).format(Number(value) || 0)

export const formatDecimal = (value, digits = 2) =>
  new Intl.NumberFormat('es-PE', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(Number(value) || 0)

export const formatPercent = (value, digits = 1) =>
  `${formatDecimal(value, digits)}%`

export const formatSigned = (value, digits = 2) => {
  const n = Number(value) || 0
  const sign = n > 0 ? '+' : ''
  return `${sign}${formatDecimal(n, digits)}`
}

export const shortText = (text, max = 28) =>
  text && text.length > max ? `${text.slice(0, max - 1)}…` : text || ''
