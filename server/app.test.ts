import { mkdtempSync, writeFileSync } from 'node:fs';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import type { UsageResponse } from '../shared/types';
import { createApp } from './app';

const DATASET = path.resolve(__dirname, '..', 'service-usage.json');
let close: (() => void) | undefined;

async function get(dataFilePath: string, url = '/api/usage', clientDir?: string) {
  const server = createApp(dataFilePath, { clientDir }).listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  close = () => server.close();
  const { port } = server.address() as AddressInfo;
  const res = await fetch(`http://127.0.0.1:${port}${url}`);
  const text = await res.text();
  return { status: res.status, body: res.headers.get('content-type')?.includes('json') ? JSON.parse(text) : text };
}

afterEach(() => close?.());

describe('GET /api/usage', () => {
  it('returns the cleaned dataset from service-usage.json', async () => {
    const { status, body } = await get(DATASET);
    const data = body as UsageResponse;
    expect(status).toBe(200);
    expect(data.services).toHaveLength(8);
    expect(data.period).toEqual({ start: '2026-10-01', end: '2026-10-30', days: 30 });
    expect(data.dataQuality.sourceRecordCount).toBe(241);
    // 30 days x 8 services, minus the one missing web-gateway day; the duplicate and conflicting rows are not counted.
    expect(data.records).toHaveLength(239);
    expect(data.dataQuality.issues.map((i) => i.type).sort()).toEqual([
      'conflicting_record',
      'duplicate_record',
      'invalid_value',
      'missing_record',
      'missing_value',
      'missing_value',
      'service_name_normalised',
    ]);
  });

  it('returns a 500 JSON error when the file is missing', async () => {
    const { status, body } = await get('/does/not/exist.json');
    expect(status).toBe(500);
    expect(body).toEqual({ error: 'Usage data file could not be read.' });
  });

  it('returns a 500 JSON error when the file is not valid JSON or not an array', async () => {
    const dir = mkdtempSync(path.join(tmpdir(), 'usage-'));
    const broken = path.join(dir, 'broken.json');
    writeFileSync(broken, '{ not json');
    expect(await get(broken)).toEqual({ status: 500, body: { error: 'Usage data file is not valid JSON.' } });

    close?.();
    const notArray = path.join(dir, 'object.json');
    writeFileSync(notArray, '{"records": []}');
    expect((await get(notArray)).status).toBe(500);
  });
});

describe('production mode (clientDir set)', () => {
  it('serves the built dashboard for page routes while keeping the API and its JSON 404s', async () => {
    const clientDir = mkdtempSync(path.join(tmpdir(), 'client-'));
    writeFileSync(path.join(clientDir, 'index.html'), '<!doctype html><title>dashboard</title>');

    expect(await get(DATASET, '/', clientDir)).toMatchObject({ status: 200, body: expect.stringContaining('dashboard') });
    close?.();
    expect(await get(DATASET, '/some/page', clientDir)).toMatchObject({ status: 200 });
    close?.();
    expect((await get(DATASET, '/api/usage', clientDir)).body.records).toHaveLength(239);
    close?.();
    expect(await get(DATASET, '/api/unknown', clientDir)).toEqual({ status: 404, body: { error: 'Not found' } });
  });
});
