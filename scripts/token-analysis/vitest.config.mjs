import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    root: import.meta.dirname,
    include: ['*.test.js'],
    environment: 'node',
    reporters: ['verbose'],
  },
});
