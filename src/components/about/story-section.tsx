import Link from 'next/link'

/* Most recent first: by the year each chapter ends, then the year it started */
const timeline = [
    {
        period: '2026',
        title: 'DevWeekend Fellowship',
        place: 'Developer fellowship',
        detail: 'Silver Fellow',
    },
    {
        period: '2025 - 2026',
        title: 'CALICO Competitive Programming',
        place: 'UC Berkeley competitive programming',
        detail: 'Ranked #22 in Pakistan',
    },
    {
        period: '2024 - 2026',
        title: 'Building Independently',
        place: 'Full-stack, backend, and AI/ML projects',
        detail: 'LearnEx · Mockly · CampusGuard · Vendora',
    },
    {
        period: '2022 - 2026',
        title: 'BS Software Engineering',
        place: 'University of Sargodha',
        detail: 'CGPA 3.75 / 4.00',
    },
    {
        period: '2025',
        title: 'CodeFusion Hackathon',
        place: '2nd place',
        detail: 'Built and shipped a working product under a hard deadline',
    },
    {
        period: '2024',
        title: 'Meta Front-End Developer Certificate',
        place: 'Meta · Coursera',
        detail: 'Professional Certificate',
    },
]

/* Project name in the story, linking to its project page */
function ProjectLink({ slug, children }: { slug: string; children: string }) {
    return (
        <Link
            href={`/projects/${slug}`}
            className="font-medium text-foreground underline decoration-border underline-offset-4 transition-colors hover:decoration-foreground"
        >
            {children}
        </Link>
    )
}

export function StorySection() {
    return (
        <section className="border-b border-border">
            <div className="mx-auto max-w-5xl px-6 py-16 sm:py-24">

                {/* ─── Story Header & Body ─── */}
                <div className="max-w-3xl space-y-6 text-pretty leading-relaxed text-muted-foreground lg:max-w-none lg:text-justify">

                    {/* Page heading */}
                    <div>
                        <p className="font-mono text-xs uppercase tracking-wider text-primary">About</p>
                        <h1 className="mt-3 text-balance text-4xl font-semibold tracking-tight text-foreground sm:text-5xl">
                            The story so far
                        </h1>
                    </div>

                    {/* Origin */}
                    <p className="pt-4 font-mono text-xs uppercase tracking-wider text-primary">
                        How it started
                    </p>

                    <p className="text-lg text-foreground/90 leading-relaxed">
                        I did not grow up around engineers or computers. I grew up around agriculture
                        and family farming, where work was physical and solutions required patience.
                    </p>

                    <p>
                        In farming, you learn very early that everything is an interconnected system:
                        water channels have to flow without bottlenecks, timing determines the entire
                        season&apos;s yield, and when a mechanical pump or engine breaks down, you take
                        it apart with your hands to understand why it stopped working.
                    </p>

                    <p>
                        My shift toward technology happened during the COVID lockdown. When classes
                        abruptly moved online, my daily environment shifted from open fields to a computer
                        screen. While attending virtual lectures, I realized that software operates on
                        the exact same principles as physical systems: data flows through pipelines like
                        water in channels, servers manage capacity like storage silos, and systems require
                        solid foundations and careful maintenance to remain reliable.
                    </p>

                    <p>
                        As the first person in my family to pursue software engineering, I entered the
                        University of Sargodha in 2022. Without a predefined roadmap, I relied on the
                        discipline I learned at home: show up every day, dig into the fundamentals, and
                        keep building until it works.
                    </p>

                    {/* Fundamentals */}
                    <p className="pt-4 font-mono text-xs uppercase tracking-wider text-primary">
                        Starting with the fundamentals
                    </p>

                    <p>
                        With no roadmap to follow, I needed a starting point of my own, and I chose C++.
                        I began with the fundamentals of programming, learned the language itself, and
                        then moved on to object-oriented programming. My seniors kept telling me how much
                        data structures matter, so I learned those in C++ as well, and I never stopped
                        practicing. To date, I have solved 350+ problems on LeetCode.
                    </p>

                    <p>
                        Building those fundamentals first is what lets me pick up any language with
                        confidence. The concepts carry over, so moving on to JavaScript, TypeScript, and
                        Python felt natural, and I now work in all of them.
                    </p>

                    <p>
                        Once the basics felt solid, I wanted to test them under pressure. Contests and
                        hackathons taught me something a classroom couldn&apos;t: how to
                        learn quickly and build at a fast pace. At the CodeFusion Hackathon I took 2nd
                        place and won a $100 prize, something I could not have imagined when I first
                        started writing code.
                    </p>

                    {/* Community */}
                    <p className="pt-4 font-mono text-xs uppercase tracking-wider text-primary">
                        Learning by doing
                    </p>

                    <p>
                        Solving problems was one thing; building real products was another. In the
                        final year of my degree, I joined DevWeekends, a community that guides
                        students, fresh graduates, and working professionals to shape both their skills
                        and their personality. Their mentors sharpened my MERN stack skills, and through
                        their guided, learn-by-doing mentorship I built{' '}
                        <ProjectLink slug="mockly">Mockly</ProjectLink>,{' '}
                        <ProjectLink slug="campusguard">CampusGuard</ProjectLink>,{' '}
                        <ProjectLink slug="vendora">Vendora</ProjectLink>, and{' '}
                        <ProjectLink slug="learnex">LearnEx</ProjectLink>.
                    </p>

                    <p>
                        More than any framework, DevWeekends made me accountable for my work. I learned
                        to take responsibility for what I build, and I learned a lot along the way.
                    </p>

                    {/* Now */}
                    <p className="pt-4 font-mono text-xs uppercase tracking-wider text-primary">
                        Where I am now
                    </p>

                    <p>
                        That sense of ownership is what drew me to open source. Having graduated in 2026
                        with a 3.75 CGPA, I now work as an open-source developer on real-world projects.
                        I contribute to{' '}
                        <Link
                            href="/open-source/pathment"
                            className="font-medium text-foreground underline decoration-border underline-offset-4 transition-colors hover:decoration-foreground"
                        >
                            Pathment
                        </Link>
                        , a mentoring platform with 3,000+ active users.
                    </p>

                    <p>
                        From there, I wanted to go deeper into how large systems work. I am now exploring
                        Jaeger, the CNCF distributed tracing project, where I am learning Go and backend
                        engineering while working on distributed tracing, with the goal of contributing to
                        it. Alongside that, I study distributed systems through{' '}
                        <Link
                            href="/blog#ddia"
                            className="italic text-foreground underline decoration-border underline-offset-4 transition-colors hover:decoration-foreground"
                        >
                            Designing Data-Intensive Applications
                        </Link>
                        . I am still learning and exploring every day.
                    </p>

                    <blockquote className="!mt-10 border-l-2 border-primary pl-5 text-lg text-foreground italic sm:text-xl">
                        Whether cultivating a field or designing a backend, good engineering comes down
                        to the same core principle: build solid foundations, eliminate bottlenecks, and
                        respect the details.
                    </blockquote>
                </div>

                {/* ─── Horizontal Timeline / Milestones ─── */}
                <div className="mt-16 pt-12 border-t border-border">
                    <div>
                        <p className="font-mono text-xs uppercase tracking-wider text-primary">
                            Timeline &amp; Milestones
                        </p>
                        <h2 className="mt-2 text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
                            Key chapters along the way
                        </h2>
                    </div>

                    <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                        {timeline.map((item) => (
                            <div
                                key={item.title}
                                className="group relative flex flex-col justify-between rounded-xl border border-border bg-card/40 p-5 transition-colors hover:border-primary/40 hover:bg-card"
                            >
                                <div>
                                    <div className="flex items-center justify-between gap-2">
                                        <span className="rounded-md bg-secondary px-2.5 py-1 font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
                                            {item.period}
                                        </span>
                                    </div>
                                    <h3 className="mt-3 text-base font-semibold text-foreground">
                                        {item.title}
                                    </h3>
                                    <p className="mt-1 text-sm text-muted-foreground">
                                        {item.place}
                                    </p>
                                </div>
                                {item.detail && (
                                    <p className="mt-3 border-t border-border/60 pt-2 text-xs text-muted-foreground/80 font-mono">
                                        {item.detail}
                                    </p>
                                )}
                            </div>
                        ))}
                    </div>
                </div>

            </div>
        </section>
    )
}
