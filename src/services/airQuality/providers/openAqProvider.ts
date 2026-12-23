import { FUTURE_PROXY_ENDPOINTS } from '@/services/airQuality/config'

/**
 * OpenAQ API v3 adapter placeholder.
 * Base URL: https://api.openaq.org/v3 (v1 and v2 are retired).
 *
 * Authentication blocker: OpenAQ v3 requires an `X-API-Key` header
 * (HTTP 401 without key). Do NOT place this key in VITE_ environment
 * variables or browser code. Wire this adapter to a server-side proxy
 * (e.g., Supabase Edge Function) at FUTURE_PROXY_ENDPOINTS.openaq in Phase 6.
 */
export interface OpenAqV3Location {
  id: number
  name: string
  locality: string | null
  coordinates: {
    latitude: number
    longitude: number
  }
  sensors: Array<{
    id: number
    name: string
    parameter: {
      id: number
      name: string
      units: string
      displayName: string
    }
  }>
}

export const OPENAQ_PROVIDER_META = {
  id: 'openaq-proxy',
  name: 'OpenAQ API v3',
  docsUrl: 'https://docs.openaq.org/',
  proxyEndpoint: FUTURE_PROXY_ENDPOINTS.openaq,
  requiresServerProxy: true,
  status: 'awaiting-server-proxy',
} as const
