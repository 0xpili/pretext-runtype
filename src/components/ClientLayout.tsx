"use client"

import dynamic from "next/dynamic"

const GpxUploader = dynamic(() => import("./GpxUploader"), { ssr: false })
const CanvasView = dynamic(() => import("./CanvasView"), { ssr: false })
const RunStats = dynamic(() => import("./RunStats"), { ssr: false })

export default function ClientLayout() {
  return (
    <div className="w-full max-w-2xl space-y-6">
      <GpxUploader />
      <CanvasView />
      <RunStats />
    </div>
  )
}
