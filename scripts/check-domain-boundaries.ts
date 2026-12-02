import { readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const sourceRoot = path.join(projectRoot, 'src');
const domainNames = [
  'ideas', 'chat', 'command', 'commercial', 'crm', 'finance', 'hubads', 'nexus', 'operations',
  'screens', 'support', 'wiki',
] as const;
const domainNameSet = new Set<string>(domainNames);
const importPattern = /(?:\bfrom\s*|\bimport\s*)['"]([^'"]+)['"]/g;
const violations: string[] = [];

function sourceFiles(directory: string): string[] {
  return readdirSync(directory).flatMap(entry => {
    const entryPath = path.join(directory, entry);
    if (statSync(entryPath).isDirectory()) return sourceFiles(entryPath);
    return /\.(?:ts|tsx)$/.test(entryPath) ? [entryPath] : [];
  });
}

function domainPathFromSpecifier(specifier: string): { domain: string; internalPath: boolean } | null {
  const aliased = specifier.match(/^@([\w-]+)(?:\/(.*))?$/);
  if (aliased && domainNameSet.has(aliased[1])) {
    return { domain: aliased[1], internalPath: Boolean(aliased[2]) };
  }

  const sourcePath = specifier.match(/^@\/domains\/([\w-]+)(?:\/(.*))?$/);
  if (sourcePath && domainNameSet.has(sourcePath[1])) {
    return { domain: sourcePath[1], internalPath: Boolean(sourcePath[2]) };
  }
  return null;
}

for (const file of sourceFiles(sourceRoot)) {
  const relativeFile = path.relative(projectRoot, file).split(path.sep).join('/');
  // The application composition layer may import a view or component to assemble routes and shells.
  if (relativeFile.startsWith('src/app/')) continue;

  const sourceDomain = relativeFile.match(/^src\/domains\/([\w-]+)\//)?.[1];
  const content = readFileSync(file, 'utf8');
  for (const match of content.matchAll(importPattern)) {
    const specifier = match[1];
    const target = domainPathFromSpecifier(specifier);
    if (!target || !target.internalPath) continue;
    if (sourceDomain === target.domain) continue;

    violations.push(`${relativeFile}: ${specifier} (use the public @${target.domain} entrypoint)`);
  }
}

if (violations.length > 0) {
  console.error('Cross-domain imports must use the target domain public entrypoint:');
  for (const violation of violations) console.error(`  ${violation}`);
  process.exitCode = 1;
} else {
  console.log('Domain boundaries: no cross-domain deep imports found.');
}
