import { parseGPX } from "@we-gold/gpxjs"
import type { ParsedGpx, RawSegment } from "../state/types"

export function parseGpxFile(xmlString: string): ParsedGpx {
  // 1. Use @we-gold/gpxjs for computed stats
  const [parsed, error] = parseGPX(xmlString)
  if (error) throw new Error(`Invalid GPX: ${error.message}`)

  const track = parsed.tracks[0]
  if (!track) throw new Error("GPX file contains no tracks")

  const stats = {
    distanceMeters: track.distance.total,
    elevationGainMeters: track.elevation.positive ?? 0,
    movingDurationSecs: track.duration.movingDuration ?? 0,
    startTime: track.duration.startTime ?? null,
  }

  // 2. Use DOMParser to extract segment boundaries
  const dom = new DOMParser().parseFromString(xmlString, "text/xml")
  const parseError = dom.querySelector("parsererror")
  if (parseError) throw new Error("Invalid XML in GPX file")

  const segments: RawSegment[] = Array.from(dom.querySelectorAll("trkseg")).map(
    (seg) =>
      Array.from(seg.querySelectorAll("trkpt")).map((pt) => ({
        lat: parseFloat(pt.getAttribute("lat")!),
        lon: parseFloat(pt.getAttribute("lon")!),
        ele: pt.querySelector("ele") ? parseFloat(pt.querySelector("ele")!.textContent!) : undefined,
        time: pt.querySelector("time") ? new Date(pt.querySelector("time")!.textContent!) : undefined,
      }))
  )

  return { segments, stats }
}
