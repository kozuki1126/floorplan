import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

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

for (const index of indexes) {
  const source = readFileSync(index, 'utf8');
  const targets = [...source.matchAll(/\[[^\]]+\]\(([^)]+)\)/g)]
    .map((match) => match[1].trim().replace(/^<|>$/g, ''))
    .filter((target) => !target.startsWith('#') && !/^[a-z]+:/i.test(target))
    .map((target) => decodeURIComponent(target.split('#')[0]));
  for (const target of targets) {
    const absolute = resolve(dirname(index), target);
    if (!existsSync(absolute)) broken.push(`${index} -> ${target}`);
  }
}

if (broken.length > 0) {
  console.error(`Broken documentation links:\n${broken.join('\n')}`);
  process.exitCode = 1;
} else {
  console.log(`Documentation links: ${indexes.length} indexes checked, 0 broken.`);
}
