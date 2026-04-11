import { defineConfig } from 'vitest/config'

/** 仅用于 `pnpm test:broken`，加载「故意写错」的对照文件（默认配置会排除它）。 */
export default defineConfig({
  test: {
    include: ['tests/broken-no-hoisted.test.ts'],
    exclude: ['**/node_modules/**'],
  },
})
