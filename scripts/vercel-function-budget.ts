import { readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const apiDirectory = path.join(root, 'api');
const functionFiles = readdirSync(apiDirectory, { withFileTypes: true })
  .filter(entry => entry.isFile() && /\.(?:[cm]?js|ts)$/.test(entry.name))
  .map(entry => entry.name)
  .sort();

const hobbyPlanLimit = 12;
const safetyMargin = 1;
const budget = hobbyPlanLimit - safetyMargin;

console.log(`Vercel Serverless Functions: ${functionFiles.length}/${budget} (Hobby cap ${hobbyPlanLimit}, margin ${safetyMargin})`);
if (functionFiles.length > budget) {
  console.error(`Limite de funções excedido. Consolide endpoints em handlers existentes ou revise api/ antes de publicar.\n${functionFiles.join('\n')}`);
  process.exitCode = 1;
}
