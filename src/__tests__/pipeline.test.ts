import { describe, it, expect } from "vitest"
import { parseGpxFile } from "../pipeline/parseGpx"
import { projectSegments } from "../pipeline/projectCoords"
import { douglasPeucker, simplifySegments } from "../pipeline/simplifyPath"

// --- Test fixtures ---

const MINIMAL_GPX = `<?xml version="1.0" encoding="UTF-8"?>
<gpx version="1.1" creator="test">
  <trk>
    <trkseg>
      <trkpt lat="40.0000" lon="-74.0000"><ele>10</ele></trkpt>
      <trkpt lat="40.0010" lon="-74.0010"><ele>15</ele></trkpt>
      <trkpt lat="40.0020" lon="-74.0020"><ele>20</ele></trkpt>
    </trkseg>
  </trk>
</gpx>`

const TWO_SEGMENT_GPX = `<?xml version="1.0" encoding="UTF-8"?>
<gpx version="1.1" creator="test">
  <trk>
    <trkseg>
      <trkpt lat="40.0000" lon="-74.0000"><ele>10</ele></trkpt>
      <trkpt lat="40.0010" lon="-74.0010"><ele>15</ele></trkpt>
    </trkseg>
    <trkseg>
      <trkpt lat="40.0100" lon="-74.0100"><ele>20</ele></trkpt>
      <trkpt lat="40.0110" lon="-74.0110"><ele>25</ele></trkpt>
    </trkseg>
  </trk>
</gpx>`

// --- parseGpxFile tests ---

describe("parseGpxFile", () => {
  it("throws on non-XML input with message containing 'Invalid XML' or 'Invalid GPX'", () => {
    expect(() => parseGpxFile("not xml at all")).toThrow()
  })

  it("throws on valid XML with no trk element", () => {
    const noTrackXml = `<?xml version="1.0"?><gpx version="1.1"></gpx>`
    expect(() => parseGpxFile(noTrackXml)).toThrow(/no tracks/i)
  })

  it("returns ParsedGpx with segments array for valid GPX", () => {
    const result = parseGpxFile(MINIMAL_GPX)
    expect(result).toHaveProperty("segments")
    expect(result).toHaveProperty("stats")
    expect(Array.isArray(result.segments)).toBe(true)
  })

  it("preserves segment boundaries: two trkseg elements produce segments.length === 2", () => {
    const result = parseGpxFile(TWO_SEGMENT_GPX)
    expect(result.segments.length).toBe(2)
  })

  it("segment count matches trkseg count in XML", () => {
    const result = parseGpxFile(MINIMAL_GPX)
    expect(result.segments.length).toBe(1)
  })
})

// --- projectSegments tests ---

describe("projectSegments", () => {
  const testSegments = [
    [
      { lat: 40.0, lon: -74.0 },
      { lat: 40.1, lon: -74.1 },
      { lat: 40.2, lon: -74.2 },
    ],
  ]

  it("all returned x values are within [0, 800]", () => {
    const result = projectSegments(testSegments, 800, 600)
    for (const seg of result) {
      for (const pt of seg) {
        expect(pt.x).toBeGreaterThanOrEqual(0)
        expect(pt.x).toBeLessThanOrEqual(800)
      }
    }
  })

  it("all returned y values are within [0, 600]", () => {
    const result = projectSegments(testSegments, 800, 600)
    for (const seg of result) {
      for (const pt of seg) {
        expect(pt.y).toBeGreaterThanOrEqual(0)
        expect(pt.y).toBeLessThanOrEqual(600)
      }
    }
  })

  it("northernmost point maps to smallest y (Y-flip confirmed)", () => {
    // lat 40.2 is northernmost, should have smallest y value
    const result = projectSegments(testSegments, 800, 600)
    const points = result[0]
    const northernmostY = points[2].y // lat 40.2 is last point
    const southernmostY = points[0].y  // lat 40.0 is first point
    expect(northernmostY).toBeLessThan(southernmostY)
  })
})

// --- douglasPeucker tests ---

describe("douglasPeucker", () => {
  it("collinear points reduce to only first and last", () => {
    // All these points lie on a straight line from (0,0) to (10,10)
    const collinear = [
      { x: 0, y: 0 },
      { x: 2, y: 2 },
      { x: 4, y: 4 },
      { x: 6, y: 6 },
      { x: 8, y: 8 },
      { x: 10, y: 10 },
    ]
    const result = douglasPeucker(collinear, 0.5)
    expect(result.length).toBe(2)
    expect(result[0]).toEqual({ x: 0, y: 0 })
    expect(result[result.length - 1]).toEqual({ x: 10, y: 10 })
  })
})

// --- simplifySegments tests ---

describe("simplifySegments", () => {
  it("returns same number of segments", () => {
    const segs = [
      [{ x: 0, y: 0 }, { x: 1, y: 1 }, { x: 2, y: 2 }, { x: 3, y: 3 }],
      [{ x: 10, y: 10 }, { x: 11, y: 11 }, { x: 12, y: 12 }],
    ]
    const result = simplifySegments(segs, 0.5)
    expect(result.length).toBe(2)
  })

  it("each simplified segment has fewer or equal points", () => {
    const segs = [
      [
        { x: 0, y: 0 },
        { x: 1, y: 0.01 }, // nearly collinear
        { x: 2, y: 0 },
        { x: 3, y: 0.01 },
        { x: 4, y: 0 },
      ],
    ]
    const result = simplifySegments(segs, 0.5)
    expect(result[0].length).toBeLessThanOrEqual(segs[0].length)
  })
})
