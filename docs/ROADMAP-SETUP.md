# Roadmap and blog on bryanwills.dev

## What's new

| Path | What it is |
|---|---|
| `/roadmap/` (`src/app/roadmap/page.tsx`) | Public roadmap with a small timeline per project, built from `src/data/roadmap.json` |
| `scripts/fetch-roadmap.mjs` | Before each build, pulls work packages ticked **Public roadmap** from OpenProject into `roadmap.json`. Only subject, type, status, dates and % done leave OpenProject; descriptions, comments and assignees never do |
| `/blog/` (`src/app/blog/`) | Blog list and post pages, built from Markdown files in `content/blog/` |
| `src/lib/markdown.ts` | Small Markdown renderer, no new npm packages |
| `.github/workflows/build.yml` | Builds the site on every push to any branch |

Until OpenProject is up and the secrets are set, the roadmap shows the starter list in `src/data/roadmap.json` (MealForge, Nexus, open-synth).

## Write a blog post

```bash
cd ~/code/developer-portfolio
cp content/blog/_template.md.example content/blog/my-first-real-post.md
nano content/blog/my-first-real-post.md
npm run dev
```

Open http://localhost:3000/blog/ to preview. Set `draft: false` (or delete the line) to publish, then commit and push.

## Hook the roadmap to OpenProject (once OpenProject is running)

### 1. The checkbox

In OpenProject: **Administration > Custom fields > Work packages > + Custom field**

- Format: **Boolean**
- Name: `Public roadmap` (exact spelling; the script finds the field by name)
- Default value: unticked
- **For all projects**: ticked
- Types: tick every type you use (Task, Feature, Milestone, Epic)

Then on any work package, tick **Public roadmap** to show it on bryanwills.dev. Milestones show as diamonds, everything else as a bar with % done.

### 2. A read-only account for the site

1. **Administration > Users > + User**: login `roadmap-bot`, not an admin.
2. Add `roadmap-bot` to each project you want on the roadmap with the **Reader** role (Project settings > Members). Projects it isn't in can never appear, even if something is ticked.
3. Log in as `roadmap-bot`, **My account > Access tokens > API > + API token**, name it `github-roadmap`, copy it.

### 3. GitHub secrets

```bash
cd ~/code/developer-portfolio
gh secret set OPENPROJECT_URL --body "https://projects.bryanwills.dev"
gh secret set OPENPROJECT_ROADMAP_TOKEN
```

The second command asks you to paste the token, so it never lands in your shell history.

### 4. Test

```bash
gh workflow run build.yml --ref claude/roadmap-blog-cicd
gh run watch
```

The "Pull public roadmap" step should print `roadmap: wrote N items in M projects`.

## Deploying (pending)

`build.yml` builds and checks the site but does not deploy it. Automatic deploy to the server on each push to main is not set up yet.

Two things to know about the current manual `deploy.sh`:

- It uploads to `bryanwi09@bryanwills.dev:/var/www/bryanwills.dev/html/`, which is the old Little Creek user and host.
- The nginx config in the docker repo (`nginx/sites/bryanwills.dev.conf`) serves `/var/www/bryanwills.dev/html/out`, one folder deeper than where `deploy.sh` puts the files.
