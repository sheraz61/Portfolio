/*
 * Shared article types and labels, safe to import from client components.
 * The posts themselves are Markdown files in content/blog, read by src/lib/blog.ts.
 */

export type SectionKey = 'ddia' | 'system-design' | 'backend' | 'frontend' | 'devops' | 'other'

export const SECTIONS: { key: SectionKey; label: string }[] = [
    { key: 'ddia', label: 'DDIA' },
    { key: 'system-design', label: 'System Design' },
    { key: 'backend', label: 'Backend' },
    { key: 'frontend', label: 'Frontend' },
    { key: 'devops', label: 'DevOps' },
    { key: 'other', label: 'Other reading' },
]

/* Designing Data-Intensive Applications, 2nd edition (Kleppmann & Riccomini) */
export const DDIA_CHAPTERS: { number: number; title: string }[] = [
    { number: 1, title: 'Trade-offs in Data Systems Architecture' },
    { number: 2, title: 'Defining Nonfunctional Requirements' },
    { number: 3, title: 'Data Models and Query Languages' },
    { number: 4, title: 'Storage and Retrieval' },
    { number: 5, title: 'Encoding and Evolution' },
    { number: 6, title: 'Replication' },
    { number: 7, title: 'Sharding' },
    { number: 8, title: 'Transactions' },
    { number: 9, title: 'The Trouble with Distributed Systems' },
    { number: 10, title: 'Consistency and Consensus' },
    { number: 11, title: 'Batch Processing' },
    { number: 12, title: 'Stream Processing' },
    { number: 13, title: 'A Philosophy of Streaming Systems' },
    { number: 14, title: 'Doing the Right Thing' },
]

export type Article = {
    /** The file name without .md; also the URL segment */
    slug: string
    /** Same as slug; kept as a stable key for lists and generated covers */
    id: string
    title: string
    /** /blog/<slug> */
    link: string
    /** YYYY-MM-DD */
    date: string
    /** YYYY-MM-DD, when a published post was last changed; front matter `updated` */
    updated?: string
    readMinutes: number
    description: string
    tags: string[]
    /** The first section is the article's home; it also appears under the others when filtering */
    sections: SectionKey[]
    ddiaChapter?: number
    /** Image under public/, shown on cards and as the social preview */
    cover?: string
    isNew: boolean
}

export function formatArticleDate(date: string) {
    return new Date(`${date}T00:00:00Z`).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        timeZone: 'UTC',
    })
}

export function sectionLabel(key: SectionKey) {
    return SECTIONS.find((s) => s.key === key)?.label ?? key
}
