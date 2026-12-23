import { useContext } from 'react'
import {
  AuthContext,
  type AuthContextValue,
} from '@/features/auth/authContextObject'

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}

export function getUserInitials(
  displayName?: string | null,
  email?: string | null,
): string {
  const source = (displayName || email || '').trim()
  if (!source) return 'EG'

  const parts = source.split(/\s+/).filter(Boolean)
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase()
  }
  return source.slice(0, 2).toUpperCase()
}
