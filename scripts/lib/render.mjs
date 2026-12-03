import {spawnSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

export function render(epDir, outFile, {concurrency} = {}) {
  fs.mkdirSync(path.dirname(outFile), {recursive: true});
  const args = ['remotion', 'render', 'src/index.ts', 'Episode', outFile, `--props=${path.join(epDir, 'episode.json')}`, '--log=error'];
  if (concurrency) args.push(`--concurrency=${concurrency}`);
  const t0 = Date.now();
  const r = spawnSync('npx', args, {stdio: 'inherit'});
  return {ok: r.status === 0, seconds: (Date.now() - t0) / 1000, command: `npx ${args.join(' ')}`};
}
export function still(epDir, frame, outFile) {
  const r = spawnSync('npx', ['remotion', 'still', 'src/index.ts', 'Episode', outFile, `--props=${path.join(epDir, 'episode.json')}`, `--frame=${frame}`, '--scale=0.25', '--log=error'], {stdio: 'inherit'});
  return r.status === 0;
}
