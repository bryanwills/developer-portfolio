#!/usr/bin/env node
// scripts/fetch-roadmap.mjs
//
// Pulls the public roadmap from OpenProject into src/data/roadmap.json before
// `next build`. Only work packages with the "Public roadmap" checkbox ticked
// are included, and only safe fields (subject, type, status, dates, % done).
//
// Env (GitHub Actions secrets):
//   OPENPROJECT_URL            https://projects.bryanwills.dev
//   OPENPROJECT_ROADMAP_TOKEN  API token of the read-only roadmap-bot account
//   ROADMAP_FIELD_NAME         custom field name, default "Public roadmap"
//
// If the env is missing or OpenProject can't be reached, the existing
// roadmap.json is kept and the build carries on (a warning is printed).

import fs from 'node:fs'
import path from 'node:path'

const OUT = path.join(process.cwd(), 'src', 'data', 'roadmap.json')
const base = (process.env.OPENPROJECT_URL || '').replace(/\/+$/, '')
const token = process.env.OPENPROJECT_ROADMAP_TOKEN || ''
const fieldName = process.env.ROADMAP_FIELD_NAME || 'Public roadmap'

const warn = (msg) => console.log(`::warning::roadmap: ${msg} (keeping existing roadmap.json)`)

if (!base || !token) {
  warn('OPENPROJECT_URL or OPENPROJECT_ROADMAP_TOKEN not set')
  process.exit(0)
}

const auth = 'Basic ' + Buffer.from(`apikey:${token}`).toString('base64')

async function api(p, query) {
  const url = new URL(p.startsWith('http') ? p : base + p)
  if (query) for (const [k, v] of Object.entries(query)) url.searchParams.set(k, v)
  const res = await fetch(url, { headers: { Authorization: auth, Accept: 'application/hal+json' }, signal: AbortSignal.timeout(20000) })
  if (!res.ok) throw new Error(`${res.status} ${res.statusText} for ${url.pathname}`)
  return res.json()
}

async function all(p, query = {}) {
  const items = []
  for (let offset = 1; ; offset++) {
    const page = await api(p, { ...query, pageSize: '200', offset: String(offset) })
    const els = page._embedded?.elements ?? []
    items.push(...els)
    if (els.length === 0 || offset * 200 >= (page.total ?? 0)) return items
  }
}

// Find which customFieldN is called "Public roadmap" by reading work package schemas.
async function findFieldKey() {
  const page = await api('/api/v3/work_packages', { filters: '[]', pageSize: '200' })
  const sample = page._embedded?.elements ?? []
  const seen = new Set()
  for (const wp of sample) {
    const href = wp._links?.schema?.href
    if (!href || seen.has(href)) continue
    seen.add(href)
    const schema = await api(href.startsWith('http') ? href : base + href)
    for (const [key, def] of Object.entries(schema)) {
      if (/^customField\d+$/.test(key) && def?.name?.trim().toLowerCase() === fieldName.toLowerCase()) return key
    }
  }
  return null
}

const day = (v) => (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : null)

try {
  const key = await findFieldKey()
  if (!key) {
    warn(`no custom field named "${fieldName}" is visible to the roadmap token`)
    process.exit(0)
  }

  const filters = JSON.stringify([{ [key]: { operator: '=', values: ['t'] } }])
  const wps = (await all('/api/v3/work_packages', { filters, sortBy: JSON.stringify([['startDate', 'asc']]) }))
    .filter((wp) => wp[key] === true) // double check, never trust the filter alone

  const byProject = new Map()
  for (const wp of wps) {
    const project = wp._links?.project?.title || 'Other'
    if (!byProject.has(project)) byProject.set(project, [])
    byProject.get(project).push({
      id: Number(wp.id),
      subject: String(wp.subject || '').slice(0, 140),
      type: wp._links?.type?.title ?? null,
      status: wp._links?.status?.title ?? null,
      closed: Boolean(wp._embedded?.status?.isClosed ?? false),
      start: day(wp.startDate ?? wp.date),
      due: day(wp.dueDate ?? wp.date),
      done: typeof wp.percentageDone === 'number' ? wp.percentageDone : null,
    })
  }

  const roadmap = {
    generatedAt: new Date().toISOString(),
    source: 'openproject',
    projects: [...byProject.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([name, items]) => ({ name, items })),
  }

  if (roadmap.projects.length === 0) {
    warn(`no work packages have "${fieldName}" ticked yet`)
    process.exit(0)
  }

  fs.writeFileSync(OUT, JSON.stringify(roadmap, null, 2) + '\n')
  console.log(`roadmap: wrote ${wps.length} items in ${roadmap.projects.length} projects`)
} catch (err) {
  warn(err.message)
  process.exit(0)
}
