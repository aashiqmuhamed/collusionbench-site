# CollusionBench website

Public website for CollusionBench, by Aashiq Muhamed, Ada Chen, and
Virginia Smith, Carnegie Mellon University.

This repository contains the landing page, research blog, methods, and their assets.
Sponsor information was supplied by the project authors. Logo provenance is
recorded in [assets/sponsors/SOURCES.md](assets/sponsors/SOURCES.md).

## Hosting

GitHub Pages publishes the `main` branch from the repository root. This is a
static HTML/CSS website with no installation or build step. Open `index.html`
in a browser for a local preview.

The primary domain is [collusionbench.ai](https://collusionbench.ai/).

## Pages

- `/`: project introduction, dataset link, code-release status, and blog link.
- `/blog/`: the full article, with interactive figures and sortable results.
- `/methods/`: methods and detailed results.

The homepage includes an illustrative animation of the four observation views.
Its controls select which records reach the monitor; it does not simulate monitor
scores. Motion can be paused, starts paused for reduced-motion preferences, and
stops when the diagram is offscreen or the tab is hidden. Without JavaScript, the
public-trace diagram remains visible. Edit `index.html`, `site.css`, and
`homepage.js` for the homepage design.

The diagram uses the article's visual vocabulary: robots are agents, pale rounded
boxes are records, and the magnifier is the monitor. Records that do not reach
the monitor are drawn with a dashed outline and no connector. Its icons are
inlined at the top of `index.html`; their sources and hashes are listed in
[assets/icons/SOURCES.md](assets/icons/SOURCES.md). The connector drawing is
stretched to the diagram's width, so its x coordinates are the column
percentages in `site.css` times five. Change both together.

The landing page moves from the introduction and observation-view diagram to
the four tasks and three findings, then blog and dataset links. The detailed benchmark overview belongs
in the article rather than a second introduction on the homepage.

All article assets are served from this domain. The site does not embed or
redirect through ChatGPT. Code is labeled **Coming soon** until its release.

The article and methods are exported from the authoring workspace using
`blogpost/export_project_site.py`. Update those source documents and run the
exporter to refresh the published pages without changing the landing page.
Run `python3 -m http.server 8000` from this directory to preview all routes.
