"use client"

import { useRef, useState } from "react"
import { useGpxPipeline } from "../hooks/useGpxPipeline"

export default function GpxUploader() {
  const { processFile, error, isLoading } = useGpxPipeline()
  const [isDragOver, setIsDragOver] = useState(false)
  const [dismissedError, setDismissedError] = useState<string | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  const showError = error !== null && error !== dismissedError

  function handleDragOver(e: React.DragEvent<HTMLDivElement>) {
    e.preventDefault()
    setIsDragOver(true)
  }

  function handleDragLeave() {
    setIsDragOver(false)
  }

  function handleDrop(e: React.DragEvent<HTMLDivElement>) {
    e.preventDefault()
    setIsDragOver(false)
    const file = e.dataTransfer.files[0]
    if (file) {
      processFile(file)
    }
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (file) {
      processFile(file)
    }
    // Reset so the same file can be re-uploaded
    e.target.value = ""
  }

  function handleBrowseClick() {
    inputRef.current?.click()
  }

  function handleDismissError() {
    setDismissedError(error)
  }

  return (
    <div>
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-colors min-h-40 flex flex-col items-center justify-center gap-3 ${
          isDragOver
            ? "border-blue-500 bg-blue-50"
            : "border-gray-300 hover:border-gray-400"
        }`}
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          className="h-10 w-10 text-gray-400"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={1.5}
          aria-hidden="true"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5"
          />
        </svg>

        {isLoading ? (
          <p className="text-gray-500 text-sm">Parsing...</p>
        ) : (
          <>
            <p className="text-gray-600">
              Drag your GPX file here or{" "}
              <button
                type="button"
                onClick={handleBrowseClick}
                className="text-blue-600 underline cursor-pointer bg-transparent border-none p-0 font-inherit"
              >
                Browse file
              </button>
            </p>
            <p className="text-gray-400 text-xs">.gpx files only, max 10 MB</p>
          </>
        )}

        <input
          ref={inputRef}
          type="file"
          accept=".gpx"
          onChange={handleFileChange}
          className="hidden"
          aria-label="Upload GPX file"
        />
      </div>

      {showError && (
        <div className="mt-3 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm flex items-center justify-between">
          <span>{error}</span>
          <button
            type="button"
            onClick={handleDismissError}
            className="ml-3 text-red-400 hover:text-red-600 font-bold text-lg leading-none bg-transparent border-none cursor-pointer"
            aria-label="Dismiss error"
          >
            &times;
          </button>
        </div>
      )}
    </div>
  )
}
