import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createApp } from './app';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dataFilePath = process.env.USAGE_DATA_PATH ?? path.join(projectRoot, 'service-usage.json');
const port = Number(process.env.PORT ?? 3001);

// `npm start` passes --production: serve the built dashboard from the same server (one process, one URL).
const serveClient = process.argv.includes('--production');
const clientDir = path.join(projectRoot, 'dist');
if (serveClient && !existsSync(path.join(clientDir, 'index.html'))) {
  console.error('No built frontend in dist/. Run `npm run build` first (or use `npm start`).');
  process.exit(1);
}

createApp(dataFilePath, { clientDir: serveClient ? clientDir : undefined }).listen(port, () => {
  const what = serveClient ? 'Dashboard + API' : 'API';
  console.log(`${what} listening on http://localhost:${port} (data: ${dataFilePath})`);
});
