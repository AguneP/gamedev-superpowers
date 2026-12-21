// Run from Node with a project path. A missing export or throw loses its own
// requirement while unrelated measurements can still run.
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';

export const load = () => import(pathToFileURL(resolve(process.argv[2] ?? '.', 'game.mjs')).href);

export function suite(probe) {
  const checks = [];
  function test(group, name, measure) {
    try {
      const [pass, metrics] = measure();
      const finite = Object.values(metrics).every(Number.isFinite);
      checks.push({ group, name, pass: Boolean(pass && finite), metrics });
    } catch (error) {
      checks.push({ group, name: name + ': runs without throwing', pass: false, detail: String(error) });
    }
  }
  function finish() {
    const failed = checks.filter(c => !c.pass).map(c => c.name);
    const passed = checks.length > 0 && !failed.length;
    console.log(JSON.stringify({ probe, passed, failed, checks }, null, 2));
    process.exitCode = passed ? 0 : 1;
  }
  return { test, finish };
}
