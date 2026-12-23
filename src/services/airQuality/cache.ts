interface CacheEntry<T> {
  value: T
  expiresAt: number
}

const memoryCache = new Map<string, CacheEntry<unknown>>()

export function getCachedValue<T>(key: string): T | null {
  const now = Date.now()
  const memEntry = memoryCache.get(key)
  if (memEntry && memEntry.expiresAt > now) {
    return memEntry.value as T
  }

  try {
    const raw = window.localStorage.getItem(key)
    if (!raw) return null
    const parsed = JSON.parse(raw) as CacheEntry<T>
    if (parsed.expiresAt > now) {
      memoryCache.set(key, parsed)
      return parsed.value
    }
    window.localStorage.removeItem(key)
  } catch {
    // Ignore storage quota or disabled-storage errors gracefully
  }

  return null
}

export function setCachedValue<T>(key: string, value: T, ttlMs: number): void {
  const entry: CacheEntry<T> = {
    value,
    expiresAt: Date.now() + ttlMs,
  }

  memoryCache.set(key, entry)

  try {
    window.localStorage.setItem(key, JSON.stringify(entry))
  } catch {
    // Ignore storage quota or disabled-storage errors gracefully
  }
}

export function clearCachedPrefix(prefix: string): void {
  for (const key of memoryCache.keys()) {
    if (key.startsWith(prefix)) {
      memoryCache.delete(key)
    }
  }

  try {
    const toRemove: string[] = []
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const key = window.localStorage.key(i)
      if (key && key.startsWith(prefix)) {
        toRemove.push(key)
      }
    }
    for (const key of toRemove) {
      window.localStorage.removeItem(key)
    }
  } catch {
    // Ignore storage access errors
  }
}
