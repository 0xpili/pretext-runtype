"use client"

import { useRef, useEffect } from "react"
import { useAppStore } from "../state/store"
import { drawRoute } from "../renderer/drawRoute"
import { useTextLayout } from "../hooks/useTextLayout"
import { drawText } from "../renderer/drawText"

export default function CanvasView() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const projectedSegments = useAppStore((s) => s.projectedSegments)
  const canvasDimensions = useAppStore((s) => s.canvasDimensions)
  const gpxData = useAppStore((s) => s.gpxData)
  const scanlineSpans = useAppStore((s) => s.scanlineSpans)
  const textColor = useAppStore((s) => s.textColor)
  const bgColor = useAppStore((s) => s.bgColor)
  const fontSize = useAppStore((s) => s.fontSize)
  const fontFamily = useAppStore((s) => s.fontFamily)
  const setIsTooNarrow = useAppStore((s) => s.setIsTooNarrow)

  const prepared = useTextLayout()

  useEffect(() => {
    if (!canvasRef.current || projectedSegments.length === 0) return
    const ctx = canvasRef.current.getContext("2d")
    if (!ctx) return

    ctx.clearRect(0, 0, canvasDimensions.width, canvasDimensions.height)

    // Layer 1: Background color fill
    ctx.fillStyle = bgColor
    ctx.fillRect(0, 0, canvasDimensions.width, canvasDimensions.height)

    // Layer 2: Route silhouette — faint (text is hero, route is frame per CONTEXT.md)
    drawRoute(ctx, projectedSegments, { strokeWidth: 10, color: "#1a1a2e33" })

    // Layer 3: Text on top — only when prepared is ready and spans exist
    if (prepared && scanlineSpans.length > 0) {
      const { tooNarrow } = drawText(ctx, prepared, scanlineSpans, {
        fontSize,
        fontFamily,
        color: textColor,
        canvasWidth: canvasDimensions.width,
        canvasHeight: canvasDimensions.height,
      })
      setIsTooNarrow(tooNarrow)
    }
  }, [projectedSegments, scanlineSpans, prepared, textColor, bgColor, fontSize, fontFamily, canvasDimensions, setIsTooNarrow])

  if (gpxData === null) {
    return (
      <div
        style={{ width: canvasDimensions.width, height: canvasDimensions.height }}
        className="flex items-center justify-center bg-gray-100 rounded-lg text-gray-400 max-w-full"
      >
        Upload a GPX file to see your route
      </div>
    )
  }

  return (
    <canvas
      ref={canvasRef}
      width={canvasDimensions.width}
      height={canvasDimensions.height}
      className="rounded-lg shadow-md max-w-full"
    />
  )
}
