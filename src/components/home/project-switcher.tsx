'use client'

import { useRef, useState, type KeyboardEvent } from 'react'
import Link from 'next/link'
import { ArrowRightIcon, ArrowUpRightIcon } from 'lucide-react'
import { FaGithub } from 'react-icons/fa'
import type { Project } from '@/lib/projects-data'
import { ShowcaseVideo } from './showcase-video'
import { cn } from '@/lib/utils'

export type SwitcherItem = {
    project: Project
    tagline: string
    summary: string
    stack: string[]
    metric?: { value: string; label: string }
    badge?: string
}

/* Summary, stack and links of the chosen project */
function Details({ item, id, className }: { item: SwitcherItem; id?: string; className?: string }) {
    const { project } = item
    return (
        <div id={id} className={className}>
            {item.badge && (
                <span className="mb-2 inline-block rounded-full border border-foreground/20 px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-foreground">
                    {item.badge}
                </span>
            )}
            <p className="text-pretty text-sm leading-relaxed text-muted-foreground">{item.summary}</p>

            <ul className="mt-3 flex flex-wrap gap-1.5">
                {item.stack.map((tech) => (
                    <li
                        key={tech}
                        className="rounded-md border border-border bg-muted/50 px-2 py-0.5 font-mono text-[10px] text-muted-foreground"
                    >
                        {tech}
                    </li>
                ))}
            </ul>

            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
                <Link
                    href={`/projects/${project.slug}`}
                    className="group/link inline-flex items-center gap-1.5 text-sm font-medium text-foreground"
                >
                    Case study
                    <span className="flex size-6 items-center justify-center rounded-full border border-border transition-all duration-300 group-hover/link:translate-x-0.5 group-hover/link:border-foreground group-hover/link:bg-foreground group-hover/link:text-background">
                        <ArrowRightIcon className="size-3.5" />
                    </span>
                </Link>
                {project.vercel && (
                    <a
                        href={project.vercel}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-sm text-muted-foreground transition-colors hover:text-foreground"
                    >
                        Live demo
                        <ArrowUpRightIcon className="size-3.5" />
                    </a>
                )}
                {project.github && (
                    <a
                        href={project.github}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
                    >
                        <FaGithub className="size-3.5" />
                        Code
                    </a>
                )}
            </div>
        </div>
    )
}

/*
 * Every project in one place: the list on the left picks which one the video on the right shows.
 * From lg up the chosen project's details open under its name, so the video can fill the right
 * column at a height that keeps the list, the video and the links on one screen.
 * On phones the list is a 2×2 grid, with the video and the details below it.
 */
export function ProjectSwitcher({ items }: { items: SwitcherItem[] }) {
    const [active, setActive] = useState(0)
    const buttons = useRef<(HTMLButtonElement | null)[]>([])
    const current = items[active]

    const onKeyDown = (e: KeyboardEvent<HTMLUListElement>) => {
        const step = e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : e.key === 'ArrowUp' || e.key === 'ArrowLeft' ? -1 : 0
        if (!step || !(e.target instanceof HTMLButtonElement)) return
        e.preventDefault()
        const next = (active + step + items.length) % items.length
        setActive(next)
        buttons.current[next]?.focus()
    }

    return (
        <div className="grid gap-6 lg:grid-cols-[340px_1fr] lg:items-start lg:gap-10">
            <ul
                aria-label="Projects"
                onKeyDown={onKeyDown}
                className="grid grid-cols-2 gap-2 lg:flex lg:flex-col lg:gap-1.5"
            >
                {items.map((item, i) => {
                    const selected = i === active
                    return (
                        <li
                            key={item.project.slug}
                            className={cn(
                                'lg:rounded-xl lg:border lg:px-5 lg:transition-colors lg:duration-300',
                                selected
                                    ? 'lg:border-foreground/25 lg:bg-muted/50'
                                    : 'lg:border-transparent lg:hover:border-border lg:hover:bg-muted/20'
                            )}
                        >
                            <button
                                ref={(el) => {
                                    buttons.current[i] = el
                                }}
                                type="button"
                                aria-expanded={selected}
                                aria-controls={`project-details-${item.project.slug}`}
                                onClick={() => setActive(i)}
                                className={cn(
                                    'group/tab flex w-full cursor-pointer flex-col items-start gap-1 rounded-lg border px-3 py-3 text-left outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring',
                                    'lg:rounded-none lg:border-0 lg:bg-transparent lg:px-0 lg:py-2',
                                    selected ? 'border-foreground bg-muted/50' : 'border-border max-lg:hover:border-foreground/30 max-lg:hover:bg-muted/25'
                                )}
                            >
                                <span className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                                    {String(i + 1).padStart(2, '0')} · {item.tagline}
                                </span>
                                <span className="flex w-full flex-wrap items-baseline gap-x-3">
                                    <span
                                        className={cn(
                                            'text-base font-semibold tracking-tight transition-colors sm:text-lg',
                                            selected ? 'text-foreground' : 'text-muted-foreground group-hover/tab:text-foreground'
                                        )}
                                    >
                                        {item.project.name}
                                    </span>
                                    {item.metric && (
                                        <span className="hidden font-mono text-[11px] text-muted-foreground sm:inline">
                                            <span className="text-foreground">{item.metric.value}</span> {item.metric.label}
                                        </span>
                                    )}
                                </span>
                            </button>

                            {/* lg and up: the details open under the chosen project */}
                            {/*
                             * Every project's details are rendered; the grid-rows trick animates the height
                             * from 0 to its natural size, so the chosen one slides open as the last one closes.
                             * inert keeps the closed ones' links out of the tab order.
                             */}
                            <div
                                inert={!selected}
                                className={cn(
                                    'hidden transition-[grid-template-rows,opacity] duration-300 ease-out motion-reduce:transition-none lg:grid',
                                    selected ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
                                )}
                            >
                                <div className="min-h-0 overflow-hidden">
                                    <Details
                                        item={item}
                                        id={`project-details-${item.project.slug}`}
                                        className={cn(
                                            'pb-3 transition-transform duration-300 ease-out motion-reduce:transition-none',
                                            selected ? 'translate-y-0' : '-translate-y-1'
                                        )}
                                    />
                                </div>
                            </div>
                        </li>
                    )
                })}
            </ul>

            {/*
             * The video. From lg up it is sized from the window height (16:10, so width = height × 1.6),
             * so the whole section fits on one screen. key remounts it so a new project's video loads fresh.
             */}
            <div className="min-w-0 lg:sticky lg:top-24">
                <div className="lg:max-w-[max(26rem,calc((100svh-17rem)*1.6))]">
                    {current.project.video && current.project.preview ? (
                        <ShowcaseVideo
                            key={current.project.slug}
                            src={current.project.video}
                            poster={current.project.preview.cover}
                            name={current.project.name}
                        />
                    ) : null}
                </div>

                {/* Phones and tablets: the details sit under the video */}
                <div key={current.project.slug} className="showcase-fade mt-4 lg:hidden">
                    <h3 className="text-xl font-semibold tracking-tight text-foreground">{current.project.name}</h3>
                    <Details item={current} className="mt-2" />
                </div>
            </div>
        </div>
    )
}
