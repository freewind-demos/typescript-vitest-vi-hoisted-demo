import { fetchUser } from './api'

export async function getUserName(id: string): Promise<string> {
  const user = await fetchUser(id)
  return user.name
}
