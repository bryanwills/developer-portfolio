import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import Header from '@/components/Header'
import Footer from '@/components/Footer'
import { formatDate, getAllPosts, getPost } from '@/lib/blog'

// Static export: every post page is built ahead of time, unknown slugs 404.
export const dynamicParams = false

export function generateStaticParams() {
  return getAllPosts().map((p) => ({ slug: p.slug }))
}

type Props = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const post = getPost(slug)
  if (!post) return { title: 'Post not found | Bryan Wills' }
  return {
    title: `${post.title} | Bryan Wills`,
    description: post.summary,
    openGraph: { type: 'article', title: post.title, description: post.summary, url: `https://bryanwills.dev/blog/${post.slug}/` },
  }
}

export default async function BlogPost({ params }: Props) {
  const { slug } = await params
  const post = getPost(slug)
  if (!post) notFound()

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="pt-20">
        <article className="py-16">
          <div className="container max-w-3xl">
            <a href="/blog/" className="text-sm text-muted-foreground hover:text-primary transition-colors">
              &larr; All posts
            </a>
            <h1 className="text-3xl lg:text-4xl font-bold tracking-tight mt-6 mb-2">{post.title}</h1>
            <p className="text-sm text-muted-foreground mb-10">{formatDate(post.date)}</p>
            <div className="blog-prose" dangerouslySetInnerHTML={{ __html: post.html }} />
          </div>
        </article>
      </main>
      <Footer />
    </div>
  )
}
