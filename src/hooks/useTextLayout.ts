"use client"

import { useState, useEffect, useRef } from 'react'
import { prepareWithSegments } from '@chenglou/pretext'
import type { PreparedTextWithSegments } from '@chenglou/pretext'
import { useAppStore } from '../state/store'

export function useTextLayout(): PreparedTextWithSegments | null {
  const [prepared, setPrepared] = useState<PreparedTextWithSegments | null>(null)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  // Select only primitives to avoid unnecessary re-renders (Pitfall 6)
  const text = useAppStore((s) => s.text)
  const fontSize = useAppStore((s) => s.fontSize)
  const fontFamily = useAppStore((s) => s.fontFamily)

  useEffect(() => {
    if (timerRef.current) clearTimeout(timerRef.current)

    timerRef.current = setTimeout(async () => {
      // Await font load before measuring — mandatory to avoid wrong glyph widths (Pitfall 2)
      await document.fonts.ready

      const fontString = `${fontSize}px ${fontFamily}`
      const result = prepareWithSegments(
        text || ' ',  // never empty string
        fontString,
        { whiteSpace: 'pre-wrap' }  // preserve textarea \n and spaces
      )
      setPrepared(result)
    }, 100)

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current)
    }
  }, [text, fontSize, fontFamily])

  return prepared
}
