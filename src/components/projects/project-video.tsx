'use client'

import { useEffect, useRef, useState, type MouseEvent } from 'react'
import { Maximize2Icon } from 'lucide-react'
import { cn } from '@/lib/utils'

/* Safari on iPhone can only show a video full screen through its own player */
type WebkitVideo = HTMLVideoElement & { webkitEnterFullscreen?: () => void }

/*
 * A muted project walkthrough with no player controls.
 * Shows the poster until the surrounding card (the nearest `.group`, or the video's frame) is hovered,
 * then plays once to the end even if the pointer leaves, and returns to the poster when it finishes.
 * While it plays, a "Full screen" button appears at the bottom.
 */
export function ProjectVideo({
    src,
    poster,
    label,
    className,
}: {
    src: string
    poster: string
    label: string
    className?: string
}) {
    const videoRef = useRef<HTMLVideoElement>(null)
    const [playing, setPlaying] = useState(false)

    useEffect(() => {
        const video = videoRef.current
        if (!video) return
        // The video ignores the pointer (no player UI), so listen on its card or its frame
        const target = video.closest<HTMLElement>('.group') ?? video.parentElement
        if (!target) return

        const start = () => {
            if (!video.paused) return
            video.play().catch(() => {
                /* Playback can be refused (e.g. data saver); the poster simply stays */
            })
        }
        const onPlay = () => setPlaying(true)
        const onEnded = () => {
            setPlaying(false)
            if (document.fullscreenElement === video) document.exitFullscreen().catch(() => {})
            // Reloading resets to the start and brings the poster back
            video.load()
        }

        target.addEventListener('pointerenter', start)
        video.addEventListener('play', onPlay)
        video.addEventListener('ended', onEnded)
        return () => {
            target.removeEventListener('pointerenter', start)
            video.removeEventListener('play', onPlay)
            video.removeEventListener('ended', onEnded)
        }
    }, [])

    const openFullscreen = (e: MouseEvent<HTMLButtonElement>) => {
        // The button sits inside the project card's link: don't follow it
        e.preventDefault()
        e.stopPropagation()
        const video = videoRef.current as WebkitVideo | null
        if (!video) return
        if (video.requestFullscreen) {
            video.requestFullscreen().catch(() => video.webkitEnterFullscreen?.())
        } else {
            video.webkitEnterFullscreen?.()
        }
    }

    return (
        <>
            <video
                ref={videoRef}
                src={src}
                poster={poster}
                muted
                playsInline
                preload="none"
                disablePictureInPicture
                disableRemotePlayback
                controlsList="nodownload noremoteplayback noplaybackrate"
                tabIndex={-1}
                aria-label={label}
                onContextMenu={(e) => e.preventDefault()}
                data-playing={playing || undefined}
                className={cn('preview-shot pointer-events-none absolute inset-0 size-full object-cover', className)}
            />
            <button
                type="button"
                onClick={openFullscreen}
                aria-label={`Watch ${label} full screen`}
                tabIndex={playing ? 0 : -1}
                className={cn(
                    'absolute right-3 bottom-3 z-10 inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-black/65 px-3 py-1.5 font-mono text-[11px] text-white backdrop-blur-sm transition-[opacity,translate] duration-300 hover:bg-black/80 focus-visible:outline-2 focus-visible:outline-white',
                    playing ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-1 opacity-0'
                )}
            >
                <Maximize2Icon className="size-3.5" />
                Full screen
            </button>
        </>
    )
}
