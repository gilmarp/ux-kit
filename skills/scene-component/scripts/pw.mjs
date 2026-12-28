// Loads Playwright from the project, or from the global npm folder when it is not installed locally.
import { createRequire } from 'module';
import { execFileSync } from 'child_process';
let pw;
try { pw = await import('playwright'); } catch {
  const root = execFileSync('npm', ['root', '-g']).toString().trim();
  pw = createRequire(root + '/')('playwright');
}
export const chromium = pw.chromium;
