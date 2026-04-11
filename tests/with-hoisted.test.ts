import { describe, it, expect, vi, beforeEach } from 'vitest'

/**
 * `vi.mock` 会被提升到文件顶部执行；mock 工厂里若引用「普通顶层变量」，
 * 会在工厂执行时读到尚未初始化的 `const`（暂时性死区），或拿不到与用例里同一个 `vi.fn`。
 * `vi.hoisted` 把初始化放进与 `vi.mock` 同一套提升作用域，工厂和测试里用的是同一份引用。
 */
const { mockFetchUser } = vi.hoisted(() => ({
  mockFetchUser: vi.fn(),
}))

vi.mock('../src/api', () => ({
  fetchUser: mockFetchUser,
}))

import { getUserName } from '../src/userService'

describe('使用 vi.hoisted 后 mock 与断言一致', () => {
  beforeEach(() => {
    mockFetchUser.mockReset()
  })

  it('可以按用例设置返回值并校验调用参数', async () => {
    mockFetchUser.mockResolvedValue({ id: 'u1', name: 'Alice' })
    await expect(getUserName('u1')).resolves.toBe('Alice')
    expect(mockFetchUser).toHaveBeenCalledTimes(1)
    expect(mockFetchUser).toHaveBeenCalledWith('u1')
  })

  it('同一份 mock 函数可在多个用例中复用', async () => {
    mockFetchUser.mockResolvedValueOnce({ id: 'x', name: 'Bob' })
    await expect(getUserName('x')).resolves.toBe('Bob')
    mockFetchUser.mockResolvedValueOnce({ id: 'y', name: 'Carol' })
    await expect(getUserName('y')).resolves.toBe('Carol')
  })
})
