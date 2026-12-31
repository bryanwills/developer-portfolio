// Small, dependency-free Markdown to HTML for blog posts.
// Supports: # to #### headings, paragraphs, - and 1. lists, > quotes, ``` code
// fences, ---, **bold**, *italic*, `code` and [links](https://...).
// All text is HTML-escaped first, so a post can't inject scripts.

const escapeHtml = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

const safeHref = (href: string) =>
  /^(https?:\/\/|\/|#|mailto:)/i.test(href) ? href : '#'

function inline(text: string): string {
  const codes: string[] = []
  let s = escapeHtml(text).replace(/`([^`]+)`/g, (_, c) => {
    codes.push(`<code>${c}</code>`)
    return `\u0000${codes.length - 1}\u0000`
  })
  s = s
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, label, href) => {
      const url = safeHref(href.replace(/&amp;/g, '&'))
      const external = /^https?:\/\//i.test(url)
      return `<a href="${escapeHtml(url)}"${external ? ' target="_blank" rel="noopener noreferrer"' : ''}>${label}</a>`
    })
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|[^*])\*([^*\s][^*]*)\*/g, '$1<em>$2</em>')
  return s.replace(/\u0000(\d+)\u0000/g, (_, i) => codes[Number(i)])
}

export function markdownToHtml(md: string): string {
  const lines = md.replace(/\r\n/g, '\n').split('\n')
  const out: string[] = []
  let para: string[] = []
  let list: { tag: 'ul' | 'ol'; items: string[] } | null = null
  let quote: string[] = []

  const flushPara = () => {
    if (para.length) out.push(`<p>${inline(para.join(' '))}</p>`)
    para = []
  }
  const flushList = () => {
    if (list) out.push(`<${list.tag}>${list.items.map((i) => `<li>${inline(i)}</li>`).join('')}</${list.tag}>`)
    list = null
  }
  const flushQuote = () => {
    if (quote.length) out.push(`<blockquote><p>${inline(quote.join(' '))}</p></blockquote>`)
    quote = []
  }
  const flushAll = () => {
    flushPara()
    flushList()
    flushQuote()
  }

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]

    const fence = line.match(/^```\s*([\w-]*)\s*$/)
    if (fence) {
      flushAll()
      const body: string[] = []
      i++
      while (i < lines.length && !/^```\s*$/.test(lines[i])) body.push(lines[i++])
      const cls = fence[1] ? ` class="language-${fence[1]}"` : ''
      out.push(`<pre><code${cls}>${escapeHtml(body.join('\n'))}</code></pre>`)
      continue
    }

    if (/^\s*$/.test(line)) {
      flushAll()
      continue
    }

    const heading = line.match(/^(#{1,4})\s+(.*)$/)
    if (heading) {
      flushAll()
      const level = heading[1].length + 1 // # in a post becomes h2; the page title is h1
      out.push(`<h${level}>${inline(heading[2].trim())}</h${level}>`)
      continue
    }

    if (/^(-{3,}|\*{3,})\s*$/.test(line)) {
      flushAll()
      out.push('<hr />')
      continue
    }

    const ul = line.match(/^\s*[-*]\s+(.*)$/)
    const ol = line.match(/^\s*\d+[.)]\s+(.*)$/)
    if (ul || ol) {
      flushPara()
      flushQuote()
      const tag = ul ? 'ul' : 'ol'
      if (!list || list.tag !== tag) {
        flushList()
        list = { tag, items: [] }
      }
      list.items.push((ul || ol)![1])
      continue
    }

    const bq = line.match(/^>\s?(.*)$/)
    if (bq) {
      flushPara()
      flushList()
      quote.push(bq[1])
      continue
    }

    flushList()
    flushQuote()
    para.push(line.trim())
  }
  flushAll()
  return out.join('\n')
}
