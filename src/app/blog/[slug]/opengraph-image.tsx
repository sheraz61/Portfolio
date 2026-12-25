import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { ImageResponse } from 'next/og'
import { getArticle, getArticleSlugs } from '@/lib/blog'
import { DDIA_CHAPTERS, formatArticleDate, sectionLabel } from '@/lib/articles'
import { site } from '@/lib/site'

// The card shown when an article is shared on LinkedIn, X, WhatsApp or Slack: its title, section,
// date and read time, in the same style as the site's main card.
export const alt = `Article by ${site.name}`
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'

export async function generateStaticParams() {
    return (await getArticleSlugs()).map((slug) => ({ slug }))
}

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
    const post = await getArticle((await params).slug)
    const portrait = await readFile(join(process.cwd(), 'public/og-portrait.jpg'), 'base64')
    const article = post?.article
    const title = article?.title ?? site.name
    const chapter = article?.ddiaChapter && DDIA_CHAPTERS.find((c) => c.number === article.ddiaChapter)
    const kicker = chapter
        ? `DDIA · Chapter ${chapter.number}`
        : article
          ? sectionLabel(article.sections[0])
          : 'Writing'
    // Long titles step down so they fit in three lines
    const fontSize = title.length > 90 ? 50 : title.length > 60 ? 58 : 68

    return new ImageResponse(
        (
            <div
                style={{
                    width: '100%',
                    height: '100%',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    padding: '72px 80px',
                    background: '#0a0a0a',
                    color: '#fafafa',
                }}
            >
                <div style={{ display: 'flex', flexDirection: 'column' }}>
                    <div style={{ fontSize: 24, letterSpacing: 4, color: '#a78bfa', textTransform: 'uppercase' }}>
                        {kicker}
                    </div>
                    <div
                        style={{
                            marginTop: 28,
                            fontSize,
                            fontWeight: 700,
                            letterSpacing: -1.5,
                            lineHeight: 1.1,
                            maxWidth: 1040,
                        }}
                    >
                        {title}
                    </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
                    <img
                        src={`data:image/jpeg;base64,${portrait}`}
                        alt=""
                        width={72}
                        height={72}
                        style={{ borderRadius: 999, objectFit: 'cover', border: '1px solid #262626' }}
                    />
                    <div style={{ display: 'flex', flexDirection: 'column' }}>
                        <div style={{ fontSize: 28, fontWeight: 600 }}>{site.name}</div>
                        <div style={{ fontSize: 22, color: '#a3a3a3', marginTop: 4 }}>
                            {article
                                ? `${formatArticleDate(article.date)} · ${article.readMinutes} min read · ${site.url.replace(/^https?:\/\//, '')}`
                                : site.url.replace(/^https?:\/\//, '')}
                        </div>
                    </div>
                </div>
            </div>
        ),
        size,
    )
}
