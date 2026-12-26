import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { decodeDocumentationMarkdown } from './decode-documentation-markdown.mjs';

const workspaceRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
function markdownFiles(directory) {
  if (!existsSync(directory)) return [];
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = resolve(directory, entry.name);
    if (entry.isDirectory()) return markdownFiles(path);
    return entry.isFile() && entry.name.endsWith('.md') ? [path] : [];
  });
}

const indexes = [
  resolve(workspaceRoot, 'README.md'),
  ...markdownFiles(resolve(workspaceRoot, 'docs')),
  ...markdownFiles(resolve(workspaceRoot, 'evidence')),
];
const broken = [];
const invalidMarkdown = [];

for (const index of indexes) {
  let source;
  try {
    source = decodeDocumentationMarkdown(readFileSync(index));
  } catch (error) {
    invalidMarkdown.push(`${index}: ${error instanceof Error ? error.message : String(error)}`);
    continue;
  }
  const targets = [...source.matchAll(/\[[^\]]+\]\(([^)]+)\)/g)]
    .map((match) => match[1].trim().replace(/^<|>$/g, ''))
    .filter((target) => !target.startsWith('#') && !/^[a-z]+:/i.test(target))
    .map((target) => decodeURIComponent(target.split('#')[0]));
  for (const target of targets) {
    const absolute = resolve(dirname(index), target);
    if (!existsSync(absolute)) broken.push(`${index} -> ${target}`);
  }
}

if (invalidMarkdown.length > 0 || broken.length > 0) {
  if (invalidMarkdown.length > 0) console.error(`Invalid Markdown sources:\n${invalidMarkdown.join('\n')}`);
  if (broken.length > 0) console.error(`Broken documentation links:\n${broken.join('\n')}`);
  process.exitCode = 1;
} else {
  console.log(`Documentation links: ${indexes.length} indexes checked, 0 broken.`);
}
