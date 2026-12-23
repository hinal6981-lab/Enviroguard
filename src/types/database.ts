export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string
          display_name: string | null
          email: string | null
          role: 'user' | 'admin'
          created_at: string
          updated_at: string
        }
        Insert: {
          id: string
          display_name?: string | null
          email?: string | null
          role?: 'user' | 'admin'
          created_at?: string
          updated_at?: string
        }
        Update: {
          display_name?: string | null
          email?: string | null
          role?: 'user' | 'admin'
          updated_at?: string
        }
        Relationships: []
      }
      monitoring_stations: {
        Row: {
          id: string
          provider: 'cpcb' | 'openaq' | 'open-meteo-ref'
          external_station_id: string
          station_code: string | null
          name: string
          city: string
          state: string
          latitude: number
          longitude: number
          coordinates_kind: 'station' | 'region-reference'
          status: 'active' | 'inactive' | 'maintenance' | 'unknown'
          source_metadata: Json
          last_verified_at: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          provider: 'cpcb' | 'openaq' | 'open-meteo-ref'
          external_station_id: string
          station_code?: string | null
          name: string
          city: string
          state?: string
          latitude: number
          longitude: number
          coordinates_kind: 'station' | 'region-reference'
          status?: 'active' | 'inactive' | 'maintenance' | 'unknown'
          source_metadata?: Json
          last_verified_at?: string | null
        }
        Update: {
          station_code?: string | null
          name?: string
          city?: string
          state?: string
          latitude?: number
          longitude?: number
          status?: 'active' | 'inactive' | 'maintenance' | 'unknown'
          source_metadata?: Json
          last_verified_at?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      environmental_measurements: {
        Row: {
          id: number
          station_id: string
          pollutant:
            | 'us_aqi'
            | 'cpcb_aqi'
            | 'pm2_5'
            | 'pm10'
            | 'no2'
            | 'so2'
            | 'co'
            | 'o3'
            | 'humidity'
          value: number | null
          unit: string
          measured_at: string
          fetched_at: string
          provider: string
          data_classification: 'station-observed' | 'modeled'
          source_metadata: Json
        }
        Insert: {
          station_id: string
          pollutant:
            | 'us_aqi'
            | 'cpcb_aqi'
            | 'pm2_5'
            | 'pm10'
            | 'no2'
            | 'so2'
            | 'co'
            | 'o3'
            | 'humidity'
          value: number | null
          unit: string
          measured_at: string
          fetched_at?: string
          provider: string
          data_classification: 'station-observed' | 'modeled'
          source_metadata?: Json
        }
        Update: {
          value?: number | null
          unit?: string
          fetched_at?: string
          source_metadata?: Json
        }
        Relationships: []
      }
      alerts: {
        Row: {
          id: string
          user_id: string
          dedup_key: string
          station_id: string | null
          location_name: string
          pollutant: string
          measured_value: number
          unit: string
          threshold_value: number
          threshold_source: string
          severity: 'Low' | 'Moderate' | 'High' | 'Critical'
          alert_type: 'model-based' | 'station-observed'
          source_name: string
          measured_at: string
          is_read: boolean
          is_dismissed: boolean
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          dedup_key: string
          station_id?: string | null
          location_name: string
          pollutant: string
          measured_value: number
          unit: string
          threshold_value: number
          threshold_source: string
          severity: 'Low' | 'Moderate' | 'High' | 'Critical'
          alert_type: 'model-based' | 'station-observed'
          source_name: string
          measured_at: string
          is_read?: boolean
          is_dismissed?: boolean
        }
        Update: {
          is_read?: boolean
          is_dismissed?: boolean
          updated_at?: string
        }
        Relationships: []
      }
      alert_thresholds: {
        Row: {
          id: string
          user_id: string
          pollutant_id:
            | 'us-aqi'
            | 'pm25'
            | 'pm10'
            | 'no2'
            | 'so2'
            | 'co'
            | 'o3'
          unit: string
          low_value: number
          moderate_value: number
          high_value: number
          critical_value: number
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          pollutant_id:
            | 'us-aqi'
            | 'pm25'
            | 'pm10'
            | 'no2'
            | 'so2'
            | 'co'
            | 'o3'
          unit: string
          low_value: number
          moderate_value: number
          high_value: number
          critical_value: number
        }
        Update: {
          unit?: string
          low_value?: number
          moderate_value?: number
          high_value?: number
          critical_value?: number
          updated_at?: string
        }
        Relationships: []
      }
      user_preferences: {
        Row: {
          user_id: string
          default_regions: string[]
          default_history_range: '24h' | '7d' | '30d'
          notifications_enabled: boolean
          settings_json: Json
          created_at: string
          updated_at: string
        }
        Insert: {
          user_id: string
          default_regions?: string[]
          default_history_range?: '24h' | '7d' | '30d'
          notifications_enabled?: boolean
          settings_json?: Json
        }
        Update: {
          default_regions?: string[]
          default_history_range?: '24h' | '7d' | '30d'
          notifications_enabled?: boolean
          settings_json?: Json
          updated_at?: string
        }
        Relationships: []
      }
    }
    Views: Record<string, never>
    Functions: Record<string, never>
    Enums: Record<string, never>
    CompositeTypes: Record<string, never>
  }
}
