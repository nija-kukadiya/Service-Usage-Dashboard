import express from 'express';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import type { ErrorResponse, UsageResponse } from '../shared/types';
import { cleanUsageData } from './cleanUsage';

interface AppOptions {
  /** Directory of the built frontend (vite build). When set, the API also serves the dashboard. */
  clientDir?: string;
}

export function createApp(dataFilePath: string, { clientDir }: AppOptions = {}) {
  const app = express();

  app.get('/api/usage', async (_req, res) => {
    let fileContents: string;
    try {
      fileContents = await readFile(dataFilePath, 'utf8');
    } catch (err) {
      console.error(`Failed to read ${dataFilePath}:`, err);
      res.status(500).json({ error: 'Usage data file could not be read.' } satisfies ErrorResponse);
      return;
    }

    let parsed: unknown;
    try {
      parsed = JSON.parse(fileContents);
    } catch (err) {
      console.error(`Failed to parse ${dataFilePath}:`, err);
      res.status(500).json({ error: 'Usage data file is not valid JSON.' } satisfies ErrorResponse);
      return;
    }

    try {
      res.json(cleanUsageData(parsed) satisfies UsageResponse);
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Usage data could not be processed.' } satisfies ErrorResponse);
    }
  });

  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'Not found' } satisfies ErrorResponse);
  });

  if (clientDir) {
    app.use(express.static(clientDir));
    // Single-page app: any other GET returns the dashboard.
    app.get('/{*path}', (_req, res) => res.sendFile(path.join(clientDir, 'index.html')));
  }

  return app;
}
