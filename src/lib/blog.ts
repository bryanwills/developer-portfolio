// Reads blog posts from content/blog/*.md at build time (static export).
//
// A post is a Markdown file with a small front matter block:
//
//   ---
//   title: Moving everything to the netcup VPS
//   date: 2027-01-05
//   summary: One sentence shown on the blog list.
//   tags: homelab, docker
//   draft: false
//   ---
//
// The file name (minus .md) becomes the URL: content/blog/netcup-move.md -> /blog/netcup-move/
// Posts with draft: true are skipped.

import fs from 'fs'
import path from 'path'
import { markdownToHtml } from './markdown'

export interface PostMeta {
  slug: string
  title: string
  date: string
  summary: string
  tags: string[]
}

export interface Post extends PostMeta {
  html: string
}

const BLOG_DIR = path.join(process.cwd(), 'content', 'blog')

function parse(file: string): { meta: Record<string, string>; body: string } {
  const raw = fs.readFileSync(path.join(BLOG_DIR, file), 'utf8').replace(/\r\n/g, '\n')
  const m = raw.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/)
  if (!m) return { meta: {}, body: raw }
  const meta: Record<string, string> = {}
  for (const line of m[1].split('\n')) {
    const kv = line.match(/^([A-Za-z_]+):\s*(.*)$/)
    if (kv) meta[kv[1].toLowerCase()] = kv[2].trim().replace(/^["']|["']$/g, '')
  }
  return { meta, body: m[2] }
}

function toMeta(file: string, meta: Record<string, string>): PostMeta {
  return {
    slug: file.replace(/\.md$/, ''),
    title: meta.title || file.replace(/\.md$/, ''),
    date: meta.date || '1970-01-01',
    summary: meta.summary || '',
    tags: (meta.tags || '').split(',').map((t) => t.trim()).filter(Boolean),
  }
}

function postFiles(): string[] {
  if (!fs.existsSync(BLOG_DIR)) return []
  return fs
    .readdirSync(BLOG_DIR)
    .filter((f) => /^[a-z0-9][a-z0-9-]*\.md$/.test(f))
    .filter((f) => parse(f).meta.draft !== 'true')
}

export function getAllPosts(): PostMeta[] {
  return postFiles()
    .map((f) => toMeta(f, parse(f).meta))
    .sort((a, b) => (a.date < b.date ? 1 : -1))
}

export function getPost(slug: string): Post | null {
  const file = `${slug}.md`
  if (postFiles().indexOf(file) === -1) return null
  const { meta, body } = parse(file)
  return { ...toMeta(file, meta), html: markdownToHtml(body) }
}

export function formatDate(iso: string): string {
  const d = new Date(`${iso}T12:00:00Z`)
  return isNaN(d.getTime())
    ? iso
    : d.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' })
}
