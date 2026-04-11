export type User = { id: string; name: string }

/** 真实代码里可能是 fetch；这里用简单实现，便于 mock 替换整模块。 */
export async function fetchUser(id: string): Promise<User> {
  const res = await fetch(`https://api.example.com/users/${id}`)
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  return (await res.json()) as User
}
