import { createContext, useContext } from 'react'
import type { User } from './api'

export interface Session { user: User; inSchool: boolean; reload: () => Promise<void>; logout: () => Promise<void> }
export const SessionContext = createContext<Session | null>(null)
export const useSession = () => {
  const s = useContext(SessionContext)
  if (!s) throw new Error('SessionContext yo‘q')
  return s
}
export const useUser = () => useSession().user
