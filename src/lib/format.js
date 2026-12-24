const inrFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

const inrWholeFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
})

export function formatINR(paise) {
  if (paise === null || paise === undefined || Number.isNaN(Number(paise))) return ''
  const num = Number(paise)
  const rupees = num / 100
  return num % 100 === 0 ? inrWholeFormatter.format(rupees) : inrFormatter.format(rupees)
}

export function formatWeight(grams) {
  const g = Number(grams) || 0
  if (g >= 1000 && g % 1000 === 0) return `${g / 1000} kg`
  if (g >= 1000) return `${Number((g / 1000).toFixed(2))} kg`
  return `${g} g`
}

export function formatIST(isoString) {
  if (!isoString) return ''
  const d = new Date(isoString)
  if (Number.isNaN(d.getTime())) return ''
  return (
    new Intl.DateTimeFormat('en-IN', {
      timeZone: 'Asia/Kolkata',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    }).format(d) + ' IST'
  )
}

export function isSafeInternalPath(path) {
  if (typeof path !== 'string' || !path.startsWith('/')) return false
  if (path.startsWith('//') || path.includes('://')) return false
  if (path.startsWith('/admin')) return false
  return true
}

export function validateIndianMobile(raw) {
  const cleaned = String(raw || '').trim().replace(/[\s\-().]+/g, '')
  let digits = cleaned
  if (cleaned.startsWith('+91')) digits = cleaned.slice(3)
  else if (cleaned.startsWith('0091')) digits = cleaned.slice(4)
  else if (cleaned.length === 12 && cleaned.startsWith('91')) digits = cleaned.slice(2)
  else if (cleaned.length === 11 && cleaned.startsWith('0')) digits = cleaned.slice(1)
  if (!/^[6-9]\d{9}$/.test(digits)) {
    return { valid: false, normalized: '', error: 'Enter a valid 10-digit Indian mobile number (e.g., +91 98765 43210).' }
  }
  return { valid: true, normalized: `+91${digits}`, error: '' }
}

export function validatePincode(raw) {
  const cleaned = String(raw || '').trim().replace(/\s+/g, '')
  if (!/^[1-9]\d{5}$/.test(cleaned)) {
    return { valid: false, normalized: '', error: 'Enter a valid 6-digit Indian PIN code.' }
  }
  return { valid: true, normalized: cleaned, error: '' }
}

export function generateClientKey(prefix = 'gm') {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID()}`
  }
  const rand = Math.random().toString(36).slice(2, 12)
  const ts = Date.now().toString(36)
  return `${prefix}-${ts}-${rand}`
}
