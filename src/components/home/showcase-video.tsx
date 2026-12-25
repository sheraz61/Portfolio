'use client'

import { useEffect, useRef, useState } from 'react'
import { Maximize2Icon, PauseIcon, PlayIcon } from 'lucide-react'
import { cn } from '@/lib/utils'

type WebkitVideo = HTMLVideoElement & { webkitEnterFullscreen?: () => void }

/*
 * The home page's project video: no browser frame, just the walkthrough in a rounded panel.
 * It plays muted on a loop while it is on screen (never for people who ask for reduced motion),
 * with a thin progress line and play / full screen buttons in the bottom corner.
 * The name and links live in the project list beside it, so the video doesn't repeat them.
 */
export function ShowcaseVideo({
    src,
    poster,
    name,
}: {
    src: string
    poster: string
    name: string
}) {
    const videoRef = useRef<WebkitVideo>(null)
    const [playing, setPlaying] = useState(false)
    const [progress, setProgress] = useState(0)

    useEffect(() => {
        const video = videoRef.current
        if (!video) return
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

        // Play only while visible, so off-screen videos don't use data or battery
        const observer = new IntersectionObserver(
            ([entry]) => {
                if (entry.isIntersecting) video.play().catch(() => {})
                else video.pause()
            },
            { threshold: 0.4 }
        )
        observer.observe(video)

        // A video swapped in by picking another project is usually already on screen: start it now
        const { top, bottom } = video.getBoundingClientRect()
        if (top < window.innerHeight && bottom > 0) video.play().catch(() => {})

        return () => observer.disconnect()
    }, [])

    const toggle = () => {
        const video = videoRef.current
        if (!video) return
        if (video.paused) video.play().catch(() => {})
        else video.pause()
    }

    const fullscreen = () => {
        const video = videoRef.current
        if (!video) return
        if (video.requestFullscreen) video.requestFullscreen().catch(() => video.webkitEnterFullscreen?.())
        else video.webkitEnterFullscreen?.()
    }

    return (
        <div className="showcase-fade group/video relative aspect-[16/10] overflow-hidden rounded-2xl bg-black ring-1 ring-border">
            <video
                ref={videoRef}
                src={src}
                poster={poster}
                muted
                loop
                playsInline
                preload="metadata"
                disablePictureInPicture
                disableRemotePlayback
                controlsList="nodownload noremoteplayback noplaybackrate"
                aria-label={`${name} walkthrough`}
                onContextMenu={(e) => e.preventDefault()}
                onPlay={() => setPlaying(true)}
                onPause={() => setPlaying(false)}
                onTimeUpdate={(e) => {
                    const v = e.currentTarget
                    if (v.duration) setProgress(v.currentTime / v.duration)
                }}
                onClick={toggle}
                className="showcase-video absolute inset-0 size-full cursor-pointer object-cover transition-transform duration-700 ease-out group-hover/video:scale-[1.02]"
            />

            {/* Controls in the bottom corner, a little stronger on hover */}
            <div className="absolute right-3 bottom-3 flex items-center gap-2 transition-opacity duration-300 sm:opacity-70 sm:group-hover/video:opacity-100">
                <button
                    type="button"
                    onClick={toggle}
                    aria-label={playing ? `Pause ${name} walkthrough` : `Play ${name} walkthrough`}
                    className="flex size-8 cursor-pointer items-center justify-center rounded-full bg-black/55 text-white backdrop-blur-sm transition-colors hover:bg-black/75 focus-visible:outline-2 focus-visible:outline-white"
                >
                    {playing ? <PauseIcon className="size-3.5" /> : <PlayIcon className="size-3.5 translate-x-px" />}
                </button>
                <button
                    type="button"
                    onClick={fullscreen}
                    aria-label={`Watch ${name} walkthrough full screen`}
                    className="flex size-8 cursor-pointer items-center justify-center rounded-full bg-black/55 text-white backdrop-blur-sm transition-colors hover:bg-black/75 focus-visible:outline-2 focus-visible:outline-white"
                >
                    <Maximize2Icon className="size-3.5" />
                </button>
            </div>

            {/* Progress line */}
            <div aria-hidden className="absolute inset-x-0 bottom-0 h-0.5 bg-white/15">
                <div
                    className={cn('h-full bg-white transition-[width] duration-200 ease-linear', !playing && progress === 0 && 'opacity-0')}
                    style={{ width: `${progress * 100}%` }}
                />
            </div>
        </div>
    )
}
