import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('.', import.meta.url)),
      // `server-only` is a build-time guard for the client bundle; under Node it has
      // nothing to do, so the tests stub it rather than pretending to be a bundler.
      'server-only': fileURLToPath(new URL('./tests/stubs/server-only.ts', import.meta.url)),
    },
  },
  test: {
    // in CI a failing test becomes a check annotation, readable through the checks API (the job log is not)
    reporters: process.env.GITHUB_ACTIONS ? ['default', 'github-actions'] : ['default'],
    environment: 'node',
    env: { NEXT_PUBLIC_FAN_LIFE_EVALUATION: 'false' },
    include: ['tests/**/*.test.ts'],
    // many tests load a whole club pack (hundreds of JSON files): on a busy CI runner that alone passes the default 5 s.
    // One honest limit for all of them instead of a timeout pasted onto each test as it goes red (14.12.2026: four in one run)
    testTimeout: 60_000,
  },
})
