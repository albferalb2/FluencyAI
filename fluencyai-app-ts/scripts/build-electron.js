import * as esbuild from 'esbuild';
import { fileURLToPath } from 'url';
import path from 'path';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

await esbuild.build({
  entryPoints: [path.join(__dirname, '../electron/main.tsx')],
  bundle: true,
  outfile: path.join(__dirname, '../dist-electron/main.js'),
  platform: 'node',
  target: 'node24',
  format: 'esm',
  external: ['electron'],
  sourcemap: true,
});

console.log('Electron main process compiled successfully');
