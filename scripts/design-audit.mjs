import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

// Development only. No hooks, browser injection, or agent subprocesses.
const targets = process.argv.slice(2);
const result = spawnSync('.agents/skills/impeccable/scripts/impeccable', ['detect',
  ...(targets.length ? targets : ['src/shared/design-system', 'src/domains/ideas',
    'src/domains/chat/views/ChatView.tsx', 'src/domains/finance/personal/PersonalFinanceView.tsx',
    'src/domains/nexus/views/AgentOfficeView.css']), '--json'], {
  stdio: 'inherit',
  env: { ...process.env, IMPECCABLE_HOME: process.env.IMPECCABLE_HOME || join(tmpdir(), 'hubcrm-impeccable') },
});
if (result.error) console.error(result.error.message);
process.exitCode = result.status ?? 1;
