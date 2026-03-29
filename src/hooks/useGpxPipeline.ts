"use client"

import { useState } from "react"
import { useAppStore } from "../state/store"
import { parseGpxFile } from "../pipeline/parseGpx"
import { projectSegments } from "../pipeline/projectCoords"
import { simplifySegments } from "../pipeline/simplifyPath"
import { extractScanlines } from "../pipeline/extractSilhouette"

export function useGpxPipeline(): {
  processFile: (file: File) => void
  error: string | null
  isLoading: boolean
} {
  const [error, setError] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(false)

  const canvasDimensions = useAppStore((s) => s.canvasDimensions)
  const setGpxData = useAppStore((s) => s.setGpxData)
  const setProjectedSegments = useAppStore((s) => s.setProjectedSegments)
  const setScanlineSpans = useAppStore((s) => s.setScanlineSpans)

  function processFile(file: File) {
    // File size guard
    if (file.size > 10 * 1024 * 1024) {
      setError("File too large (max 10 MB)")
      return
    }

    // Extension guard
    if (!file.name.toLowerCase().endsWith(".gpx")) {
      setError("Please upload a .gpx file")
      return
    }

    setIsLoading(true)
    setError(null)

    const reader = new FileReader()

    reader.onerror = () => {
      setError("Failed to read file")
      setIsLoading(false)
    }

    reader.onload = (e) => {
      try {
        const xml = e.target!.result as string
        const parsed = parseGpxFile(xml)
        setGpxData(parsed)

        const projected = projectSegments(
          parsed.segments,
          canvasDimensions.width,
          canvasDimensions.height
        )
        const simplified = simplifySegments(projected, 0.5)
        setProjectedSegments(simplified)

        const spans = extractScanlines(
          simplified,
          canvasDimensions.width,
          canvasDimensions.height,
          10
        )
        setScanlineSpans(spans)

        setIsLoading(false)
        setError(null)
      } catch (err) {
        setError(err instanceof Error ? err.message : "Invalid GPX file")
        setIsLoading(false)
      }
    }

    reader.readAsText(file)
  }

  return { processFile, error, isLoading }
}
