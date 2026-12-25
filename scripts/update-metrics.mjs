#!/usr/bin/env node

import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

const root = process.cwd();
const publicationDir = join(root, "content", "publication");
const profilePath = join(root, "content", "authors", "Wei Wu", "_index.md");
const dataPath = join(root, "data", "metrics.json");
const userAgent = "weiwu.org-metrics/1.0 (mailto:wei.wu@physik.uni-freiburg.de)";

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

function frontMatter(text) {
  const match = text.match(/^---\s*\n([\s\S]*?)\n---\s*\n/);
  return match ? match[1] : "";
}

function field(text, name) {
  const match = text.match(new RegExp(`^${name}:\\s*["']?(.+?)["']?\\s*$`, "m"));
  return match ? match[1].trim() : "";
}

function hIndex(citations) {
  const sorted = [...citations].sort((a, b) => b - a);
  let h = 0;
  for (let index = 0; index < sorted.length; index += 1) {
    if (sorted[index] >= index + 1) {
      h = index + 1;
    } else {
      break;
    }
  }
  return h;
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

async function main() {
  const profile = frontMatter(readFileSync(profilePath, "utf8"));
  const orcid = field(profile, "orcid");
  if (!orcid) {
    throw new Error("No ORCID found in the English author profile");
  }

  const previous = readJson(dataPath);
  const previousByDoi = new Map(
    (previous.works ?? []).filter((work) => work.doi).map((work) => [work.doi, work]),
  );

  const publications = readdirSync(publicationDir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => {
      const indexPath = join(publicationDir, entry.name, "index.md");
      if (!existsSync(indexPath)) {
        return null;
      }
      const meta = frontMatter(readFileSync(indexPath, "utf8"));
      const doi = field(meta, "doi");
      if (!doi) {
        return null;
      }
      return {
        slug: entry.name,
        doi,
        title: field(meta, "title") || entry.name,
      };
    })
    .filter(Boolean)
    .sort((a, b) => a.slug.localeCompare(b.slug));

  let fetched = 0;
  const works = [];

  for (const publication of publications) {
    const fallback = previousByDoi.get(publication.doi);
    let work = fallback;
    try {
      const remote = await fetchJson(
        `https://api.openalex.org/works/https://doi.org/${publication.doi}`,
      );
      work = {
        doi: publication.doi,
        title: publication.title,
        cited_by_count: Number(remote.cited_by_count) || 0,
        openalex_id: remote.id || null,
      };
      fetched += 1;
    } catch (error) {
      console.warn(`OpenAlex lookup failed for ${publication.doi}: ${error.message}`);
    }

    works.push({
      doi: publication.doi,
      title: publication.title,
      cited_by_count: work?.cited_by_count ?? 0,
      openalex_id: work?.openalex_id ?? work?.id ?? null,
    });
  }

  if (fetched === 0 && Array.isArray(previous.works) && previous.works.length > 0) {
    console.warn("OpenAlex was unavailable; keeping the previous metrics snapshot.");
    return;
  }

  let authorUrl = previous.openalex_author || null;
  try {
    const author = await fetchJson(
      `https://api.openalex.org/authors/https://orcid.org/${orcid}`,
    );
    authorUrl = author.id || authorUrl;
  } catch (error) {
    console.warn(`OpenAlex author lookup failed: ${error.message}`);
  }

  const citations = works.map((work) => work.cited_by_count);
  const metrics = {
    source: "OpenAlex",
    source_url: "https://openalex.org",
    orcid,
    openalex_author: authorUrl,
    works_count: works.length,
    cited_by_count: citations.reduce((sum, count) => sum + count, 0),
    h_index: hIndex(citations),
    i10_index: citations.filter((count) => count >= 10).length,
    updated: new Date().toISOString().slice(0, 10),
    works,
  };

  mkdirSync(dirname(dataPath), { recursive: true });
  writeFileSync(dataPath, `${JSON.stringify(metrics, null, 2)}\n`);
  console.log(
    `OpenAlex metrics: ${metrics.works_count} works, ${metrics.cited_by_count} citations, ` +
      `h-index ${metrics.h_index}, i10-index ${metrics.i10_index}.`,
  );
}

main().catch((error) => {
  console.error(`OpenAlex metrics update failed: ${error.message}`);
  if (existsSync(dataPath)) {
    console.warn("Using the existing metrics snapshot.");
    process.exit(0);
  }
  process.exit(1);
});
