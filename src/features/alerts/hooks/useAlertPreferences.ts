import { useCallback, useEffect, useRef, useState } from 'react'
import { useAuth } from '@/features/auth/useAuth'
import {
  getDefaultThresholds,
  validateThresholdLevels,
  type GeneratedAlert,
  type ThresholdConfigMap,
  type ThresholdLevels,
  type ThresholdParameterId,
} from '@/services/airQuality/alertRules'
import {
  fetchUserAlertStates,
  restoreUserDismissedAlerts,
  upsertUserAlertState,
} from '@/services/supabase/alertsRepository'
import {
  deleteUserThresholds,
  fetchUserThresholds,
  upsertUserThreshold,
} from '@/services/supabase/thresholdsRepository'

const STORAGE_KEY = 'enviroguard:alert-prefs:v1'

interface StoredAlertPreferences {
  readIds: string[]
  dismissedIds: string[]
  thresholds: ThresholdConfigMap
}

function createEmptyAccountPrefs(): StoredAlertPreferences {
  return {
    readIds: [],
    dismissedIds: [],
    thresholds: getDefaultThresholds(),
  }
}

function loadLocalPreferences(): StoredAlertPreferences {
  const defaults = getDefaultThresholds()
  const fallback: StoredAlertPreferences = {
    readIds: [],
    dismissedIds: [],
    thresholds: defaults,
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return fallback

    const parsed = JSON.parse(raw) as Partial<StoredAlertPreferences>
    const mergedThresholds: ThresholdConfigMap = { ...defaults }

    if (parsed.thresholds && typeof parsed.thresholds === 'object') {
      for (const key of Object.keys(defaults) as ThresholdParameterId[]) {
        const candidate = parsed.thresholds[key]
        if (candidate && validateThresholdLevels(candidate) === null) {
          mergedThresholds[key] = candidate
        }
      }
    }

    return {
      readIds: Array.isArray(parsed.readIds)
        ? parsed.readIds.filter((id): id is string => typeof id === 'string')
        : [],
      dismissedIds: Array.isArray(parsed.dismissedIds)
        ? parsed.dismissedIds.filter((id): id is string => typeof id === 'string')
        : [],
      thresholds: mergedThresholds,
    }
  } catch {
    return fallback
  }
}

function saveLocalPreferences(prefs: StoredAlertPreferences): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs))
  } catch {
    // Ignore storage quota or private-mode errors gracefully
  }
}

export function useAlertPreferences() {
  const { user, isConfigured } = useAuth()
  const isSyncedWithAccount = Boolean(user && isConfigured)
  const currentUserId = isSyncedWithAccount && user ? user.id : null

  const [localPrefs, setLocalPrefs] = useState<StoredAlertPreferences>(() =>
    loadLocalPreferences(),
  )
  const [remotePrefs, setRemotePrefs] = useState<{
    userId: string | null
    prefs: StoredAlertPreferences
  }>({
    userId: null,
    prefs: createEmptyAccountPrefs(),
  })
  const [syncError, setSyncError] = useState<string | null>(null)

  const activeUserIdRef = useRef<string | null>(currentUserId)
  const syncRequestIdRef = useRef(0)

  useEffect(() => {
    if (!isSyncedWithAccount) {
      saveLocalPreferences(localPrefs)
    }
  }, [localPrefs, isSyncedWithAccount])

  useEffect(() => {
    activeUserIdRef.current = currentUserId
    const requestId = ++syncRequestIdRef.current

    if (!currentUserId) {
      // Clear account-specific in-memory state asynchronously on sign-out
      void Promise.resolve().then(() => {
        if (syncRequestIdRef.current !== requestId) return
        setRemotePrefs({
          userId: null,
          prefs: createEmptyAccountPrefs(),
        })
        setSyncError(null)
      })
      return
    }

    Promise.all([
      fetchUserAlertStates(currentUserId),
      fetchUserThresholds(currentUserId),
    ])
      .then(([alertStates, remoteThresholds]) => {
        if (
          syncRequestIdRef.current !== requestId ||
          activeUserIdRef.current !== currentUserId
        ) {
          return
        }
        setRemotePrefs({
          userId: currentUserId,
          prefs: {
            readIds: alertStates.readIds,
            dismissedIds: alertStates.dismissedIds,
            thresholds: remoteThresholds,
          },
        })
        setSyncError(null)
      })
      .catch((err: unknown) => {
        if (
          syncRequestIdRef.current !== requestId ||
          activeUserIdRef.current !== currentUserId
        ) {
          return
        }
        setSyncError(
          err instanceof Error
            ? err.message
            : 'Unable to load synced alert preferences.',
        )
      })
  }, [currentUserId])

  const activePrefs = isSyncedWithAccount
    ? remotePrefs.userId === currentUserId
      ? remotePrefs.prefs
      : createEmptyAccountPrefs()
    : localPrefs

  const isLoadingSync =
    isSyncedWithAccount && remotePrefs.userId !== currentUserId && !syncError

  const activePrefsRef = useRef<StoredAlertPreferences>(activePrefs)
  useEffect(() => {
    activePrefsRef.current = activePrefs
  }, [activePrefs])

  const isLoadingSyncRef = useRef(isLoadingSync)
  useEffect(() => {
    isLoadingSyncRef.current = isLoadingSync
  }, [isLoadingSync])

  const applySyncedMutation = useCallback(
    (
      targetUserId: string,
      updater: (prev: StoredAlertPreferences) => StoredAlertPreferences,
    ) => {
      const next = updater(activePrefsRef.current)
      activePrefsRef.current = next
      setRemotePrefs((prev) =>
        prev.userId === targetUserId
          ? { userId: targetUserId, prefs: updater(prev.prefs) }
          : prev,
      )
      return next
    },
    [],
  )

  const markAsRead = useCallback(
    (alert: GeneratedAlert) => {
      if (isLoadingSyncRef.current) return

      const id = alert.id
      const prevRead = activePrefsRef.current.readIds.includes(id)
      const isDismissed = activePrefsRef.current.dismissedIds.includes(id)
      if (prevRead) return

      if (!currentUserId) {
        setLocalPrefs((prev) =>
          prev.readIds.includes(id)
            ? prev
            : { ...prev, readIds: [...prev.readIds, id] },
        )
        return
      }

      setSyncError(null)
      applySyncedMutation(currentUserId, (prev) =>
        prev.readIds.includes(id)
          ? prev
          : { ...prev, readIds: [...prev.readIds, id] },
      )

      void upsertUserAlertState({
        userId: currentUserId,
        alert,
        isRead: true,
        isDismissed,
      }).catch(() => {
        if (activeUserIdRef.current !== currentUserId) return
        applySyncedMutation(currentUserId, (prev) => ({
          ...prev,
          readIds: prev.readIds.filter((item) => item !== id),
        }))
        setSyncError(
          'Unable to sync read state to your account. Reverted to previous state.',
        )
      })
    },
    [applySyncedMutation, currentUserId],
  )

  const markAsUnread = useCallback(
    (alert: GeneratedAlert) => {
      if (isLoadingSyncRef.current) return

      const id = alert.id
      const prevRead = activePrefsRef.current.readIds.includes(id)
      const isDismissed = activePrefsRef.current.dismissedIds.includes(id)
      if (!prevRead) return

      if (!currentUserId) {
        setLocalPrefs((prev) => ({
          ...prev,
          readIds: prev.readIds.filter((item) => item !== id),
        }))
        return
      }

      setSyncError(null)
      applySyncedMutation(currentUserId, (prev) => ({
        ...prev,
        readIds: prev.readIds.filter((item) => item !== id),
      }))

      void upsertUserAlertState({
        userId: currentUserId,
        alert,
        isRead: false,
        isDismissed,
      }).catch(() => {
        if (activeUserIdRef.current !== currentUserId) return
        applySyncedMutation(currentUserId, (prev) =>
          prev.readIds.includes(id)
            ? prev
            : { ...prev, readIds: [...prev.readIds, id] },
        )
        setSyncError(
          'Unable to sync unread state to your account. Reverted to previous state.',
        )
      })
    },
    [applySyncedMutation, currentUserId],
  )

  const dismissAlert = useCallback(
    (alert: GeneratedAlert) => {
      if (isLoadingSyncRef.current) return

      const id = alert.id
      const isRead = activePrefsRef.current.readIds.includes(id)
      const prevDismissed = activePrefsRef.current.dismissedIds.includes(id)
      if (prevDismissed) return

      if (!currentUserId) {
        setLocalPrefs((prev) =>
          prev.dismissedIds.includes(id)
            ? prev
            : { ...prev, dismissedIds: [...prev.dismissedIds, id] },
        )
        return
      }

      setSyncError(null)
      applySyncedMutation(currentUserId, (prev) =>
        prev.dismissedIds.includes(id)
          ? prev
          : { ...prev, dismissedIds: [...prev.dismissedIds, id] },
      )

      void upsertUserAlertState({
        userId: currentUserId,
        alert,
        isRead,
        isDismissed: true,
      }).catch(() => {
        if (activeUserIdRef.current !== currentUserId) return
        applySyncedMutation(currentUserId, (prev) => ({
          ...prev,
          dismissedIds: prev.dismissedIds.filter((item) => item !== id),
        }))
        setSyncError(
          'Unable to dismiss alert in your account. Reverted to previous state.',
        )
      })
    },
    [applySyncedMutation, currentUserId],
  )

  const restoreDismissed = useCallback(() => {
    if (isLoadingSyncRef.current) return

    if (!currentUserId) {
      setLocalPrefs((prev) => ({ ...prev, dismissedIds: [] }))
      return
    }

    const previousDismissedIds = [...activePrefsRef.current.dismissedIds]
    setSyncError(null)
    applySyncedMutation(currentUserId, (prev) => ({
      ...prev,
      dismissedIds: [],
    }))

    void restoreUserDismissedAlerts(currentUserId).catch(() => {
      if (activeUserIdRef.current !== currentUserId) return
      applySyncedMutation(currentUserId, (prev) => ({
        ...prev,
        dismissedIds: previousDismissedIds,
      }))
      setSyncError(
        'Unable to restore dismissed alerts in your account. Reverted to previous state.',
      )
    })
  }, [applySyncedMutation, currentUserId])

  const updateParameterThreshold = useCallback(
    (parameterId: ThresholdParameterId, levels: ThresholdLevels) => {
      if (isLoadingSyncRef.current) {
        return 'Account thresholds are still loading. Please wait a moment.'
      }

      const validationError = validateThresholdLevels(levels)
      if (validationError) return validationError

      if (!currentUserId) {
        setLocalPrefs((prev) => ({
          ...prev,
          thresholds: {
            ...prev.thresholds,
            [parameterId]: levels,
          },
        }))
        return null
      }

      const previousLevels = { ...activePrefsRef.current.thresholds[parameterId] }
      setSyncError(null)
      applySyncedMutation(currentUserId, (prev) => ({
        ...prev,
        thresholds: {
          ...prev.thresholds,
          [parameterId]: levels,
        },
      }))

      void upsertUserThreshold({
        userId: currentUserId,
        parameterId,
        levels,
      }).catch(() => {
        if (activeUserIdRef.current !== currentUserId) return
        applySyncedMutation(currentUserId, (prev) => ({
          ...prev,
          thresholds: {
            ...prev.thresholds,
            [parameterId]: previousLevels,
          },
        }))
        setSyncError(
          'Unable to save custom threshold to your account. Reverted to last saved values.',
        )
      })

      return null
    },
    [applySyncedMutation, currentUserId],
  )

  const resetThresholds = useCallback(() => {
    if (isLoadingSyncRef.current) return

    if (!currentUserId) {
      setLocalPrefs((prev) => ({
        ...prev,
        thresholds: getDefaultThresholds(),
      }))
      return
    }

    const previousThresholds = { ...activePrefsRef.current.thresholds }
    setSyncError(null)
    applySyncedMutation(currentUserId, (prev) => ({
      ...prev,
      thresholds: getDefaultThresholds(),
    }))

    void deleteUserThresholds(currentUserId).catch(() => {
      if (activeUserIdRef.current !== currentUserId) return
      applySyncedMutation(currentUserId, (prev) => ({
        ...prev,
        thresholds: previousThresholds,
      }))
      setSyncError(
        'Unable to reset custom thresholds in your account. Reverted to last saved values.',
      )
    })
  }, [applySyncedMutation, currentUserId])

  return {
    readIds: activePrefs.readIds,
    dismissedIds: activePrefs.dismissedIds,
    thresholds: activePrefs.thresholds,
    isSyncedWithAccount,
    isLoadingSync,
    syncError,
    markAsRead,
    markAsUnread,
    dismissAlert,
    restoreDismissed,
    updateParameterThreshold,
    resetThresholds,
  }
}
