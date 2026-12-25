import { getArticlesWithBody } from '@/lib/blog'
import { absoluteUrl, site } from '@/lib/site'

// The blog's RSS feed. Feed readers, newsletters and some search tools pick new posts up from here.
export const dynamic = 'force-static'

const escape = (text: string) =>
    text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

const rfc822 = (day: string) => new Date(`${day}T00:00:00Z`).toUTCString()

export async function GET() {
    const posts = await getArticlesWithBody()
    const items = posts.map(
        (p) => `    <item>
      <title>${escape(p.title)}</title>
      <link>${absoluteUrl(p.link)}</link>
      <guid isPermaLink="true">${absoluteUrl(p.link)}</guid>
      <pubDate>${rfc822(p.date)}</pubDate>
      <description>${escape(p.description)}</description>
${p.tags.map((t) => `      <category>${escape(t)}</category>`).join('\n')}
      <dc:creator>${escape(site.name)}</dc:creator>
    </item>`,
    )
    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:dc="http://purl.org/dc/elements/1.1/">
  <channel>
    <title>${escape(`${site.name}: Writing`)}</title>
    <link>${absoluteUrl('/blog')}</link>
    <atom:link href="${absoluteUrl('/rss.xml')}" rel="self" type="application/rss+xml" />
    <description>Articles by ${escape(site.name)} on backend engineering, system design and how software works.</description>
    <language>en</language>
${posts[0] ? `    <lastBuildDate>${rfc822(posts[0].updated ?? posts[0].date)}</lastBuildDate>\n` : ''}${items.join('\n')}
  </channel>
</rss>
`
    return new Response(xml, { headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' } })
}
