"use client"

import dynamic from "next/dynamic"

const GpxUploader = dynamic(() => import("./GpxUploader"), { ssr: false })
const CanvasView = dynamic(() => import("./CanvasView"), { ssr: false })
const RunStats = dynamic(() => import("./RunStats"), { ssr: false })
const CustomizationPanel = dynamic(() => import("./CustomizationPanel"), { ssr: false })

export default function ClientLayout() {
  return (
    <div className="w-full max-w-5xl flex flex-col gap-4">
      <GpxUploader />
      <div className="flex flex-col lg:flex-row gap-4 items-start">
        <div className="flex-1 min-w-0">
          <CanvasView />
        </div>
        <CustomizationPanel />
      </div>
      <RunStats />
    </div>
  )
}
