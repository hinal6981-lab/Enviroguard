import {
  useCallback,
  useEffect,
  useState,
  type ReactNode,
} from 'react'
import type { Session, User } from '@supabase/supabase-js'
import {
  AuthContext,
  type AuthActionResult,
  type UserProfile,
} from '@/features/auth/authContextObject'
import { isSupabaseConfigured, supabase } from '@/lib/supabaseClient'

function formatAuthError(error: unknown): string {
  if (error instanceof Error && error.message) {
    const msg = error.message
    if (/invalid login credentials/i.test(msg)) {
      return 'Invalid email or password. Please try again.'
    }
    if (/email not confirmed/i.test(msg)) {
      return 'Please confirm your email address before signing in.'
    }
    if (/user already registered/i.test(msg)) {
      return 'An account with this email already exists.'
    }
    if (/rate limit|too many requests/i.test(msg)) {
      return 'Too many attempts. Please wait a moment and try again.'
    }
    return msg
  }
  return 'An unexpected authentication error occurred.'
}

async function fetchUserProfile(userId: string): Promise<UserProfile | null> {
  if (!supabase) return null

  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .maybeSingle()

  if (error) {
    return null
  }
  return data
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [user, setUser] = useState<User | null>(null)
  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [isLoading, setIsLoading] = useState<boolean>(isSupabaseConfigured)
  const [isRecoveryMode, setIsRecoveryMode] = useState<boolean>(false)

  const refreshProfile = useCallback(async () => {
    if (!supabase || !user) {
      setProfile(null)
      return
    }
    const nextProfile = await fetchUserProfile(user.id)
    setProfile(nextProfile)
  }, [user])

  useEffect(() => {
    if (!supabase) {
      return
    }

    let isMounted = true

    supabase.auth
      .getSession()
      .then(async ({ data }) => {
        if (!isMounted) return
        const currentSession = data.session
        setSession(currentSession)
        setUser(currentSession?.user ?? null)
        if (currentSession?.user) {
          const loadedProfile = await fetchUserProfile(currentSession.user.id)
          if (isMounted) {
            setProfile(loadedProfile)
          }
        }
        setIsLoading(false)
      })
      .catch(() => {
        if (isMounted) {
          setIsLoading(false)
        }
      })

    const { data: subscription } = supabase.auth.onAuthStateChange(
      (event, nextSession) => {
        if (!isMounted) return

        setSession(nextSession)
        setUser(nextSession?.user ?? null)

        if (event === 'PASSWORD_RECOVERY') {
          setIsRecoveryMode(true)
        } else if (event === 'SIGNED_OUT') {
          setIsRecoveryMode(false)
          setProfile(null)
        }

        if (nextSession?.user) {
          // Defer DB lookup outside the synchronous auth callback
          window.setTimeout(() => {
            if (!isMounted) return
            void fetchUserProfile(nextSession.user.id).then((loadedProfile) => {
              if (isMounted) {
                setProfile(loadedProfile)
              }
            })
          }, 0)
        } else {
          setProfile(null)
        }
      },
    )

    return () => {
      isMounted = false
      subscription.subscription.unsubscribe()
    }
  }, [])

  const signIn = useCallback(
    async (email: string, password: string): Promise<AuthActionResult> => {
      if (!supabase) {
        return {
          error: 'Authentication is unavailable because Supabase is not configured.',
        }
      }

      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      })

      if (error) {
        return { error: formatAuthError(error) }
      }

      return { error: null }
    },
    [],
  )

  const signUp = useCallback(
    async (
      email: string,
      password: string,
      displayName: string,
    ): Promise<AuthActionResult> => {
      if (!supabase) {
        return {
          error: 'Registration is unavailable because Supabase is not configured.',
        }
      }

      const trimmedName = displayName.trim()
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: {
            display_name: trimmedName || undefined,
          },
        },
      })

      if (error) {
        return { error: formatAuthError(error) }
      }

      if (!data.session) {
        return {
          error: null,
          message:
            'Account created. Please check your email inbox to confirm your address before signing in.',
        }
      }

      return {
        error: null,
        message: 'Account created and signed in.',
      }
    },
    [],
  )

  const signOut = useCallback(async (): Promise<AuthActionResult> => {
    if (!supabase) {
      return { error: null }
    }
    const { error } = await supabase.auth.signOut()
    if (error) {
      return { error: formatAuthError(error) }
    }
    setProfile(null)
    setIsRecoveryMode(false)
    return { error: null }
  }, [])

  const requestPasswordReset = useCallback(
    async (email: string): Promise<AuthActionResult> => {
      if (!supabase) {
        return {
          error: 'Password reset is unavailable because Supabase is not configured.',
        }
      }

      const redirectTo = `${window.location.origin}/reset-password`
      const { error } = await supabase.auth.resetPasswordForEmail(
        email.trim(),
        { redirectTo },
      )

      if (error) {
        return { error: formatAuthError(error) }
      }

      return {
        error: null,
        message:
          'If an account exists for that email, a password reset link has been sent.',
      }
    },
    [],
  )

  const updatePassword = useCallback(
    async (newPassword: string): Promise<AuthActionResult> => {
      if (!supabase) {
        return {
          error: 'Password update is unavailable because Supabase is not configured.',
        }
      }

      const { error } = await supabase.auth.updateUser({
        password: newPassword,
      })

      if (error) {
        return { error: formatAuthError(error) }
      }

      setIsRecoveryMode(false)
      return {
        error: null,
        message: 'Your password has been updated successfully.',
      }
    },
    [],
  )

  const clearRecoveryMode = useCallback(() => {
    setIsRecoveryMode(false)
  }, [])

  return (
    <AuthContext.Provider
      value={{
        user,
        session,
        profile,
        isLoading,
        isConfigured: isSupabaseConfigured,
        isRecoveryMode,
        signIn,
        signUp,
        signOut,
        requestPasswordReset,
        updatePassword,
        refreshProfile,
        clearRecoveryMode,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}
