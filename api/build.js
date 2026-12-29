// Bundles the functions with the code they share with the app into build/api,
// which the workflow uploads as is.
import { copyFile, writeFile } from 'node:fs/promises';
import { build } from 'esbuild';

await build({
  entryPoints: ['api/index.js'],
  outfile: 'build/api/index.js',
  bundle: true,
  platform: 'node',
  target: 'node22',
  format: 'cjs',
  external: ['@azure/functions-core'], // provided by the Azure runtime
  define: { 'import.meta.env': 'undefined' }, // only Vite has that
});
await copyFile('api/host.json', 'build/api/host.json');
await writeFile(
  'build/api/package.json',
  JSON.stringify({ name: 'liljegren-api', main: 'index.js', type: 'commonjs' })
);
