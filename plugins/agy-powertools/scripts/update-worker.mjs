import { fileURLToPath } from 'node:url';

const [major, minor] = String(process.versions.node || '').split('.').map(Number);
if (!(major > 22 || (major === 22 && minor >= 13))) {
  process.exit(72);
}

const { runUpdateWorkerCli } = await import('../lib/update-manager.mjs');
const exitCode = await runUpdateWorkerCli(fileURLToPath(import.meta.url));
if (exitCode !== 0) process.exitCode = exitCode;
