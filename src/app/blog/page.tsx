import type { Metadata } from 'next'
import Header from '@/components/Header'
import Footer from '@/components/Footer'
import { Badge } from '@/components/ui/badge'
import { formatDate, getAllPosts } from '@/lib/blog'

export const metadata: Metadata = {
  title: 'Blog | Bryan Wills',
  description: 'Build notes on homelab, self-hosting, AI agents and the apps Bryan Wills is working on.',
}

export default function BlogIndex() {
  const posts = getAllPosts()

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="pt-20">
        <section className="py-16">
          <div className="container max-w-3xl">
            <h1 className="text-3xl lg:text-4xl font-bold tracking-tight mb-4">Blog</h1>
            <p className="text-lg text-muted-foreground mb-12">
              Build notes on homelab, self-hosting, AI agents and the apps on my roadmap.
            </p>

            {posts.length === 0 && <p className="text-muted-foreground">First post coming soon.</p>}

            <ul className="space-y-8">
              {posts.map((post) => (
                <li key={post.slug} className="border-b pb-8">
                  <a href={`/blog/${post.slug}/`} className="group block space-y-2">
                    <p className="text-sm text-muted-foreground">{formatDate(post.date)}</p>
                    <h2 className="text-2xl font-semibold group-hover:text-primary transition-colors">
                      {post.title}
                    </h2>
                    {post.summary && <p className="text-muted-foreground">{post.summary}</p>}
                    {post.tags.length > 0 && (
                      <div className="flex flex-wrap gap-2 pt-1">
                        {post.tags.map((tag) => (
                          <Badge key={tag} variant="outline" className="text-xs">
                            {tag}
                          </Badge>
                        ))}
                      </div>
                    )}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  )
}
