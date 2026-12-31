import type { Metadata } from 'next'
import Header from '@/components/Header'
import Footer from '@/components/Footer'
import { Badge } from '@/components/ui/badge'
import roadmapData from '@/data/roadmap.json'
import type { Roadmap, RoadmapItem } from '@/types/roadmap'

export const metadata: Metadata = {
  title: 'Roadmap | Bryan Wills',
  description: 'What Bryan Wills is building now and what comes next, pulled from his project tracker.',
}

const roadmap = roadmapData as Roadmap
const DAY = 86400000
const toTime = (d: string | null) => (d ? Date.parse(`${d}T00:00:00Z`) : NaN)

function fmt(d: string | null) {
  if (!d) return ''
  const t = new Date(`${d}T12:00:00Z`)
  return t.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' })
}

function range() {
  const times: number[] = []
  roadmap.projects.forEach((p) =>
    p.items.forEach((i) => {
      ;[toTime(i.start), toTime(i.due)].forEach((t) => {
        if (!isNaN(t)) times.push(t)
      })
    })
  )
  if (times.length === 0) return null
  const min = Math.min.apply(null, times)
  const max = Math.max.apply(null, times)
  return { min, max: Math.max(max, min + 14 * DAY) }
}

function Bar({ item, span }: { item: RoadmapItem; span: { min: number; max: number } }) {
  const s = toTime(item.start ?? item.due)
  const e = toTime(item.due ?? item.start)
  if (isNaN(s) || isNaN(e)) return <div className="h-2" />
  const total = span.max - span.min
  const left = ((s - span.min) / total) * 100
  const width = Math.max(((e - s + DAY) / total) * 100, 1.5)
  const milestone = item.type === 'Milestone'
  return (
    <div className="relative h-2 rounded-full bg-muted" aria-hidden="true">
      {milestone ? (
        <div className="absolute -top-1 h-4 w-4 rotate-45 bg-primary" style={{ left: `calc(${left}% - 0.5rem)` }} />
      ) : (
        <div className="absolute h-2 rounded-full bg-primary/30" style={{ left: `${left}%`, width: `${width}%` }}>
          <div className="h-2 rounded-full bg-primary" style={{ width: `${item.done ?? 0}%` }} />
        </div>
      )}
    </div>
  )
}

export default function RoadmapPage() {
  const span = range()

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="pt-20">
        <section className="py-16">
          <div className="container max-w-4xl">
            <h1 className="text-3xl lg:text-4xl font-bold tracking-tight mb-4">Roadmap</h1>
            <p className="text-lg text-muted-foreground mb-2">
              What I&apos;m building now and what comes next. This page updates itself from my project tracker.
            </p>
            {roadmap.generatedAt && (
              <p className="text-sm text-muted-foreground mb-12">
                Last synced {new Date(roadmap.generatedAt).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}
              </p>
            )}
            {!roadmap.generatedAt && <div className="mb-12" />}

            <div className="space-y-12">
              {roadmap.projects.map((project) => (
                <div key={project.name} className="rounded-2xl border bg-card p-6 lg:p-8">
                  <h2 className="text-2xl font-bold mb-6">{project.name}</h2>
                  <ul className="space-y-5">
                    {project.items.map((item, idx) => (
                      <li key={`${item.id}-${idx}`} className="space-y-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-medium">{item.subject}</span>
                          {item.type && item.type !== 'Project' && (
                            <Badge variant="outline" className="text-xs">{item.type}</Badge>
                          )}
                          {item.status && (
                            <Badge variant={item.closed ? 'secondary' : 'default'} className="text-xs">{item.status}</Badge>
                          )}
                          {(item.start || item.due) && (
                            <span className="text-sm text-muted-foreground">
                              {item.start && item.due && item.start !== item.due
                                ? `${fmt(item.start)} to ${fmt(item.due)}`
                                : fmt(item.due || item.start)}
                            </span>
                          )}
                        </div>
                        {span && <Bar item={item} span={span} />}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  )
}
