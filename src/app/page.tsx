import { HeroSection } from '@/components/home/hero-section'
import { GitHubActivity } from '@/components/home/github-activity'
import { TechStackSection } from '@/components/home/tech-stack-section'
import { ProjectsPreviewSection } from '@/components/home/projects-preview-section'
import { ArticlesSection } from '@/components/home/articles-section'
import { BeyondSection } from '@/components/home/beyond-section'
import { ContactSection } from '@/components/home/contact-section'
import { getGitHubContributions } from '@/lib/github-contributions'
import { getArticles } from '@/lib/blog'

export default async function Page() {
  // GitHub is cached on the server for 12 hours (null hides the widget); articles are read from content/blog
  const [contributions, articles] = await Promise.all([getGitHubContributions(), getArticles()])

  return (
    <main>
      <HeroSection activity={contributions ? <GitHubActivity data={contributions} /> : null} />
      <TechStackSection />
      <ProjectsPreviewSection />
      <ArticlesSection articles={articles} />
      <BeyondSection />
      <ContactSection />
    </main>
  )
}
