import { defineConfig } from 'eslint/config'
import { FlatCompat } from '@eslint/eslintrc'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const compat = new FlatCompat({
  baseDirectory: __dirname,
})

export default defineConfig([
  {
    ignores: [
      '.next/**',
      '.0temp/**',
      'build/**',
      'out/**',
      'node_modules/**',
      'next-env.d.ts',
      // Claude Code ve diğer araçların yerel worktree'leri (repo içinde ama Git'e girmez).
      '.claude/**',
      // Test/CI artifact'leri — derlenmiş bundle'lar lint'lenmemeli.
      'playwright-report/**',
      'test-results/**',
      'blob-report/**',
      'playwright/.cache/**',
    ],
  },
  ...compat.config({
    extends: ['next/core-web-vitals'],
    rules: {
      'react/no-unescaped-entities': 'off',
    },
  }),
])
