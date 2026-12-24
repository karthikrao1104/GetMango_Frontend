import { describe, expect, it } from 'vitest'
import {
  formatINR,
  formatWeight,
  isSafeInternalPath,
  validateIndianMobile,
  validatePincode,
} from '../lib/format.js'

describe('formatINR', () => {
  it('formats paise using en-IN conventions without trailing decimals for whole rupees', () => {
    expect(formatINR(60000)).toBe('₹600')
    expect(formatINR(148000)).toBe('₹1,480')
    expect(formatINR(153000)).toBe('₹1,530')
    expect(formatINR(12500000)).toBe('₹1,25,000')
    expect(formatINR(1550)).toBe('₹15.50')
  })
})

describe('formatWeight', () => {
  it('formats kg and grams cleanly', () => {
    expect(formatWeight(2000)).toBe('2 kg')
    expect(formatWeight(12000)).toBe('12 kg')
    expect(formatWeight(1500)).toBe('1.5 kg')
    expect(formatWeight(500)).toBe('500 g')
  })
})

describe('validateIndianMobile', () => {
  it('accepts common Indian mobile formats and normalizes to +91XXXXXXXXXX', () => {
    expect(validateIndianMobile('9876543210')).toEqual({ valid: true, normalized: '+919876543210', error: '' })
    expect(validateIndianMobile('+91 98765 43210')).toEqual({ valid: true, normalized: '+919876543210', error: '' })
    expect(validateIndianMobile('098765-43210')).toEqual({ valid: true, normalized: '+919876543210', error: '' })
    expect(validateIndianMobile('91 9876543210')).toEqual({ valid: true, normalized: '+919876543210', error: '' })
  })

  it('rejects invalid numbers', () => {
    expect(validateIndianMobile('12345').valid).toBe(false)
    expect(validateIndianMobile('5876543210').valid).toBe(false)
  })
})

describe('validatePincode', () => {
  it('accepts 6-digit Indian PINs not starting with zero', () => {
    expect(validatePincode('500001')).toEqual({ valid: true, normalized: '500001', error: '' })
    expect(validatePincode('012345').valid).toBe(false)
    expect(validatePincode('50001').valid).toBe(false)
  })
})

describe('isSafeInternalPath', () => {
  it('allows safe storefront paths and rejects external/admin redirects', () => {
    expect(isSafeInternalPath('/checkout')).toBe(true)
    expect(isSafeInternalPath('/orders/GM-123')).toBe(true)
    expect(isSafeInternalPath('https://evil.example')).toBe(false)
    expect(isSafeInternalPath('//evil.example')).toBe(false)
    expect(isSafeInternalPath('/admin/')).toBe(false)
  })
})
