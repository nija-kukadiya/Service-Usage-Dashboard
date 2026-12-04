import { defineConfig } from 'vitest/config';
import { aliases } from './vite.config';

export default defineConfig({
  resolve: { alias: aliases },
  test: { include: ['server/**/*.test.ts', 'client/**/*.test.ts'] },
});
