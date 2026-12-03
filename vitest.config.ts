import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    include: ['src/**/*.test.ts'],
    coverage: { include: ['src/engine/**', 'src/extract/pdf*.ts'], exclude: ['src/engine/nerClient.ts', 'src/**/*.test.ts'] },
  },
})
