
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
            "accounts": {
                  Row: {
                    "created_at": string,"exchange_code": string | null,"id": string,"name": string,"network_code": string | null,"source": string | null,"type": string,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"exchange_code"?: string | null,"id"?: string,"name": string,"network_code"?: string | null,"source"?: string | null,"type": string,"updated_at"?: string,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"exchange_code"?: string | null,"id"?: string,"name"?: string,"network_code"?: string | null,"source"?: string | null,"type"?: string,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "accounts_exchange_code_fkey"
      columns: ["exchange_code"]
isOneToOne: false
      referencedRelation: "exchanges"
      referencedColumns: ["code"]
    },{
      foreignKeyName: "accounts_network_code_fkey"
      columns: ["network_code"]
isOneToOne: false
      referencedRelation: "networks"
      referencedColumns: ["code"]
    }
                  ]
                },"addresses": {
                  Row: {
                    "account_id": string,"address": string,"created_at": string,"id": string,"label": string | null,"network_code": string,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "account_id": string,"address": string,"created_at"?: string,"id"?: string,"label"?: string | null,"network_code": string,"updated_at"?: string,"user_id": string
                  }
                  Update: {
                    "account_id"?: string,"address"?: string,"created_at"?: string,"id"?: string,"label"?: string | null,"network_code"?: string,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "addresses_account_id_user_id_fkey"
      columns: ["account_id","user_id"]
isOneToOne: false
      referencedRelation: "accounts"
      referencedColumns: ["id","user_id"]
    },{
      foreignKeyName: "addresses_network_code_fkey"
      columns: ["network_code"]
isOneToOne: false
      referencedRelation: "networks"
      referencedColumns: ["code"]
    }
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
                },"holdings": {
                  Row: {
                    "account_id": string,"amount": number,"created_at": string,"currency_id": number,"id": string,"is_liquid": boolean,"name": string | null,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "account_id": string,"amount": number,"created_at"?: string,"currency_id": number,"id"?: string,"is_liquid"?: boolean,"name"?: string | null,"updated_at"?: string,"user_id": string
                  }
                  Update: {
                    "account_id"?: string,"amount"?: number,"created_at"?: string,"currency_id"?: number,"id"?: string,"is_liquid"?: boolean,"name"?: string | null,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "holdings_account_id_user_id_fkey"
      columns: ["account_id","user_id"]
isOneToOne: false
      referencedRelation: "accounts"
      referencedColumns: ["id","user_id"]
    },{
      foreignKeyName: "holdings_currency_id_fkey"
      columns: ["currency_id"]
isOneToOne: false
      referencedRelation: "currencies"
      referencedColumns: ["id"]
    }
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
                },"transactions": {
                  Row: {
                    "account_id": string,"counterparty_account_id": string | null,"created_at": string,"external_id": string | null,"fee_amount": number | null,"fee_currency_id": number | null,"from_address": string | null,"id": string,"network_code": string | null,"note": string | null,"occurred_at": string,"received_amount": number | null,"received_currency_id": number | null,"sent_amount": number | null,"sent_currency_id": number | null,"to_address": string | null,"tx_hash": string | null,"type_code": string,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "account_id": string,"counterparty_account_id"?: string | null,"created_at"?: string,"external_id"?: string | null,"fee_amount"?: number | null,"fee_currency_id"?: number | null,"from_address"?: string | null,"id"?: string,"network_code"?: string | null,"note"?: string | null,"occurred_at": string,"received_amount"?: number | null,"received_currency_id"?: number | null,"sent_amount"?: number | null,"sent_currency_id"?: number | null,"to_address"?: string | null,"tx_hash"?: string | null,"type_code"?: string,"updated_at"?: string,"user_id": string
                  }
                  Update: {
                    "account_id"?: string,"counterparty_account_id"?: string | null,"created_at"?: string,"external_id"?: string | null,"fee_amount"?: number | null,"fee_currency_id"?: number | null,"from_address"?: string | null,"id"?: string,"network_code"?: string | null,"note"?: string | null,"occurred_at"?: string,"received_amount"?: number | null,"received_currency_id"?: number | null,"sent_amount"?: number | null,"sent_currency_id"?: number | null,"to_address"?: string | null,"tx_hash"?: string | null,"type_code"?: string,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "transactions_account_id_user_id_fkey"
      columns: ["account_id","user_id"]
isOneToOne: false
      referencedRelation: "accounts"
      referencedColumns: ["id","user_id"]
    },{
      foreignKeyName: "transactions_counterparty_account_id_user_id_fkey"
      columns: ["counterparty_account_id","user_id"]
isOneToOne: false
      referencedRelation: "accounts"
      referencedColumns: ["id","user_id"]
    },{
      foreignKeyName: "transactions_fee_currency_id_fkey"
      columns: ["fee_currency_id"]
isOneToOne: false
      referencedRelation: "currencies"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "transactions_network_code_fkey"
      columns: ["network_code"]
isOneToOne: false
      referencedRelation: "networks"
      referencedColumns: ["code"]
    },{
      foreignKeyName: "transactions_received_currency_id_fkey"
      columns: ["received_currency_id"]
isOneToOne: false
      referencedRelation: "currencies"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "transactions_sent_currency_id_fkey"
      columns: ["sent_currency_id"]
isOneToOne: false
      referencedRelation: "currencies"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "transactions_type_code_fkey"
      columns: ["type_code"]
isOneToOne: false
      referencedRelation: "transaction_types"
      referencedColumns: ["code"]
    }
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "account_is_synchronised":
{ Args: { "account_source": string,"account_type": string }; Returns: boolean
                           },
"address_is_valid":
{ Args: { "address": string,"network": string }; Returns: boolean
                           },
"browser_of":
{ Args: { "user_agent": string }; Returns: string
                           },
"can_access_finances":
{ Args: { "owner_id": string }; Returns: boolean
                           },
"can_access_row":
{ Args: { "owner_id": string }; Returns: boolean
                           },
"can_manage_accounts":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"can_write_row":
{ Args: { "owner_id": string }; Returns: boolean
                           },
"current_app_role":
{ Args: Record<PropertyKey, never>; Returns: string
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
"has_role_at_least":
{ Args: { "required": string }; Returns: boolean
                           },
"identity_claims_only":
{ Args: { "claims": Json }; Returns: Json
                           },
"is_owner":
{ Args: { "owner_id": string }; Returns: boolean
                           },
"mfa_is_satisfied":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"operating_system_of":
{ Args: { "user_agent": string }; Returns: string
                           },
"owner_is_superadmin":
{ Args: { "owner_id": string }; Returns: boolean
                           },
"role_of":
{ Args: { "owner_id": string }; Returns: string
                           },
"role_rank":
{ Args: { "role_name": string }; Returns: number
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
