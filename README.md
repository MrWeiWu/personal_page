# 个人学术主页

[![Website](https://img.shields.io/badge/Website-weiwu.org-1F425F)](https://weiwu.org/)
[![ORCID](https://img.shields.io/badge/ORCID-0000--0002--7762--8221-A6CE39?logo=orcid&logoColor=white)](https://orcid.org/0000-0002-7762-8221)
[![Code: MITNC-1.0](https://img.shields.io/badge/Code-MITNC--1.0-red.svg)](LICENSE.md)
[![Content: CC BY 4.0](https://img.shields.io/badge/Content-CC%20BY%204.0-4C51BF.svg)](LICENSE-WRITINGS.md)
[![Built with Hugo](https://img.shields.io/badge/Built%20with-Hugo-FF4088?logo=hugo&logoColor=white)](https://gohugo.io/)
[![Cloudflare Workers](https://img.shields.io/badge/Cloudflare-Workers-F38020?logo=cloudflare&logoColor=white)](https://workers.cloudflare.com/)
[![Language: English | 中文](https://img.shields.io/badge/Language-English%20%7C%20%E4%B8%AD%E6%96%87-4C51BF)](https://weiwu.org/)
[![declauded](https://raw.githubusercontent.com/delip/declauded/main/declauded.svg)](https://github.com/delip/declauded)

本仓库是个人网站 [weiwu.org](https://weiwu.org/) 的源码。网站使用 Hugo 和本地自定义的轻量主题 `themes/weiwu` 构建，包含英中双语页面、个人简介、文章、论文列表与详情、作者页、标签页、站内搜索和深色模式。

当前网页在视觉风格与信息架构上借鉴了 Wowchemy / HugoBlox 的学术主页设计，并受其启发使用 Hugo 开发了本站。整体采用克制的学术编辑风格：深色首页封面、浅色内页页头、较轻的卡片阴影和常规大小写标签。

## 本地预览

```bash
node scripts/sync-publications.mjs
node scripts/update-metrics.mjs
hugo server -D
```

构建环境需要 Hugo 0.132 或更新版本。

## 主题结构

- `themes/weiwu/layouts/`：首页、文章、论文、作者、标签和搜索页面的模板
- `themes/weiwu/assets/css/main.css`：全站样式（TeX Gyre Pagella 字体、响应式布局、深浅色主题）
- `assets/media/logo-mark.svg`：header 与 favicon 使用的同款透明标记
- `assets/media/icon.png`：透明 PNG 版本，作为 favicon 回退与苹果图标来源
- `themes/weiwu/assets/js/main.js`：导航、自动深浅色、搜索和引用弹窗
- `themes/weiwu/assets/icons/`：内联 SVG 图标
- `themes/weiwu/i18n/`：界面文案
- `themes/weiwu/static/fonts/Pagella/`：本地 TeX Gyre Pagella 字体（GUST Font License）
- `scripts/sync-publications.mjs`：从 ORCID 和 OpenAlex 同步缺失的论文条目
- `scripts/update-metrics.mjs`：从 ORCID 和 OpenAlex 更新学术指标
- `data/metrics.json`：最近一次成功抓取的指标快照（也是失败时的回退）
- `data/publication-overrides.json`：对 OpenAlex 元数据缺口（如摘要、作者名）的人工修正

首页由 `content/_index.md` 中的 `sections` 控制。主题支持 `about.biography` 和 `collection` 两种区块；`collection` 目前读取 `filters.folders` 和 `count`。

## 页面能力

- **关于卡片**：个人简介、研究方向列表、带时间线的教育经历，以及 Scholar 指标（论文数、引用、h-index、i10-index，数据来自 OpenAlex）
- **论文**：首页显示全部论文，`/publication/` 为完整列表；卡片含标题、摘要、作者和缩略图，按类型和年份筛选；构建前自动同步缺失条目；详情页保留类型、引用数和 DOI，只有实际 PDF 时显示 Download PDF；3 篇论文带有中文标题和摘要
- **学术元数据**：论文页输出 Highwire Press `citation_*` 元数据，全站输出 Person JSON-LD，论文页输出 ScholarlyArticle JSON-LD，文章页输出 BlogPosting JSON-LD，便于 Google Scholar 和搜索引擎识别
- **数学排版**：Markdown 中的 `$...$`、`$$...$$`、`\(...\)` 和 `\[...\]` 由内置的 KaTeX 引擎渲染为原生 MathML
- **内容页面**：Research、News、CV、Contact 四个中英文页面，导航保留 Research 与完整文章/论文列表
- **文章**：页头、正文卡片、桌面端固定目录、移动端折叠目录、阅读进度条、上一篇/下一篇

Scholar 指标在构建前由 `scripts/update-metrics.mjs` 自动更新：脚本根据作者 ORCID 和每篇论文的 DOI 查询 OpenAlex，统计引用数并计算 h-index 和 i10-index，结果写入 `data/metrics.json`。Scholar 指标按站内论文 DOI 逐篇查询后汇总，不依赖可能滞后的作者级 works_count。

## 论文自动同步

`scripts/sync-publications.mjs` 在构建前通过 ORCID 查询 OpenAlex 的 works 列表，向站内添加缺失 DOI 的论文，并应用 `data/publication-overrides.json` 中列出的人工修正；其他已有条目不会被覆盖。脚本会跳过 dataset 等非论文类型，生成英文与中文的 `index.md`、`cite.bib`，并写入标题、作者、日期、DOI、期刊信息、摘要（OpenAlex 提供时）、PDF 链接和引用信息。标题和摘要直接来自 OpenAlex 或 override，可能仍需要人工润色。

## 内容结构

- `content/`：英文内容（默认语言）
- `content/zh/`：中文内容；中文站点会先加载英文基础内容，再用 `content/zh/` 覆盖
- `content/authors/Wei Wu/`：英文个人简介、头像与社交链接
- `content/zh/authors/毋伟/`：中文个人简介、头像与社交链接
- `content/post/`：文章
- `content/publication/`：论文条目（每个子目录包含 `index.md`、`cite.bib` 与可选配图；缺失条目可由同步脚本生成）
- `content/research.md`、`content/news.md`、`content/cv.md`、`content/contact.md`：独立页面（中文版本在 `content/zh/`）
- `static/uploads/resume.pdf`：简历 PDF

## 许可

本站按内容类型分别授权：

| 内容 | 许可 |
| --- | --- |
| 网站源码 | [MIT + NO CLAUDE License (MITNC-1.0)](LICENSE.md) |
| 原创署名内容 | [Creative Commons Attribution 4.0 International (CC BY 4.0)](LICENSE-WRITINGS.md) |
| 研究论文（`content/publication/`） | 受适用的投稿、期刊与出版条款约束，本站不另行授权 |
| 非原创文章 | 原作者及相应权利人保留所有权利 |
| 第三方组件与图片 | 各自的许可或权利人，见 [NOTICE.md](NOTICE.md) |
