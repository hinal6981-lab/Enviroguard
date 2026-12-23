import { createContext } from 'react'
import type { Session, User } from '@supabase/supabase-js'
import type { Database } from '@/types/database'

export type UserProfile = Database['public']['Tables']['profiles']['Row']

export interface AuthActionResult {
  error: string | null
  message?: string
}

export interface AuthContextValue {
  user: User | null
  session: Session | null
  profile: UserProfile | null
  isLoading: boolean
  isConfigured: boolean
  isRecoveryMode: boolean
  signIn: (email: string, password: string) => Promise<AuthActionResult>
  signUp: (
    email: string,
    password: string,
    displayName: string,
  ) => Promise<AuthActionResult>
  signOut: () => Promise<AuthActionResult>
  requestPasswordReset: (email: string) => Promise<AuthActionResult>
  updatePassword: (newPassword: string) => Promise<AuthActionResult>
  refreshProfile: () => Promise<void>
  clearRecoveryMode: () => void
}

export const AuthContext = createContext<AuthContextValue | null>(null)
