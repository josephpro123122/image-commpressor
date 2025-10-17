"use client"

import type React from "react"

import { useState, useRef } from "react"

export default function ImageCompressor() {
  const [images, setImages] = useState<
    Array<{
      id: string
      original: File
      originalSize: number
      compressed: Blob | null
      compressedSize: number
      preview: string
      compressedPreview: string
    }>
  >([])
  const [quality, setQuality] = useState(80)
  const [isDragging, setIsDragging] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const compressImage = async (file: File, qualityLevel: number): Promise<{ blob: Blob; preview: string }> => {
    return new Promise((resolve) => {
      const reader = new FileReader()
      reader.onload = (e) => {
        const img = new Image()
        img.onload = () => {
          const canvas = document.createElement("canvas")
          canvas.width = img.width
          canvas.height = img.height
          const ctx = canvas.getContext("2d")!
          ctx.drawImage(img, 0, 0)
          canvas.toBlob(
            (blob) => {
              const preview = canvas.toDataURL("image/jpeg", qualityLevel / 100)
              resolve({ blob: blob!, preview })
            },
            "image/jpeg",
            qualityLevel / 100,
          )
        }
        img.src = e.target?.result as string
      }
      reader.readAsDataURL(file)
    })
  }

  const handleFiles = async (files: FileList) => {
    for (let i = 0; i < files.length; i++) {
      const file = files[i]
      if (!file.type.startsWith("image/")) continue

      const originalPreview = URL.createObjectURL(file)
      const { blob: compressedBlob, preview: compressedPreview } = await compressImage(file, quality)

      setImages((prev) => [
        ...prev,
        {
          id: `${Date.now()}-${i}`,
          original: file,
          originalSize: file.size,
          compressed: compressedBlob,
          compressedSize: compressedBlob.size,
          preview: originalPreview,
          compressedPreview,
        },
      ])
    }
  }

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(true)
  }

  const handleDragLeave = () => {
    setIsDragging(false)
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
    handleFiles(e.dataTransfer.files)
  }

  const downloadImage = (image: (typeof images)[0]) => {
    if (!image.compressed) return
    const url = URL.createObjectURL(image.compressed)
    const a = document.createElement("a")
    a.href = url
    a.download = `compressed-${image.original.name}`
    a.click()
    URL.revokeObjectURL(url)
  }

  const removeImage = (id: string) => {
    setImages((prev) => prev.filter((img) => img.id !== id))
  }

  const recompressAll = async () => {
    const updated = await Promise.all(
      images.map(async (img) => {
        const { blob, preview } = await compressImage(img.original, quality)
        return { ...img, compressed: blob, compressedSize: blob.size, compressedPreview: preview }
      }),
    )
    setImages(updated)
  }

  const formatBytes = (bytes: number) => {
    if (bytes === 0) return "0 Bytes"
    const k = 1024
    const sizes = ["Bytes", "KB", "MB"]
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + " " + sizes[i]
  }

  const totalOriginal = images.reduce((sum, img) => sum + img.originalSize, 0)
  const totalCompressed = images.reduce((sum, img) => sum + img.compressedSize, 0)
  const savings = totalOriginal > 0 ? Math.round(((totalOriginal - totalCompressed) / totalOriginal) * 100) : 0

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950">
      {/* Header */}
      <header className="border-b border-slate-800 bg-slate-900/50 backdrop-blur-sm sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-white">Image Compressor</h1>
              <p className="text-slate-400 mt-1">Compress images instantly, right in your browser</p>
            </div>
            <div className="hidden sm:block text-right">
              <div className="text-sm text-slate-400">Total Savings</div>
              <div className="text-2xl font-bold text-emerald-400">{savings}%</div>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {/* Upload Section */}
        <div className="mb-12">
          <div
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            className={`border-2 border-dashed rounded-xl p-12 text-center transition-all ${
              isDragging
                ? "border-emerald-400 bg-emerald-400/5"
                : "border-slate-700 bg-slate-800/30 hover:border-slate-600"
            }`}
          >
            <div className="flex flex-col items-center gap-4">
              <div className="w-16 h-16 rounded-full bg-emerald-400/10 flex items-center justify-center">
                <svg className="w-8 h-8 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
              </div>
              <div>
                <p className="text-xl font-semibold text-white">Drag and drop images here</p>
                <p className="text-slate-400 mt-1">or click to browse</p>
              </div>
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept="image/*"
                onChange={(e) => e.target.files && handleFiles(e.target.files)}
                className="hidden"
              />
              <button
                onClick={() => fileInputRef.current?.click()}
                className="mt-4 px-6 py-2 bg-emerald-500 hover:bg-emerald-600 text-white font-medium rounded-lg transition-colors"
              >
                Select Images
              </button>
            </div>
          </div>
        </div>

        {/* Quality Control */}
        {images.length > 0 && (
          <div className="mb-12 bg-slate-800/50 border border-slate-700 rounded-xl p-6">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-6">
              <div className="flex-1">
                <label className="block text-sm font-medium text-slate-300 mb-3">
                  Compression Quality: <span className="text-emerald-400 font-bold">{quality}%</span>
                </label>
                <input
                  type="range"
                  min="10"
                  max="100"
                  value={quality}
                  onChange={(e) => setQuality(Number(e.target.value))}
                  className="w-full h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-emerald-500"
                />
                <div className="flex justify-between text-xs text-slate-500 mt-2">
                  <span>Lower (smaller)</span>
                  <span>Higher (better quality)</span>
                </div>
              </div>
              <button
                onClick={recompressAll}
                className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg transition-colors whitespace-nowrap"
              >
                Recompress All
              </button>
            </div>
          </div>
        )}

        {/* Stats */}
        {images.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-12">
            <div className="bg-slate-800/50 border border-slate-700 rounded-lg p-4">
              <p className="text-slate-400 text-sm">Original Size</p>
              <p className="text-2xl font-bold text-white mt-1">{formatBytes(totalOriginal)}</p>
            </div>
            <div className="bg-slate-800/50 border border-slate-700 rounded-lg p-4">
              <p className="text-slate-400 text-sm">Compressed Size</p>
              <p className="text-2xl font-bold text-emerald-400 mt-1">{formatBytes(totalCompressed)}</p>
            </div>
            <div className="bg-slate-800/50 border border-slate-700 rounded-lg p-4">
              <p className="text-slate-400 text-sm">Space Saved</p>
              <p className="text-2xl font-bold text-blue-400 mt-1">{formatBytes(totalOriginal - totalCompressed)}</p>
            </div>
          </div>
        )}

        {/* Images Grid */}
        {images.length > 0 && (
          <div className="space-y-6">
            <h2 className="text-2xl font-bold text-white">Compressed Images</h2>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {images.map((image) => (
                <div key={image.id} className="bg-slate-800/50 border border-slate-700 rounded-xl overflow-hidden">
                  <div className="grid grid-cols-2 gap-4 p-4">
                    {/* Original */}
                    <div>
                      <p className="text-xs font-semibold text-slate-400 uppercase mb-2">Original</p>
                      <img
                        src={image.preview || "/placeholder.svg"}
                        alt="Original"
                        className="w-full h-40 object-cover rounded-lg bg-slate-900"
                      />
                      <p className="text-xs text-slate-400 mt-2">{formatBytes(image.originalSize)}</p>
                    </div>
                    {/* Compressed */}
                    <div>
                      <p className="text-xs font-semibold text-slate-400 uppercase mb-2">Compressed</p>
                      <img
                        src={image.compressedPreview || "/placeholder.svg"}
                        alt="Compressed"
                        className="w-full h-40 object-cover rounded-lg bg-slate-900"
                      />
                      <p className="text-xs text-emerald-400 mt-2 font-semibold">{formatBytes(image.compressedSize)}</p>
                    </div>
                  </div>
                  <div className="border-t border-slate-700 px-4 py-3 flex gap-2">
                    <button
                      onClick={() => downloadImage(image)}
                      className="flex-1 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-medium rounded-lg transition-colors"
                    >
                      Download
                    </button>
                    <button
                      onClick={() => removeImage(image.id)}
                      className="px-4 py-2 bg-slate-700 hover:bg-slate-600 text-slate-300 text-sm font-medium rounded-lg transition-colors"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Empty State */}
        {images.length === 0 && (
          <div className="text-center py-12">
            <p className="text-slate-400 text-lg">No images uploaded yet. Start by dragging images above!</p>
          </div>
        )}
      </main>
    </div>
  )
}
