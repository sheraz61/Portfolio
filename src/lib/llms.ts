import 'server-only'
import { getArticles, getArticlesWithBody } from './blog'
import { projects } from './projects-data'
import { openSourceProjects } from './open-source-data'
import { getFaqs, getProfileFacts } from './profile'
import { absoluteUrl, site } from './site'

/*
 * /llms.txt (https://llmstxt.org): a Markdown summary of the site for AI assistants and answer
 * engines, with links to the pages that hold the detail. /llms-full.txt adds every article in full.
 * Both are built from the site's own data at build time.
 */

async function summary() {
    const [facts, faqs, articles] = await Promise.all([getProfileFacts(), getFaqs(), getArticles()])
    const lines = [
        `# ${site.name}`,
        '',
        `> ${site.description}`,
        '',
        `${site.name} is open to software engineering roles (backend and full-stack). Contact: ${site.email}. Resume: ${absoluteUrl('/resume.pdf')}.`,
        '',
        '## Key facts',
        '',
        `- Roles: ${site.roles.join(', ')}`,
        `- Education: BS Software Engineering, ${site.university}, ${site.country}`,
        `- Open source: ${facts.mergedPrs} merged pull requests across ${facts.openSourceRepos.length} projects`,
        `- Writing: ${facts.articleCount} published articles`,
        `- Skills: ${site.skills.join(', ')}`,
        `- Profiles: ${Object.values(site.socials).join(', ')}`,
        '',
        '## Pages',
        '',
        `- [About](${absoluteUrl('/about')}): background, what he is looking for, and answers to common questions`,
        `- [Projects](${absoluteUrl('/projects')}): everything he has built, with walkthrough videos`,
        `- [Open source](${absoluteUrl('/open-source')}): merged pull requests, each linked to GitHub`,
        `- [Blog](${absoluteUrl('/blog')}): articles on backend engineering and system design`,
        `- [Contact](${absoluteUrl('/connect')})`,
        '',
        '## Projects',
        '',
        ...projects.map(
            (p) => `- [${p.name}](${absoluteUrl(`/projects/${p.slug}`)}): ${p.featured?.summary ?? p.description} Stack: ${p.stack.join(', ')}.`,
        ),
        '',
        '## Open source',
        '',
        ...openSourceProjects.map(
            (p) => `- [${p.name}](${absoluteUrl(`/open-source/${p.slug}`)}): ${p.pullRequests.length} merged PRs. ${p.description}`,
        ),
        '',
        '## Articles',
        '',
        ...articles.map((a) => `- [${a.title}](${absoluteUrl(a.link)}): ${a.description}`),
        '',
        '## Questions and answers',
        '',
        ...faqs.flatMap((f) => [`### ${f.question}`, '', f.answer, '']),
    ]
    return lines.join('\n')
}

export async function llmsTxt() {
    return summary()
}

export async function llmsFullTxt() {
    const posts = await getArticlesWithBody()
    const full = posts.map((p) =>
        [
            `## ${p.title}`,
            '',
            `URL: ${absoluteUrl(p.link)}`,
            `Published: ${p.date}${p.updated ? ` · Updated: ${p.updated}` : ''}`,
            '',
            // Image paths in posts are site-relative; make them absolute so they work out of context
            p.body.replace(/\]\((\/[^)]+)\)/g, (_, path: string) => `](${absoluteUrl(path)})`).trim(),
            '',
        ].join('\n'),
    )
    return `${await summary()}\n## Full articles\n\n${full.join('\n---\n\n')}`
}

export const textResponse = (body: string) =>
    new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } })
