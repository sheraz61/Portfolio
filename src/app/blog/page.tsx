import type { Metadata } from 'next'
import { pageMetadata } from '@/lib/site'
import { BlogSection } from '@/components/blog/blog-section'
import { getArticles } from '@/lib/blog'

export const metadata: Metadata = pageMetadata({
    title: 'Writing',
    description:
        'Articles by Sheraz Hussain: chapter notes from Designing Data-Intensive Applications (2nd edition) and deep dives on system design, backend, frontend and DevOps.',
    path: '/blog',
})

export default async function BlogPage() {
    // Posts are the Markdown files in content/blog
    const articles = await getArticles()

    return (
        <main>
            <BlogSection articles={articles} />
        </main>
    )
}
