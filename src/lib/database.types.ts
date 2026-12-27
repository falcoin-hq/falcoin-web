
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "market": {
          Tables: {
            "fx_daily": {
                  Row: {
                    "currency_id": number,"day": string,"usd_value": number
                  }
                  ComputedFields: never
                  Insert: {
                    "currency_id": number,"day": string,"usd_value": number
                  }
                  Update: {
                    "currency_id"?: number,"day"?: string,"usd_value"?: number
                  }
                  Relationships: [
                    
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "apply_fx_rates":
{ Args: { "rates": Json }; Returns: Json
                           },
"call_edge_function":
{ Args: { "body"?: Json,"function_name": string,"timeout_ms"?: number }; Returns: number
                           },
"fx_fetch_from":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"usd_value_at":
{ Args: { "at": string,"currency_id": number }; Returns: number
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"public": {
          Tables: {
            "audit_log": {
                  Row: {
                    "action": string,"actor_id": string,"created_at": string,"details": NonNullable<Json>,"id": number,"target_id": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "action": string,"actor_id": string,"created_at"?: string,"details"?: NonNullable<Json>,"id"?: never,"target_id"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "action"?: string,"actor_id"?: string,"created_at"?: string,"details"?: NonNullable<Json>,"id"?: never,"target_id"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"currencies": {
                  Row: {
                    "cmc_id": number | null,"cmc_rank": number | null,"created_at": string,"decimals": number,"delisted_at": string | null,"id": number,"key": string,"kind": string,"listed_at": string | null,"name": string,"symbol": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "cmc_id"?: number | null,"cmc_rank"?: number | null,"created_at"?: string,"decimals": number,"delisted_at"?: string | null,"id"?: never,"key": string,"kind": string,"listed_at"?: string | null,"name": string,"symbol": string,"updated_at"?: string
                  }
                  Update: {
                    "cmc_id"?: number | null,"cmc_rank"?: number | null,"created_at"?: string,"decimals"?: number,"delisted_at"?: string | null,"id"?: never,"key"?: string,"kind"?: string,"listed_at"?: string | null,"name"?: string,"symbol"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"currency_quotes": {
                  Row: {
                    "change_24h_pct": number | null,"change_30d_pct": number | null,"change_7d_pct": number | null,"created_at": string,"currency_id": number,"fetched_at": string,"market_cap_usd": number | null,"source_updated_at": string | null,"updated_at": string,"usd_value": number,"volume_24h_usd": number | null
                  }
                  ComputedFields: never
                  Insert: {
                    "change_24h_pct"?: number | null,"change_30d_pct"?: number | null,"change_7d_pct"?: number | null,"created_at"?: string,"currency_id": number,"fetched_at"?: string,"market_cap_usd"?: number | null,"source_updated_at"?: string | null,"updated_at"?: string,"usd_value": number,"volume_24h_usd"?: number | null
                  }
                  Update: {
                    "change_24h_pct"?: number | null,"change_30d_pct"?: number | null,"change_7d_pct"?: number | null,"created_at"?: string,"currency_id"?: number,"fetched_at"?: string,"market_cap_usd"?: number | null,"source_updated_at"?: string | null,"updated_at"?: string,"usd_value"?: number,"volume_24h_usd"?: number | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "currency_quotes_currency_id_fkey"
      columns: ["currency_id"]
isOneToOne: true
      referencedRelation: "currencies"
      referencedColumns: ["id"]
    }
                  ]
                },"exchanges": {
                  Row: {
                    "code": string,"created_at": string,"name": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "code": string,"created_at"?: string,"name": string,"updated_at"?: string
                  }
                  Update: {
                    "code"?: string,"created_at"?: string,"name"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"networks": {
                  Row: {
                    "code": string,"created_at": string,"name": string,"native_currency_id": number,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "code": string,"created_at"?: string,"name": string,"native_currency_id": number,"updated_at"?: string
                  }
                  Update: {
                    "code"?: string,"created_at"?: string,"name"?: string,"native_currency_id"?: number,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "networks_native_currency_id_fkey"
      columns: ["native_currency_id"]
isOneToOne: false
      referencedRelation: "currencies"
      referencedColumns: ["id"]
    }
                  ]
                },"profiles": {
                  Row: {
                    "auth_providers": (string)[],"base_currency_id": number,"base_currency_kind": string | null,"blocked_at": string | null,"created_at": string,"email": string,"email_confirmed_at": string | null,"id": string,"last_browser": string | null,"last_country": string | null,"last_device_type": string | null,"last_ip": unknown,"last_os": string | null,"last_seen_at": string | null,"last_user_agent": string | null,"mfa_enabled": boolean,"mfa_prompted_at": string | null,"role": string,"updated_at": string,"username": string
                  }
                  ComputedFields: never
                  Insert: {
                    "auth_providers"?: (string)[],"base_currency_id"?: number,"base_currency_kind"?: never,"blocked_at"?: string | null,"created_at"?: string,"email"?: string,"email_confirmed_at"?: string | null,"id": string,"last_browser"?: never,"last_country"?: string | null,"last_device_type"?: never,"last_ip"?: unknown,"last_os"?: never,"last_seen_at"?: string | null,"last_user_agent"?: string | null,"mfa_enabled"?: boolean,"mfa_prompted_at"?: string | null,"role"?: string,"updated_at"?: string,"username": string
                  }
                  Update: {
                    "auth_providers"?: (string)[],"base_currency_id"?: number,"base_currency_kind"?: never,"blocked_at"?: string | null,"created_at"?: string,"email"?: string,"email_confirmed_at"?: string | null,"id"?: string,"last_browser"?: never,"last_country"?: string | null,"last_device_type"?: never,"last_ip"?: unknown,"last_os"?: never,"last_seen_at"?: string | null,"last_user_agent"?: string | null,"mfa_enabled"?: boolean,"mfa_prompted_at"?: string | null,"role"?: string,"updated_at"?: string,"username"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "profiles_base_currency_fkey"
      columns: ["base_currency_id","base_currency_kind"]
isOneToOne: false
      referencedRelation: "currencies"
      referencedColumns: ["id","kind"]
    }
                  ]
                },"transaction_types": {
                  Row: {
                    "code": string,"created_at": string,"description": string,"flow": string,"label": string,"sort_order": number,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "code": string,"created_at"?: string,"description": string,"flow": string,"label": string,"sort_order": number,"updated_at"?: string
                  }
                  Update: {
                    "code"?: string,"created_at"?: string,"description"?: string,"flow"?: string,"label"?: string,"sort_order"?: number,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "browser_of":
{ Args: { "user_agent": string }; Returns: string
                           },
"default_base_currency":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"device_type_of":
{ Args: { "user_agent": string }; Returns: string
                           },
"discard_fresh_member":
{ Args: { "account_id": string,"fresh_for": string }; Returns: boolean
                           },
"email_is_confirmed":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"generate_unique_username":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"generate_username":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"identity_claims_only":
{ Args: { "claims": Json }; Returns: Json
                           },
"is_owner":
{ Args: { "owner_id": string }; Returns: boolean
                           },
"list_audit_log":
{ Args: { "action_name": string,"actor": string,"page_limit": number,"page_offset": number }; Returns: Json
                           },
"list_users":
{ Args: { "ascending": boolean,"page_limit": number,"page_offset": number,"search": string,"sort_column": string }; Returns: Json
                           },
"mfa_is_satisfied":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"operating_system_of":
{ Args: { "user_agent": string }; Returns: string
                           },
"session_is_trusted":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"statistics_breakdown":
{ Args: { "column_name": string }; Returns: Json
                           },
"user_statistics":
{ Args: Record<PropertyKey, never>; Returns: Json
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
      Row: infer R
    }
    ? R
    : never
  : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Insert: infer I
    }
    ? I
    : never
  : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Update: infer U
    }
    ? U
    : never
  : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
  ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
  : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "market": {
          Enums: {
            
          }
        },"public": {
          Enums: {
            
          }
        }
} as const
