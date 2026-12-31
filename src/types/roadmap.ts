// Shape of src/data/roadmap.json, written by scripts/fetch-roadmap.mjs.
// Only fields that are safe to show publicly are kept: no descriptions,
// assignees, comments or anything else from OpenProject.
export interface RoadmapItem {
  id: number
  subject: string
  type: string | null
  status: string | null
  closed: boolean
  start: string | null
  due: string | null
  done: number | null
}

export interface RoadmapProject {
  name: string
  items: RoadmapItem[]
}

export interface Roadmap {
  generatedAt: string | null
  source: 'openproject' | 'manual'
  projects: RoadmapProject[]
}
