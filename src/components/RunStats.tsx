"use client"

import { useAppStore } from "../state/store"

export default function RunStats() {
  const gpxData = useAppStore((s) => s.gpxData)

  if (gpxData === null) return null

  const { distanceMeters, elevationGainMeters, movingDurationSecs, startTime } =
    gpxData.stats

  const distanceKm = (distanceMeters / 1000).toFixed(2) + " km"

  let pace = "—"
  if (movingDurationSecs > 0 && distanceMeters > 0) {
    const paceSecPerKm = movingDurationSecs / (distanceMeters / 1000)
    const paceMin = Math.floor(paceSecPerKm / 60)
    const paceSec = String(Math.round(paceSecPerKm % 60)).padStart(2, "0")
    pace = `${paceMin}:${paceSec} /km`
  }

  const elevation = Math.round(elevationGainMeters) + " m"

  const date = startTime
    ? new Intl.DateTimeFormat("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
      }).format(startTime)
    : "—"

  return (
    <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
      <div className="bg-white rounded-lg p-3 shadow-sm border border-gray-100">
        <p className="text-xs text-gray-500 uppercase tracking-wide">Distance</p>
        <p className="text-lg font-semibold text-gray-900 mt-1">{distanceKm}</p>
      </div>
      <div className="bg-white rounded-lg p-3 shadow-sm border border-gray-100">
        <p className="text-xs text-gray-500 uppercase tracking-wide">Pace</p>
        <p className="text-lg font-semibold text-gray-900 mt-1">{pace}</p>
      </div>
      <div className="bg-white rounded-lg p-3 shadow-sm border border-gray-100">
        <p className="text-xs text-gray-500 uppercase tracking-wide">Elevation</p>
        <p className="text-lg font-semibold text-gray-900 mt-1">{elevation}</p>
      </div>
      <div className="bg-white rounded-lg p-3 shadow-sm border border-gray-100">
        <p className="text-xs text-gray-500 uppercase tracking-wide">Date</p>
        <p className="text-lg font-semibold text-gray-900 mt-1">{date}</p>
      </div>
    </div>
  )
}
