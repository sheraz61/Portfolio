import type { MetadataRoute } from 'next'
import { projectVideo, projects } from '@/lib/projects-data'
import { openSourceProjects } from '@/lib/open-source-data'
import { absoluteUrl } from '@/lib/site'

// Next.js writes video titles and descriptions into the XML as they are, so escape them here
const xml = (text: string) =>
    text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

// Served at /sitemap.xml. New projects and open source repos are picked up from the data files.
export default function sitemap(): MetadataRoute.Sitemap {
    const now = new Date()

    const pages: MetadataRoute.Sitemap = [
        { url: absoluteUrl('/'), changeFrequency: 'weekly', priority: 1 },
        { url: absoluteUrl('/about'), changeFrequency: 'monthly', priority: 0.9 },
        { url: absoluteUrl('/projects'), changeFrequency: 'monthly', priority: 0.9 },
        { url: absoluteUrl('/open-source'), changeFrequency: 'weekly', priority: 0.8 },
        { url: absoluteUrl('/blog'), changeFrequency: 'weekly', priority: 0.8 },
        { url: absoluteUrl('/connect'), changeFrequency: 'yearly', priority: 0.6 },
    ].map((page) => ({ ...page, lastModified: now }) as MetadataRoute.Sitemap[number])

    const projectPages: MetadataRoute.Sitemap = projects.map((p) => {
        const video = projectVideo(p)
        return {
            url: absoluteUrl(`/projects/${p.slug}`),
            lastModified: now,
            changeFrequency: 'monthly',
            priority: 0.7,
            ...(p.preview && { images: [xml(absoluteUrl(p.preview.cover))] }),
            ...(video && {
                videos: [
                    {
                        title: xml(video.title),
                        description: xml(video.description),
                        thumbnail_loc: xml(video.thumbnailUrl),
                        content_loc: xml(video.contentUrl),
                        ...(video.uploadDate && { publication_date: video.uploadDate }),
                    },
                ],
            }),
        }
    })

    const openSourcePages: MetadataRoute.Sitemap = openSourceProjects.map((p) => ({
        url: absoluteUrl(`/open-source/${p.slug}`),
        // Newest merged PR is first in the list
        lastModified: p.pullRequests[0] ? new Date(p.pullRequests[0].mergedAt) : now,
        changeFrequency: 'weekly',
        priority: 0.7,
    }))

    return [...pages, ...projectPages, ...openSourcePages]
}
