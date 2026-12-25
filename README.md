# Academic Site Framework

[![Website](https://img.shields.io/badge/Website-weiwu.org-1F425F)](https://weiwu.org/)
[![ORCID](https://img.shields.io/badge/ORCID-0000--0002--7762--8221-A6CE39?logo=orcid&logoColor=white)](https://orcid.org/0000-0002-7762-8221)
[![Code: MITNC-1.0](https://img.shields.io/badge/Code-MITNC--1.0-red.svg)](LICENSE.md)
[![Content: CC BY 4.0](https://img.shields.io/badge/Content-CC%20BY%204.0-4C51BF.svg)](LICENSE-WRITINGS.md)
[![Built with Hugo](https://img.shields.io/badge/Built%20with-Hugo-FF4088?logo=hugo&logoColor=white)](https://gohugo.io/)
[![Cloudflare Workers](https://img.shields.io/badge/Cloudflare-Workers-F38020?logo=cloudflare&logoColor=white)](https://workers.cloudflare.com/)
[![Language: English | 中文](https://img.shields.io/badge/Language-English%20%7C%20%E4%B8%AD%E6%96%87-4C51BF)](https://weiwu.org/)
[![declauded](https://raw.githubusercontent.com/delip/declauded/main/svg/declauded-light.svg)](https://github.com/delip/declauded)

**English** | [简体中文](README.zh-CN.md)

A lightweight bilingual personal academic site framework built with Hugo. The local theme lives in `themes/weiwu` and provides a profile homepage, publication archive, posts, author and tag pages, site search, light and dark themes, and build-time math typesetting.

## Requirements

- Hugo 0.132 or newer (verified with 0.164.0)
- Node.js 22 or newer (only needed for data maintenance scripts)

## Local preview

```bash
node scripts/sync-publications.mjs
node scripts/update-metrics.mjs
hugo server -D
```

## Layout

- `themes/weiwu/layouts/`: page templates, partials, and Markdown render hooks
- `themes/weiwu/assets/`: site CSS, interaction scripts, and icons
- `themes/weiwu/i18n/`: interface strings
- `themes/weiwu/static/fonts/`: local font assets
- `content/`: default-language content
- `content/zh/`: Chinese overrides; uncovered pages fall back to default-language content
- `data/`: manual publication corrections and academic metric snapshots
- `scripts/`: publication and metric synchronization scripts
- `layouts/robots.txt`: robots.txt template

## Content conventions

- The `sections` list in `content/_index.md` controls the homepage blocks. The theme supports `about.biography` and `collection`; `collection` reads `filters.folders` and `count`.
- Publication records keep their original language and declare it with `publication_language`; do not add translations. Titles, abstracts, authors, venues, and citation data are shared by the English and Chinese pages. The page language only affects navigation and interface text.
- Math uses Hugo's built-in `transform.ToMath` and renders as native MathML at build time. Supported delimiters are `$...$`, `$$...$$`, `\(...\)`, and `\[...\]`.
- Academic pages output Highwire Press `citation_*` and JSON-LD structured data; the robots.txt template also outputs the sitemap URL.

## Data synchronization

- `scripts/sync-publications.mjs` fetches works from ORCID/OpenAlex, adds missing entries by DOI, and applies manual corrections from `data/publication-overrides.json`. Entries with overrides are regenerated, so manual edits should be made in the override file.
- `scripts/update-metrics.mjs` queries OpenAlex by author ORCID and the DOIs of site publications, then updates `data/metrics.json`.

## Build check

```bash
hugo --gc --minify --printUnusedTemplates --panicOnWarning
```

## License

See `LICENSE.md`, `LICENSE-WRITINGS.md`, and `NOTICE.md` for the source code, original content, and third-party component licenses respectively.
