import { describe, it, expect } from 'vitest'
import type { TextStyle } from '../state/types'

// Type-level regression test: verifies TextStyle is exported and has all 5 required fields.
// This file will fail TypeScript compilation until TextStyle is added to types.ts.

describe('TextStyle type', () => {
  it('can create a TextStyle-compliant object', () => {
    // This explicit type annotation is the compile-time test.
    // If TextStyle is not exported from types.ts, tsc will error here.
    const sample: TextStyle = {
      text: 'hello',
      fontSize: 20,
      fontFamily: 'Inter',
      textColor: '#ffffff',
      bgColor: '#1a1a2e',
    }

    expect(sample.text).toBe('hello')
    expect(sample.fontSize).toBe(20)
    expect(sample.fontFamily).toBe('Inter')
    expect(sample.textColor).toBe('#ffffff')
    expect(sample.bgColor).toBe('#1a1a2e')
    expect(Object.keys(sample)).toHaveLength(5)
  })
})
