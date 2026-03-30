"use client"

import { useAppStore } from "../state/store"
import { FONT_OPTIONS } from "../lib/fonts"

export function CustomizationPanel() {
  const text = useAppStore((s) => s.text)
  const setText = useAppStore((s) => s.setText)
  const fontSize = useAppStore((s) => s.fontSize)
  const setFontSize = useAppStore((s) => s.setFontSize)
  const fontFamily = useAppStore((s) => s.fontFamily)
  const setFontFamily = useAppStore((s) => s.setFontFamily)
  const textColor = useAppStore((s) => s.textColor)
  const setTextColor = useAppStore((s) => s.setTextColor)
  const bgColor = useAppStore((s) => s.bgColor)
  const setBgColor = useAppStore((s) => s.setBgColor)
  const isTooNarrow = useAppStore((s) => s.isTooNarrow)

  return (
    <div className="flex flex-col gap-4 p-4 bg-white rounded-lg shadow-md min-w-[220px]">
      {isTooNarrow && (
        <div className="rounded-md bg-amber-100 border border-amber-400 px-3 py-2 text-amber-800 text-sm">
          Route too narrow — increase font size or try a different route
        </div>
      )}

      <div className="flex flex-col gap-1">
        <label className="text-sm font-medium text-gray-700">Your text</label>
        <textarea
          rows={4}
          placeholder="Type your run story..."
          value={text}
          onChange={(e) => setText(e.target.value)}
          className="rounded border border-gray-300 px-3 py-2 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-blue-400"
        />
      </div>

      <div className="flex flex-col gap-1">
        <label className="text-sm font-medium text-gray-700">
          Font size: <span className="font-normal">{fontSize}px</span>
        </label>
        <input
          type="range"
          min={12}
          max={48}
          value={fontSize}
          onChange={(e) => setFontSize(Number(e.target.value))}
          className="w-full accent-blue-500"
        />
      </div>

      <div className="flex flex-col gap-1">
        <label className="text-sm font-medium text-gray-700">Font family</label>
        <select
          value={fontFamily}
          onChange={(e) => setFontFamily(e.target.value)}
          className="rounded border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
        >
          {FONT_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>

      <div className="flex items-center gap-3">
        <label className="text-sm font-medium text-gray-700 flex-1">Text color</label>
        <input
          type="color"
          value={textColor}
          onChange={(e) => setTextColor(e.target.value)}
          className="w-8 h-8 rounded cursor-pointer border-0 p-0"
        />
      </div>

      <div className="flex items-center gap-3">
        <label className="text-sm font-medium text-gray-700 flex-1">Background color</label>
        <input
          type="color"
          value={bgColor}
          onChange={(e) => setBgColor(e.target.value)}
          className="w-8 h-8 rounded cursor-pointer border-0 p-0"
        />
      </div>
    </div>
  )
}

export default CustomizationPanel
