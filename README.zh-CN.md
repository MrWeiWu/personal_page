# 学术站点框架

[![Website](https://img.shields.io/badge/Website-weiwu.org-1F425F)](https://weiwu.org/)
[![ORCID](https://img.shields.io/badge/ORCID-0000--0002--7762--8221-A6CE39?logo=orcid&logoColor=white)](https://orcid.org/0000-0002-7762-8221)
[![Code: MITNC-1.0](https://img.shields.io/badge/Code-MITNC--1.0-red.svg)](LICENSE.md)
[![Content: CC BY 4.0](https://img.shields.io/badge/Content-CC%20BY%204.0-4C51BF.svg)](LICENSE-WRITINGS.md)
[![Built with Hugo](https://img.shields.io/badge/Built%20with-Hugo-FF4088?logo=hugo&logoColor=white)](https://gohugo.io/)
[![Cloudflare Workers](https://img.shields.io/badge/Cloudflare-Workers-F38020?logo=cloudflare&logoColor=white)](https://workers.cloudflare.com/)
[![Language: English | 中文](https://img.shields.io/badge/Language-English%20%7C%20%E4%B8%AD%E6%96%87-4C51BF)](https://weiwu.org/)
[![declauded](https://raw.githubusercontent.com/delip/declauded/main/svg/declauded-light.svg)](https://github.com/delip/declauded)

[English](README.md) | **简体中文**

基于 Hugo 的轻量双语个人学术站点框架。本地主题位于 `themes/weiwu`，支持首页资料卡、论文归档、文章、作者与标签页、站内搜索、深浅色模式和构建时数学排版。

## 环境

- Hugo 0.132 或更新版本（当前验证 0.164.0）
- Node.js 22 或更新版本（仅数据维护脚本需要）

## 本地预览

```bash
node scripts/sync-publications.mjs
node scripts/update-metrics.mjs
hugo server -D
```

## 目录

- `themes/weiwu/layouts/`：页面模板、局部模板与 Markdown 渲染钩子
- `themes/weiwu/assets/`：站点 CSS、交互脚本与图标
- `themes/weiwu/i18n/`：界面文案
- `themes/weiwu/static/fonts/`：本地字体资源
- `content/`：默认语言内容
- `content/zh/`：中文覆盖内容；未覆盖的页面回退到默认语言内容
- `data/`：论文人工修正与学术指标快照
- `scripts/`：文献与指标同步脚本
- `layouts/robots.txt`：robots.txt 模板

## 内容约定

- `content/_index.md` 的 `sections` 控制首页区块。主题支持 `about.biography` 和 `collection`；`collection` 读取 `filters.folders` 和 `count`。
- 论文记录只保留原始语言，并用 `publication_language` 标记原文语言；不要添加译文。标题、摘要、作者、期刊和引用信息由中英文页面共享，页面语言只影响导航和界面文案。
- 数学公式使用 Hugo 内置的 `transform.ToMath`，在构建时渲染为原生 MathML。支持的定界符为 `$...$`、`$$...$$`、`\(...\)` 和 `\[...\]`。
- 学术页面输出 Highwire Press `citation_*` 和 JSON-LD 结构化数据；robots.txt 模板同时输出 sitemap 地址。

## 数据同步

- `scripts/sync-publications.mjs` 从 ORCID/OpenAlex 获取文献，按 DOI 添加缺失条目，并应用 `data/publication-overrides.json` 中的人工修正。带 override 的条目会被重新生成，手改内容应先写入 override。
- `scripts/update-metrics.mjs` 按作者 ORCID 和站内论文 DOI 查询 OpenAlex，更新 `data/metrics.json`。

## 构建检查

```bash
hugo --gc --minify --printUnusedTemplates --panicOnWarning
```

## 许可

源码、原创内容及第三方组件的许可分别见 `LICENSE.md`、`LICENSE-WRITINGS.md` 和 `NOTICE.md`。
