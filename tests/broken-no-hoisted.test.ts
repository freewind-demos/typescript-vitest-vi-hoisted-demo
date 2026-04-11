import { describe, it, vi } from 'vitest'

/**
 * 错误示范：`vi.mock` 工厂闭包引用下方的 `mockFetchUser`。
 * 模块加载时工厂会先执行，此时 `const mockFetchUser` 尚未初始化 → TDZ（暂时性死区）报错。
 * 请勿「修复」此文件；用 `pnpm test:broken` 观察失败。
 */
const mockFetchUser = vi.fn()

vi.mock('../src/api', () => ({
  fetchUser: mockFetchUser,
}))

import { getUserName } from '../src/userService'

describe('故意错误：不用 vi.hoisted', () => {
  it('若文件能加载成功，这里也不会通过（依赖真实 fetch）', async () => {
    await getUserName('1')
  })
})
