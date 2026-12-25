import React, { useState, useEffect, useRef } from 'react'
import {
  Folder,
  File,
  Image as ImageIcon,
  Video,
  Music,
  Code,
  Archive,
  FileText,
  Play,
} from 'lucide-react'
import { getFileTypeCategory, getFileTypeColor } from '../../utils/formatters'
import type { FileItem, ViewMode } from '../../types'

// Global caches to avoid re-decoding thumbnails on scroll or re-navigation
const loadedImagePaths = new Set<string>()
const videoThumbnailCache = new Map<string, string>()
const failedVideoPaths = new Set<string>()

// Bounded queue so scrolling through many videos only decodes 3 frames at a time
type QueueTask = () => Promise<void>
const videoQueue: QueueTask[] = []
let activeVideoJobs = 0
const MAX_VIDEO_JOBS = 3

function enqueueVideoThumb(task: QueueTask) {
  videoQueue.push(task)
  pumpVideoQueue()
}

function pumpVideoQueue() {
  while (activeVideoJobs < MAX_VIDEO_JOBS && videoQueue.length > 0) {
    const next = videoQueue.shift()!
    activeVideoJobs++
    next().finally(() => {
      activeVideoJobs--
      pumpVideoQueue()
    })
  }
}

function captureVideoFrame(mediaSrc: string): Promise<string | null> {
  return new Promise((resolve) => {
    const video = document.createElement('video')
    let settled = false
    const finish = (dataUrl: string | null) => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      video.onloadedmetadata = null
      video.onseeked = null
      video.onerror = null
      video.removeAttribute('src')
      video.load()
      resolve(dataUrl)
    }

    // Timeout safeguard so unreadable/corrupt videos never stall the queue
    const timer = setTimeout(() => finish(null), 6000)

    video.muted = true
    video.playsInline = true
    video.preload = 'metadata'
    video.crossOrigin = 'anonymous'

    video.onloadedmetadata = () => {
      try {
        const targetTime =
          Number.isFinite(video.duration) && video.duration > 0
            ? Math.min(1.5, Math.max(0.1, video.duration * 0.1))
            : 0.1
        video.currentTime = targetTime
      } catch {
        finish(null)
      }
    }

    video.onseeked = () => {
      try {
        const vw = video.videoWidth || 320
        const vh = video.videoHeight || 180
        const maxW = 320
        const scale = vw > maxW ? maxW / vw : 1
        const canvas = document.createElement('canvas')
        canvas.width = Math.max(1, Math.round(vw * scale))
        canvas.height = Math.max(1, Math.round(vh * scale))
        const ctx = canvas.getContext('2d')
        if (!ctx) return finish(null)
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height)
        const dataUrl = canvas.toDataURL('image/jpeg', 0.72)
        finish(dataUrl)
      } catch {
        finish(null)
      }
    }

    video.onerror = () => finish(null)
    video.src = mediaSrc
  })
}

interface FileThumbnailProps {
  item: FileItem
  viewMode: ViewMode
  className?: string
}

export function FileThumbnail({ item, viewMode, className = '' }: FileThumbnailProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const isDirectory = item.type === 'directory'
  const category = getFileTypeCategory(item.extension)
  const isImage = category === 'Images' && !isDirectory
  const isVideo = category === 'Videos' && !isDirectory

  const isAlreadyLoaded = isImage && loadedImagePaths.has(item.path)
  const cachedVideoThumb = isVideo ? videoThumbnailCache.get(item.path) || null : null
  const isVideoFailed = isVideo && failedVideoPaths.has(item.path)

  const [isVisible, setIsVisible] = useState<boolean>(isAlreadyLoaded || Boolean(cachedVideoThumb))
  const [loaded, setLoaded] = useState<boolean>(isAlreadyLoaded || Boolean(cachedVideoThumb))
  const [hasError, setHasError] = useState<boolean>(isVideoFailed)
  const [thumbSrc, setThumbSrc] = useState<string | null>(cachedVideoThumb)

  // Reset state when recycled for a different file path
  useEffect(() => {
    const imgCached = isImage && loadedImagePaths.has(item.path)
    const vidCached = isVideo ? videoThumbnailCache.get(item.path) || null : null
    const vidFailed = isVideo && failedVideoPaths.has(item.path)
    setThumbSrc(vidCached)
    setHasError(vidFailed)
    setLoaded(imgCached || Boolean(vidCached))
    setIsVisible(imgCached || Boolean(vidCached))
  }, [item.path, isImage, isVideo])

  // IntersectionObserver: Only load/decode when near the visible viewport
  useEffect(() => {
    if ((!isImage && !isVideo) || isVisible || hasError) return

    const el = containerRef.current
    if (!el) return

    const observer = new IntersectionObserver(
      (entries) => {
        const [entry] = entries
        if (entry.isIntersecting) {
          setIsVisible(true)
          observer.disconnect()
        }
      },
      { rootMargin: '250px 0px' }
    )

    observer.observe(el)
    return () => observer.disconnect()
  }, [item.path, isImage, isVideo, isVisible, hasError])

  // Extract real video thumbnail frame when visible (Chromium first, IPC fallback second)
  useEffect(() => {
    if (!isVideo || !isVisible || thumbSrc || hasError) return

    const cached = videoThumbnailCache.get(item.path)
    if (cached) {
      setThumbSrc(cached)
      setLoaded(true)
      return
    }
    if (failedVideoPaths.has(item.path)) {
      setHasError(true)
      return
    }

    let cancelled = false
    const mediaSrc = `media://local/${encodeURIComponent(item.path)}`

    enqueueVideoThumb(async () => {
      if (cancelled) return

      // 1. Try native Chromium hardware-accelerated frame capture
      const frame = await captureVideoFrame(mediaSrc)
      if (frame) {
        videoThumbnailCache.set(item.path, frame)
        if (!cancelled) {
          setThumbSrc(frame)
          setLoaded(true)
        }
        return
      }

      // 2. Fallback to Electron IPC (e.g. for MKV/AVI/WMV via ffmpeg if installed)
      if (window.electronAPI?.fs.getThumbnail) {
        try {
          const res = await window.electronAPI.fs.getThumbnail(item.path)
          if (res?.success && res.data) {
            videoThumbnailCache.set(item.path, res.data)
            if (!cancelled) {
              setThumbSrc(res.data)
              setLoaded(true)
            }
            return
          }
        } catch {}
      }

      failedVideoPaths.add(item.path)
      if (!cancelled) setHasError(true)
    })

    return () => {
      cancelled = true
    }
  }, [isVideo, isVisible, item.path, thumbSrc, hasError])

  const handleImageError = () => {
    if (window.electronAPI?.fs.getThumbnail) {
      window.electronAPI.fs
        .getThumbnail(item.path)
        .then((res) => {
          if (res?.success && res.data) {
            setThumbSrc(res.data)
            loadedImagePaths.add(item.path)
            setLoaded(true)
          } else {
            setHasError(true)
          }
        })
        .catch(() => setHasError(true))
    } else {
      setHasError(true)
    }
  }

  // Standard category icon
  const renderIcon = () => {
    if (isDirectory) {
      return (
        <Folder
          size={viewMode === 'grid' ? 36 : 18}
          className="text-amber-400"
        />
      )
    }

    const color = getFileTypeColor(item.extension)
    const iconSize = viewMode === 'grid' ? 34 : 17

    switch (category) {
      case 'Images':
        return <ImageIcon size={iconSize} style={{ color }} />
      case 'Videos':
        return <Video size={iconSize} style={{ color }} />
      case 'Audio':
        return <Music size={iconSize} style={{ color }} />
      case 'Documents':
        return <FileText size={iconSize} style={{ color }} />
      case 'Code':
        return <Code size={iconSize} style={{ color }} />
      case 'Archives':
        return <Archive size={iconSize} style={{ color }} />
      default:
        return <File size={iconSize} style={{ color }} />
    }
  }

  // Image thumbnail
  if (isImage && !hasError) {
    const imgSrc = thumbSrc || `media://local/${encodeURIComponent(item.path)}`

    if (viewMode === 'grid') {
      return (
        <div
          ref={containerRef}
          className={`relative w-full h-24 sm:h-28 rounded-lg overflow-hidden bg-black/40 border border-white/[0.08] flex items-center justify-center ${className}`}
        >
          {!loaded && (
            <div className="absolute inset-0 flex items-center justify-center bg-white/5">
              <ImageIcon size={22} className="text-gray-500 opacity-60" />
            </div>
          )}
          {isVisible && (
            <img
              src={imgSrc}
              alt={item.name}
              decoding="async"
              loading="lazy"
              onLoad={() => {
                loadedImagePaths.add(item.path)
                setLoaded(true)
              }}
              onError={handleImageError}
              className={`w-full h-full object-cover transition-opacity duration-200 ${
                loaded ? 'opacity-100' : 'opacity-0'
              }`}
            />
          )}
        </div>
      )
    }

    return (
      <div
        ref={containerRef}
        className={`w-7 h-7 rounded-md overflow-hidden bg-black/40 border border-white/[0.08] flex-shrink-0 flex items-center justify-center ${className}`}
      >
        {isVisible ? (
          <img
            src={imgSrc}
            alt={item.name}
            decoding="async"
            loading="lazy"
            onLoad={() => {
              loadedImagePaths.add(item.path)
              setLoaded(true)
            }}
            onError={handleImageError}
            className="w-full h-full object-cover"
          />
        ) : (
          <ImageIcon size={14} className="text-gray-500" />
        )}
      </div>
    )
  }

  // Video thumbnail
  if (isVideo && !hasError) {
    if (viewMode === 'grid') {
      return (
        <div
          ref={containerRef}
          className={`relative w-full h-24 sm:h-28 rounded-lg overflow-hidden bg-black/40 border border-white/[0.08] flex items-center justify-center ${className}`}
        >
          {thumbSrc ? (
            <>
              <img
                src={thumbSrc}
                alt={item.name}
                decoding="async"
                className="w-full h-full object-cover"
              />
              <div className="absolute bottom-1.5 right-1.5 w-6 h-6 rounded-md bg-black/75 border border-white/15 flex items-center justify-center text-white">
                <Play size={11} fill="currentColor" strokeWidth={0} />
              </div>
            </>
          ) : (
            <div className="absolute inset-0 flex items-center justify-center bg-white/5">
              <Video size={24} className="text-gray-500 opacity-70" />
            </div>
          )}
        </div>
      )
    }

    return (
      <div
        ref={containerRef}
        className={`relative w-7 h-7 rounded-md overflow-hidden bg-black/40 border border-white/[0.08] flex-shrink-0 flex items-center justify-center ${className}`}
      >
        {thumbSrc ? (
          <img
            src={thumbSrc}
            alt={item.name}
            decoding="async"
            className="w-full h-full object-cover"
          />
        ) : (
          <Video size={14} className="text-gray-500" />
        )}
      </div>
    )
  }

  // Fallback icon container
  if (viewMode === 'grid') {
    return (
      <div className={`w-full h-20 sm:h-24 rounded-lg flex items-center justify-center ${className}`}>
        {renderIcon()}
      </div>
    )
  }

  return (
    <div className={`flex-shrink-0 flex items-center justify-center ${className}`}>
      {renderIcon()}
    </div>
  )
}
