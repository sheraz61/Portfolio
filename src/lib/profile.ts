import 'server-only'
import { getArticles } from './blog'
import { SECTIONS } from './articles'
import { featuredProjects } from './projects-data'
import { contributionStats, openSourceProjects } from './open-source-data'
import { absoluteUrl, site } from './site'

/*
 * Plain-language facts about Sheraz, built from the same data the pages use, so they can't drift.
 * Answer engines (Google AI Overviews, ChatGPT, Perplexity) quote short, direct answers: the FAQ on
 * /about, its FAQPage schema and /llms.txt all read from here.
 * Keep every answer true and checkable; nothing here should be rounded up.
 */

export type Faq = { question: string; answer: string }

const list = (items: string[]) =>
    items.length <= 1 ? (items[0] ?? '') : `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`

export async function getProfileFacts() {
    const articles = await getArticles()
    const allPrs = openSourceProjects.flatMap((p) => p.pullRequests)
    const prs = contributionStats(allPrs)
    const topics = SECTIONS.filter((s) => s.key !== 'other' && articles.some((a) => a.sections.includes(s.key))).map(
        (s) => (s.key === 'ddia' ? 'notes on Designing Data-Intensive Applications' : s.label.toLowerCase()),
    )
    return {
        articleCount: articles.length,
        mergedPrs: prs.merged,
        openSourceRepos: openSourceProjects.map((p) => ({
            name: p.name,
            merged: p.pullRequests.length,
            url: absoluteUrl(`/open-source/${p.slug}`),
        })),
        featured: featuredProjects.map((p) => ({
            name: p.name,
            tagline: p.featured.tagline,
            summary: p.featured.summary,
            url: absoluteUrl(`/projects/${p.slug}`),
        })),
        topics,
    }
}

export async function getFaqs(): Promise<Faq[]> {
    const f = await getProfileFacts()
    return [
        {
            question: 'Who is Sheraz Hussain?',
            answer: `Sheraz Hussain is a full-stack and backend software engineer from ${site.country} and a BS Software Engineering graduate of the ${site.university}. He builds production web apps and APIs with TypeScript, Next.js, Node.js and MongoDB, contributes to open source, and writes about backend engineering and system design.`,
        },
        {
            question: 'Is Sheraz Hussain open to new roles?',
            answer: `Yes. Sheraz is open to software engineering roles, especially backend and full-stack work where he can own features end to end and work on how production systems scale and stay reliable. The fastest way to reach him is email at ${site.email}.`,
        },
        {
            question: 'What does Sheraz Hussain specialise in?',
            answer: `Backend and full-stack engineering: REST APIs, authentication and payments, real-time features with Socket.io, caching with Redis, and data modelling in MongoDB and PostgreSQL. He also studies system design in depth and writes chapter-by-chapter notes on Designing Data-Intensive Applications.`,
        },
        {
            question: 'What has Sheraz Hussain built?',
            answer: `His main projects are ${list(f.featured.map((p) => `${p.name} (${p.tagline})`))}. Each project page has a walkthrough video, the features he built, the tech stack and a link to the source code.`,
        },
        {
            question: 'What open source has Sheraz Hussain contributed to?',
            answer: `He has ${f.mergedPrs} merged pull requests across ${list(f.openSourceRepos.map((r) => `${r.name} (${r.merged})`))}. Every pull request is linked from his open source page so it can be checked on GitHub.`,
        },
        {
            question: 'What does Sheraz Hussain write about?',
            answer: `He has published ${f.articleCount} articles on his blog, covering ${list(f.topics)}. They explain how real systems work in plain language, with diagrams and code.`,
        },
        {
            question: 'Which technologies does Sheraz Hussain work with?',
            answer: `${list([...site.skills])}.`,
        },
        {
            question: 'How can I contact Sheraz Hussain?',
            answer: `Email ${site.email}, or reach him on LinkedIn (${site.socials.linkedin}) or GitHub (${site.socials.github}). His resume is at ${absoluteUrl('/resume.pdf')}.`,
        },
    ]
}

/** FAQPage structured data for the same questions shown on the page */
export function faqSchema(faqs: Faq[]) {
    return {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: faqs.map((f) => ({
            '@type': 'Question',
            name: f.question,
            acceptedAnswer: { '@type': 'Answer', text: f.answer },
        })),
    }
}
