// Tipos do banco, escritos à mão a partir de supabase/migrations.
// Quando o projeto Supabase existir, dá para gerar automaticamente com:
//   npx supabase gen types typescript --project-id <id> > src/lib/database.types.ts

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

type Relationship = {
  foreignKeyName: string
  columns: string[]
  isOneToOne: boolean
  referencedRelation: string
  referencedColumns: string[]
}

type Table<Row, Insert, Update = Partial<Insert>, Relationships extends Relationship[] = []> = {
  Row: Row
  Insert: Insert
  Update: Update
  Relationships: Relationships
}

export type AttendantRow = {
  id: string
  display_name: string
  photo_path: string | null
  active: boolean
  image_consent_at: string | null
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
  privacy_email: string | null
  phones: Json
  updated_at: string
}

export type PrivacyRequestRow = {
  id: string
  name: string
  phone_e164: string
  kind: 'delete' | 'optout'
  message: string | null
  ip_hash: string | null
  status: 'pending' | 'done'
  handled_at: string | null
  created_at: string
}

export type ConsentTextRow = { version: string; text: string; created_at: string }

export type AdminRow = { user_id: string; email: string; created_at: string }

export type Database = {
  public: {
    Tables: {
      attendants: Table<
        AttendantRow,
        { id?: string; display_name: string; photo_path?: string | null; active?: boolean; image_consent_at?: string | null }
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
        },
        Partial<{
          customer_id: string
          attendant_id: string
          rating: number
          message: string | null
          is_read: boolean
          ip_hash: string | null
        }>,
        [
          {
            foreignKeyName: 'feedbacks_customer_id_fkey'
            columns: ['customer_id']
            isOneToOne: false
            referencedRelation: 'customers'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'feedbacks_attendant_id_fkey'
            columns: ['attendant_id']
            isOneToOne: false
            referencedRelation: 'attendants'
            referencedColumns: ['id']
          },
        ]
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
          privacy_email?: string | null
          phones?: Json
        }
      >
      privacy_requests: Table<
        PrivacyRequestRow,
        {
          id?: string
          name: string
          phone_e164: string
          kind: 'delete' | 'optout'
          message?: string | null
          ip_hash?: string | null
          status?: 'pending' | 'done'
          handled_at?: string | null
        }
      >
      consent_texts: Table<ConsentTextRow, { version: string; text: string }>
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
      submit_privacy_request: {
        Args: {
          p_name: string
          p_phone_e164: string
          p_kind: string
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
