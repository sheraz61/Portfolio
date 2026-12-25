import Link from 'next/link'
import { ArrowRightIcon } from 'lucide-react'
import { featuredProjects, projects } from '@/lib/projects-data'
import { ProjectSwitcher, type SwitcherItem } from './project-switcher'

/*
 * Projects that have no `featured` block still need a short line for the switcher.
 * Written from each project's own highlights in projects-data.ts, nothing added.
 */
const EXTRA: Record<string, Omit<SwitcherItem, 'project'>> = {
    mockly: {
        tagline: 'AI interview platform',
        summary:
            'Generates technical interview questions with Gemini, takes spoken answers through speech-to-text and scores them, with OTP email verification, JWT auth and a 3-interviews-a-day rate limit.',
        stack: ['React', 'Node.js', 'Express', 'MongoDB', 'Gemini API'],
    },
}

/* Featured projects first, in their set order, then the other projects listed in EXTRA */
function switcherItems(): SwitcherItem[] {
    const featured: SwitcherItem[] = featuredProjects.map((p) => ({
        project: p,
        tagline: p.featured.tagline,
        summary: p.featured.summary,
        stack: p.featured.stack,
        metric: p.featured.metric,
        badge: p.featured.badge,
    }))
    const others = projects
        .filter((p) => !p.featured && EXTRA[p.slug])
        .map((p) => ({ project: p, ...EXTRA[p.slug] }))
    return [...featured, ...others]
}

export function ProjectsPreviewSection() {
    return (
        <section id="work" className="border-b border-border">
            <div className="mx-auto max-w-5xl px-6 py-16 sm:py-24">
                {/* Header */}
                <div className="flex items-end justify-between gap-4">
                    <div>
                        <p className="font-mono text-xs uppercase tracking-wider text-primary">Selected work</p>
                        <h2 className="mt-3 text-balance text-3xl font-semibold tracking-tight sm:text-4xl">
                            Things I&apos;ve built
                        </h2>
                        <p className="mt-3 text-sm text-muted-foreground">
                            Pick a project to watch its walkthrough.
                        </p>
                    </div>
                    <Link
                        href="/projects"
                        className="hidden shrink-0 items-center gap-1 font-mono text-xs text-muted-foreground transition-colors hover:text-foreground sm:flex"
                    >
                        View all projects
                        <ArrowRightIcon className="size-3.5" />
                    </Link>
                </div>

                <div className="mt-6">
                    <ProjectSwitcher items={switcherItems()} />
                </div>

                {/* Mobile CTA */}
                <Link
                    href="/projects"
                    className="mt-8 flex items-center gap-1 font-mono text-xs text-muted-foreground transition-colors hover:text-foreground sm:hidden"
                >
                    View all projects
                    <ArrowRightIcon className="size-3.5" />
                </Link>
            </div>
        </section>
    )
}
