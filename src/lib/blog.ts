import 'server-only'
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import matter from 'gray-matter'
import { unified } from 'unified'
import remarkParse from 'remark-parse'
import remarkGfm from 'remark-gfm'
import remarkRehype from 'remark-rehype'
import rehypeSlug from 'rehype-slug'
import rehypePrettyCode from 'rehype-pretty-code'
import rehypeStringify from 'rehype-stringify'
import { visit } from 'unist-util-visit'
import type { Root, Element } from 'hast'
import { SECTIONS, type Article, type SectionKey } from './articles'

/*
 * Blog posts are Markdown files in content/blog/<slug>.md, with images in public/images/blog/<slug>/.
 * Everything is read at build time, so there is no backend: add a file, push, and the site rebuilds.
 *
 * Front matter:
 *   title, date (YYYY-MM-DD), description, tags[], sections[] (first one is the home section),
 *   ddiaChapter (optional), cover (optional, e.g. /images/blog/<slug>/fig-01.png), draft (optional)
 */

const CONTENT_DIR = join(process.cwd(), 'content/blog')
const WORDS_PER_MINUTE = 238
const NEW_FOR_DAYS = 7
const SECTION_KEYS = new Set(SECTIONS.map((s) => s.key))

type Post = Article & { body: string }

function readPost(file: string, now: number): Post | null {
    const slug = file.replace(/\.md$/, '')
    const { data, content } = matter(readFileSync(join(CONTENT_DIR, file), 'utf8'))
    if (data.draft && process.env.NODE_ENV === 'production') return null
    if (!data.title || !data.date) throw new Error(`content/blog/${file} needs a title and a date in its front matter`)

    // YAML turns an unquoted 2026-12-21 into a Date
    const date = data.date instanceof Date ? data.date.toISOString().slice(0, 10) : String(data.date)
    const sections = ((data.sections ?? []) as string[]).filter((s): s is SectionKey => SECTION_KEYS.has(s as SectionKey))
    const words = content.split(/\s+/).filter(Boolean).length
    const ageDays = (now - new Date(`${date}T00:00:00Z`).getTime()) / 86_400_000

    return {
        slug,
        id: slug,
        link: `/blog/${slug}`,
        title: String(data.title),
        date,
        readMinutes: Math.max(1, Math.round(words / WORDS_PER_MINUTE)),
        description: String(data.description ?? ''),
        tags: (data.tags ?? []) as string[],
        sections: sections.length ? sections : ['other'],
        ddiaChapter: data.ddiaChapter ? Number(data.ddiaChapter) : undefined,
        cover: data.cover ? String(data.cover) : undefined,
        isNew: ageDays >= 0 && ageDays <= NEW_FOR_DAYS,
        body: content,
    }
}

function readPosts(): Post[] {
    const now = Date.now()
    return readdirSync(CONTENT_DIR)
        .filter((f) => f.endsWith('.md'))
        .map((f) => readPost(f, now))
        .filter((p): p is Post => p !== null)
        .sort((a, b) => b.date.localeCompare(a.date))
}

function withoutBody(post: Post): Article {
    const article: Partial<Post> = { ...post }
    delete article.body
    return article as Article
}

/** Every published article, newest first, without the body */
export async function getArticles(): Promise<Article[]> {
    return readPosts().map(withoutBody)
}

/* Images load lazily, and external links open in a new tab */
function rehypeArticleTweaks() {
    return (tree: Root) => {
        visit(tree, 'element', (node: Element) => {
            if (node.tagName === 'img') {
                node.properties.loading = 'lazy'
                node.properties.decoding = 'async'
            }
            if (node.tagName === 'a' && /^https?:\/\//.test(String(node.properties.href ?? ''))) {
                node.properties.target = '_blank'
                node.properties.rel = ['noreferrer']
            }
        })
    }
}

async function renderMarkdown(markdown: string) {
    const file = await unified()
        .use(remarkParse)
        .use(remarkGfm)
        .use(remarkRehype)
        .use(rehypeSlug)
        .use(rehypePrettyCode, { theme: { light: 'github-light', dark: 'github-dark' }, keepBackground: false })
        .use(rehypeArticleTweaks)
        .use(rehypeStringify)
        .process(markdown)
    return String(file)
}

/** One article with its body rendered to HTML, plus the posts before and after it */
export async function getArticle(slug: string) {
    const posts = readPosts()
    const index = posts.findIndex((p) => p.slug === slug)
    if (index === -1) return null
    const newer = posts[index - 1]
    const older = posts[index + 1]
    return {
        article: withoutBody(posts[index]),
        html: await renderMarkdown(posts[index].body),
        newer: newer && withoutBody(newer),
        older: older && withoutBody(older),
    }
}

export async function getArticleSlugs() {
    return readPosts().map((p) => p.slug)
}
