import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowLeftIcon, ArrowRightIcon } from 'lucide-react'
import { getArticle, getArticleSlugs } from '@/lib/blog'
import { DDIA_CHAPTERS, type Article } from '@/lib/articles'
import { absoluteUrl, pageMetadata, site } from '@/lib/site'
import { JsonLd, breadcrumbSchema, personId, websiteId } from '@/components/json-ld'
import { ArticleMeta } from '@/components/writing/article-parts'

type Props = { params: Promise<{ slug: string }> }

// Only the Markdown files in content/blog get a page
export const dynamicParams = false

export async function generateStaticParams() {
    return (await getArticleSlugs()).map((slug) => ({ slug }))
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
    const post = await getArticle((await params).slug)
    if (!post) return {}
    const { article } = post
    const base = pageMetadata({
        title: article.title,
        description: article.description,
        path: article.link,
        type: 'article',
        // The title card from ./opengraph-image.tsx
        image: { url: `${article.link}/opengraph-image`, width: 1200, height: 630, alt: article.title },
    })
    return {
        ...base,
        openGraph: {
            ...base.openGraph,
            type: 'article',
            publishedTime: article.date,
            modifiedTime: article.updated ?? article.date,
            authors: [site.url],
            tags: article.tags,
        },
        keywords: article.tags,
        authors: [{ name: site.name, url: site.url }],
    }
}

function NeighbourLink({ article, direction }: { article?: Article; direction: 'newer' | 'older' }) {
    if (!article) return <span />
    const older = direction === 'older'
    return (
        <Link
            href={article.link}
            className={`group flex flex-col gap-2 rounded-2xl border border-border p-5 transition-colors hover:border-foreground/30 ${older ? 'sm:text-right' : ''}`}
        >
            <span
                className={`inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-widest text-muted-foreground ${older ? 'sm:justify-end' : ''}`}
            >
                {!older && <ArrowLeftIcon className="size-3.5" />}
                {older ? 'Older' : 'Newer'}
                {older && <ArrowRightIcon className="size-3.5" />}
            </span>
            <span className="text-pretty font-semibold leading-snug tracking-tight text-foreground decoration-foreground/60 underline-offset-4 group-hover:underline">
                {article.title}
            </span>
        </Link>
    )
}

export default async function ArticlePage({ params }: Props) {
    const post = await getArticle((await params).slug)
    if (!post) notFound()
    const { article, html, newer, older } = post
    const chapter = article.ddiaChapter && DDIA_CHAPTERS.find((c) => c.number === article.ddiaChapter)

    return (
        <main>
            <JsonLd
                data={[
                    breadcrumbSchema([
                        { name: 'Blog', path: '/blog' },
                        { name: article.title, path: article.link },
                    ]),
                    {
                        '@context': 'https://schema.org',
                        '@type': 'BlogPosting',
                        headline: article.title,
                        description: article.description,
                        datePublished: article.date,
                        dateModified: article.updated ?? article.date,
                        inLanguage: 'en',
                        isPartOf: { '@id': websiteId },
                        url: absoluteUrl(article.link),
                        mainEntityOfPage: absoluteUrl(article.link),
                        keywords: article.tags.join(', '),
                        ...(article.cover && { image: absoluteUrl(article.cover) }),
                        author: { '@id': personId },
                        publisher: { '@id': personId },
                    },
                ]}
            />

            <article className="mx-auto max-w-3xl px-6 py-16 sm:py-24">
                <Link
                    href="/blog"
                    className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
                >
                    <ArrowLeftIcon className="size-4" />
                    All writing
                </Link>

                <header className="mt-8 border-b border-border pb-8">
                    <ArticleMeta article={article} />
                    <h1 className="mt-5 text-balance text-3xl font-semibold leading-[1.1] tracking-tight text-foreground sm:text-5xl">
                        {article.title}
                    </h1>
                    {chapter && (
                        <p className="mt-4 text-sm text-muted-foreground">
                            Notes on <span className="text-foreground">Designing Data-Intensive Applications</span>, chapter{' '}
                            {chapter.number}: {chapter.title}
                        </p>
                    )}
                </header>

                <div className="article-body mt-10" dangerouslySetInnerHTML={{ __html: html }} />

                <footer className="mt-16 border-t border-border pt-8">
                    <p className="text-sm text-muted-foreground">
                        Written by <span className="font-medium text-foreground">{site.name}</span>. Questions or thoughts?{' '}
                        <Link href="/connect" className="font-medium text-foreground underline underline-offset-4">
                            Get in touch
                        </Link>
                        .
                    </p>
                    {(newer || older) && (
                        <nav aria-label="More articles" className="mt-8 grid gap-4 sm:grid-cols-2">
                            <NeighbourLink article={newer} direction="newer" />
                            <NeighbourLink article={older} direction="older" />
                        </nav>
                    )}
                </footer>
            </article>
        </main>
    )
}
