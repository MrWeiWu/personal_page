#!/usr/bin/env node

import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

const root = process.cwd();
const publicationDir = join(root, "content", "publication");
const zhPublicationDir = join(root, "content", "zh", "publication");
const profilePath = join(root, "content", "authors", "Wei Wu", "_index.md");
const overridesPath = join(root, "data", "publication-overrides.json");
const userAgent = "weiwu.org-publications/1.0 (mailto:wei.wu@physik.uni-freiburg.de)";

const publicationTypes = new Map([
  ["article", "article-journal"],
  ["preprint", "preprint"],
  ["review", "review"],
  ["book", "book"],
  ["book-chapter", "book"],
  ["report", "report"],
  ["dissertation", "thesis"],
  ["proceedings-article", "conference-paper"],
  ["conference-paper", "conference-paper"],
]);

function frontMatter(text) {
  const match = text.match(/^---\s*\n([\s\S]*?)\n---\s*\n/);
  return match ? match[1] : "";
}

function field(text, name) {
  const match = text.match(new RegExp(`^${name}:\\s*["']?(.+?)["']?\\s*$`, "m"));
  return match ? match[1].trim() : "";
}

function normalizeDoi(value) {
  return (value || "")
    .replace(/^https?:\/\/(dx\.)?doi\.org\//i, "")
    .trim()
    .toLowerCase();
}

function readJson(path) {
  if (!existsSync(path)) {
    return {};
  }
  try {
    return JSON.parse(readFileSync(path, "utf8"));
  } catch (error) {
    console.warn(`Could not parse ${path}: ${error.message}`);
    return {};
  }
}

function cleanTitle(value) {
  return (value || "").replace(/\s+-/g, "-").replace(/\s+/g, " ").trim();
}

function abstractFromInvertedIndex(index) {
  if (!index) {
    return "";
  }
  const words = [];
  for (const [word, positions] of Object.entries(index)) {
    for (const position of positions) {
      words[position] = word;
    }
  }
  return words.filter(Boolean).join(" ").trim();
}

function formatPublication(work) {
  const source = work.primary_location?.source?.display_name || "";
  const biblio = work.biblio || {};
  if (work.type === "preprint" && /^arxiv$/i.test(source)) {
    const arxivId = normalizeDoi(work.doi).split("/").pop();
    return arxivId ? `*arXiv:${arxivId}*` : source;
  }
  let text = source ? `*${source}*` : "";
  if (biblio.volume) {
    text += ` ${biblio.volume}`;
  }
  if (biblio.issue) {
    text += `(${biblio.issue})`;
  }
  if (biblio.first_page) {
    text += `, ${biblio.first_page}`;
  }
  return text.trim();
}

function bibtexAuthor(name) {
  const parts = (name || "").trim().split(/\s+/);
  if (parts.length < 2) {
    return name;
  }
  const family = parts.pop();
  return `${family}, ${parts.join(" ")}`;
}

function bibtexKey(authors, year, title) {
  const first = (authors[0] || "anon").trim().split(/\s+/).pop() || "anon";
  const family = first.toLowerCase().replace(/[^a-z0-9]/g, "") || "anon";
  const firstWord = (title || "work").split(/\s+/)[0].toLowerCase().replace(/[^a-z0-9]/g, "") || "work";
  return `${family}${year}${firstWord}`;
}

function wrapText(text, width = 88) {
  const words = text.split(/\s+/);
  const lines = [];
  let line = "";
  for (const word of words) {
    if (line && `${line} ${word}`.length > width) {
      lines.push(line);
      line = word;
    } else {
      line = line ? `${line} ${word}` : word;
    }
  }
  if (line) {
    lines.push(line);
  }
  return lines;
}

function buildFrontMatter({
  title,
  authors,
  date,
  doi,
  types,
  publication,
  abstract,
  urlPdf,
  tags,
  featured,
  image,
}) {
  const lines = [
    "---",
    `title: ${JSON.stringify(title)}`,
    "authors:",
    ...authors.map((author) => `- ${JSON.stringify(author)}`),
    `date: ${JSON.stringify(date)}`,
    `doi: ${JSON.stringify(doi)}`,
    `publication_types: ${JSON.stringify(types)}`,
    `publication: ${JSON.stringify(publication)}`,
  ];
  if (abstract) {
    lines.push("abstract: >-");
    for (const line of wrapText(abstract)) {
      lines.push(`  ${line}`);
    }
  }
  lines.push(`tags: ${JSON.stringify(tags)}`);
  lines.push(`featured: ${featured ? "true" : "false"}`);
  if (image && Object.keys(image).length) {
    lines.push("image:");
    if (image.alt_text) {
      lines.push(`  alt_text: ${JSON.stringify(image.alt_text)}`);
    }
    if (image.caption) {
      lines.push(`  caption: ${JSON.stringify(image.caption)}`);
    }
  }
  lines.push(`url_pdf: ${JSON.stringify(urlPdf)}`);
  lines.push("---");
  lines.push("");
  return lines.join("\n");
}

function buildCite({ title, authors, work, year, doi, publication }) {
  const biblio = work.biblio || {};
  const source = work.primary_location?.source?.display_name || "";
  const key = bibtexKey(authors, year, title);
  const lines = [
    `@article{${key},`,
    `  title={${title}},`,
    `  author={${authors.map(bibtexAuthor).join(" and ")}},`,
    `  journal={${source}},`,
  ];
  if (biblio.volume) {
    lines.push(`  volume={${biblio.volume}},`);
  }
  if (biblio.issue) {
    lines.push(`  number={${biblio.issue}},`);
  }
  if (biblio.first_page) {
    lines.push(`  pages={${biblio.first_page}},`);
  }
  lines.push(`  year={${year}},`);
  const publisher = work.primary_location?.source?.host_organization_name;
  if (publisher) {
    lines.push(`  publisher={${publisher}},`);
  }
  lines.push(`  doi={${doi}}`);
  lines.push("}");
  return `${lines.join("\n")}\n`;
}

async function fetchJson(url) {
  const response = await fetch(url, {
    headers: { "User-Agent": userAgent },
    signal: AbortSignal.timeout(20000),
  });
  if (!response.ok) {
    throw new Error(`${response.status} ${response.statusText}`);
  }
  return response.json();
}

async function fetchWorks(orcid) {
  const works = [];
  let page = 1;
  let total = 1;
  while (works.length < total) {
    const url = `https://api.openalex.org/works?filter=authorships.author.orcid:${encodeURIComponent(orcid)}&per-page=200&page=${page}`;
    const data = await fetchJson(url);
    total = data.meta?.count || 0;
    works.push(...(data.results || []));
    if (!data.results || data.results.length === 0) {
      break;
    }
    page += 1;
  }
  return works;
}

async function main() {
  const profile = frontMatter(readFileSync(profilePath, "utf8"));
  const orcid = field(profile, "orcid");
  if (!orcid) {
    console.warn("No ORCID found in the English author profile; skipping publication sync.");
    return;
  }

  const overrides = readJson(overridesPath);
  const existingByDoi = new Map();
  for (const entry of readdirSync(publicationDir, { withFileTypes: true })) {
    if (!entry.isDirectory()) {
      continue;
    }
    const indexPath = join(publicationDir, entry.name, "index.md");
    if (!existsSync(indexPath)) {
      continue;
    }
    const doi = normalizeDoi(field(frontMatter(readFileSync(indexPath, "utf8")), "doi"));
    if (doi) {
      existingByDoi.set(doi, entry.name);
    }
  }

  const works = await fetchWorks(orcid);
  let added = 0;
  let updated = 0;
  for (const work of works) {
    if (!work.doi || !work.title) {
      continue;
    }
    const doi = normalizeDoi(work.doi);
    const override = overrides[doi] || {};
    const existingSlug = existingByDoi.get(doi);
    const hasOverride = Object.keys(override).length > 0;

    if (existingSlug && !hasOverride) {
      continue;
    }
    if (!existingSlug && !publicationTypes.has(work.type) && !override.publication_types) {
      continue;
    }

    const id = (work.id || "").split("/").pop();
    if (!id) {
      continue;
    }
    const title = override.title || cleanTitle(work.title);
    const authors = override.authors || (work.authorships || [])
      .map((authorship) => authorship.author?.display_name)
      .filter(Boolean);
    const date = override.date || work.publication_date || `${work.publication_year || new Date().getFullYear()}-01-01`;
    const types = override.publication_types || [publicationTypes.get(work.type) || "article-journal"];
    const publication = override.publication || formatPublication(work);
    const abstract = override.abstract !== undefined
      ? override.abstract
      : abstractFromInvertedIndex(work.abstract_inverted_index);
    const urlPdf = override.url_pdf || work.best_oa_location?.pdf_url ||
      work.primary_location?.pdf_url || `https://doi.org/${doi}`;
    const tags = override.tags || [];
    const featured = override.featured === true;
    const image = override.image || {};
    const titleZh = override.title_zh || title;
    const abstractZh = override.abstract_zh !== undefined ? override.abstract_zh : abstract;
    const year = override.year || date.slice(0, 4);
    const generatedSlug = (() => {
      const first = (authors[0] || "anon").trim().split(/\s+/).pop().toLowerCase().replace(/[^a-z0-9]/g, "") || "anon";
      const firstWord = (title || "work").replace(/\$[^$]*\$/g, "").split(/\s+/).find((word) => /^[A-Za-z0-9]/.test(word)) || "work";
      return `${first}${year}${firstWord.toLowerCase().replace(/[^a-z0-9]/g, "")}`;
    })();
    const slug = existingSlug || override.slug || generatedSlug || `openalex-${id.toLowerCase()}`;
    const targetDir = join(publicationDir, slug);
    const zhTargetDir = join(zhPublicationDir, slug);
    if (!existingSlug && existsSync(join(targetDir, "index.md"))) {
      continue;
    }

    const frontMatterText = buildFrontMatter({
      title,
      authors,
      date: `${date}T00:00:00Z`,
      doi,
      types,
      publication,
      abstract,
      urlPdf,
      tags,
      featured,
      image,
    });
    const zhFrontMatterText = buildFrontMatter({
      title: titleZh,
      authors,
      date: `${date}T00:00:00Z`,
      doi,
      types,
      publication,
      abstract: abstractZh,
      urlPdf,
      tags,
      featured,
      image,
    });
    const cite = buildCite({ title, authors, work, year, doi, publication });

    mkdirSync(targetDir, { recursive: true });
    writeFileSync(join(targetDir, "index.md"), frontMatterText);
    writeFileSync(join(targetDir, "cite.bib"), cite);

    mkdirSync(zhTargetDir, { recursive: true });
    writeFileSync(join(zhTargetDir, "index.md"), zhFrontMatterText);
    writeFileSync(join(zhTargetDir, "cite.bib"), cite);

    if (existingSlug) {
      updated += 1;
      console.log(`Updated ${doi} -> ${slug}`);
    } else {
      existingByDoi.set(doi, slug);
      added += 1;
      console.log(`Added ${doi} -> ${slug}`);
    }
  }

  console.log(
    `Publication sync: ${works.length} OpenAlex works, ${added} added, ${updated} updated.`,
  );
}

main().catch((error) => {
  console.warn(`Publication sync skipped: ${error.message}`);
  process.exit(0);
});
