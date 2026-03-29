"use client"

import { useRef, useEffect } from "react"
import { useAppStore } from "../state/store"
import { drawRoute } from "../renderer/drawRoute"

export default function CanvasView() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const projectedSegments = useAppStore((s) => s.projectedSegments)
  const canvasDimensions = useAppStore((s) => s.canvasDimensions)
  const gpxData = useAppStore((s) => s.gpxData)

  useEffect(() => {
    if (!canvasRef.current || projectedSegments.length === 0) return
    const ctx = canvasRef.current.getContext("2d")
    if (!ctx) return
    ctx.clearRect(0, 0, canvasDimensions.width, canvasDimensions.height)
    drawRoute(ctx, projectedSegments, { strokeWidth: 10, color: "#1a1a2e" })
  }, [projectedSegments, canvasDimensions])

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
