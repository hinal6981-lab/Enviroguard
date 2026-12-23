import { FUTURE_PROXY_ENDPOINTS } from '@/services/airQuality/config'

/**
 * Official CPCB / data.gov.in Real-Time Air Quality Index dataset adapter.
 * Resource ID: 3b01bcb8-0b14-4abf-b6f2-c1bfd384ba69
 *
 * Authentication blocker: data.gov.in requires a private `api-key` query
 * parameter (HTTP 400 without key). Do NOT place this key in VITE_ environment
 * variables or browser code. Wire this adapter to a server-side proxy
 * (e.g., Supabase Edge Function) at FUTURE_PROXY_ENDPOINTS.cpcb in Phase 6.
 */
export interface CpcbRawRecord {
  country: string
  state: string
  city: string
  station: string
  last_update: string
  latitude?: string
  longitude?: string
  pollutant_id: string
  pollutant_min: string | number | null
  pollutant_max: string | number | null
  pollutant_avg: string | number | null
  pollutant_unit?: string
}

export const CPCB_PROVIDER_META = {
  id: 'cpcb-proxy',
  name: 'CPCB / data.gov.in',
  resourceId: '3b01bcb8-0b14-4abf-b6f2-c1bfd384ba69',
  proxyEndpoint: FUTURE_PROXY_ENDPOINTS.cpcb,
  requiresServerProxy: true,
  status: 'awaiting-server-proxy',
} as const
