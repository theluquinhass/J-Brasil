// Tipos do banco, escritos à mão a partir de supabase/migrations.
// Quando o projeto Supabase existir, dá para gerar automaticamente com:
//   npx supabase gen types typescript --project-id <id> > src/lib/database.types.ts

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

type Table<Row, Insert, Update = Partial<Insert>> = {
  Row: Row
  Insert: Insert
  Update: Update
  Relationships: []
}

export type AttendantRow = {
  id: string
  display_name: string
  photo_path: string | null
  active: boolean
  created_at: string
  updated_at: string
}

export type CustomerRow = {
  id: string
  name: string
  phone_e164: string
  marketing_consent: boolean
  consent_at: string | null
  consent_text_version: string | null
  exported_at: string | null
  opted_out_at: string | null
  created_at: string
  updated_at: string
}

export type FeedbackRow = {
  id: string
  customer_id: string
  attendant_id: string
  rating: number
  message: string | null
  is_read: boolean
  ip_hash: string | null
  created_at: string
}

export type SettingsRow = {
  id: number
  station_name: string
  address: string
  opening_hours: Json | null
  whatsapp_number: string | null
  fuels: Json
  services: Json
  updated_at: string
}

export type AdminRow = { user_id: string; email: string; created_at: string }

export type Database = {
  public: {
    Tables: {
      attendants: Table<
        AttendantRow,
        { id?: string; display_name: string; photo_path?: string | null; active?: boolean }
      >
      customers: Table<
        CustomerRow,
        {
          id?: string
          name: string
          phone_e164: string
          marketing_consent?: boolean
          consent_at?: string | null
          consent_text_version?: string | null
          exported_at?: string | null
          opted_out_at?: string | null
        }
      >
      feedbacks: Table<
        FeedbackRow,
        {
          id?: string
          customer_id: string
          attendant_id: string
          rating: number
          message?: string | null
          is_read?: boolean
          ip_hash?: string | null
        }
      >
      settings: Table<
        SettingsRow,
        {
          id?: number
          station_name: string
          address: string
          opening_hours?: Json | null
          whatsapp_number?: string | null
          fuels?: Json
          services?: Json
        }
      >
      admins: Table<AdminRow, { user_id: string; email: string }>
    }
    Views: Record<string, never>
    Functions: {
      submit_feedback: {
        Args: {
          p_name: string
          p_phone_e164: string
          p_consent: boolean
          p_consent_version: string | null
          p_attendant_id: string
          p_rating: number
          p_message: string | null
          p_ip_hash: string | null
          p_limit_per_phone?: number
          p_limit_per_ip?: number
        }
        Returns: Json
      }
    }
    Enums: Record<string, never>
    CompositeTypes: Record<string, never>
  }
}
