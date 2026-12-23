/**
 * Supabase database types — GENERATED from supabase/migrations. Do not edit by hand.
 *
 * Regenerate after changing a migration:
 *   supabase gen types typescript --local > packages/sodia-core/src/database.types.ts
 *
 * Row aliases and explicit column selectors live in ./db.ts.
 */

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.18";
  };
  public: {
    Tables: {
      access_scans: {
        Row: {
          avatar: string | null;
          created_at: string | null;
          facility_id: string | null;
          id: string;
          member_name: string;
          pass_id: string | null;
          reason: string | null;
          scanned_by: string | null;
          status: Database["public"]["Enums"]["scan_status"];
          totp_window: number | null;
          user_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          avatar?: string | null;
          created_at?: string | null;
          facility_id?: string | null;
          id?: string;
          member_name: string;
          pass_id?: string | null;
          reason?: string | null;
          scanned_by?: string | null;
          status: Database["public"]["Enums"]["scan_status"];
          totp_window?: number | null;
          user_id?: string | null;
        };
        Update: {
          avatar?: string | null;
          created_at?: string | null;
          facility_id?: string | null;
          id?: string;
          member_name?: string;
          pass_id?: string | null;
          reason?: string | null;
          scanned_by?: string | null;
          status?: Database["public"]["Enums"]["scan_status"];
          totp_window?: number | null;
          user_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "access_scans_facility_id_fkey";
            columns: ["facility_id"];
            isOneToOne: false;
            referencedRelation: "facilities";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "access_scans_pass_id_fkey";
            columns: ["pass_id"];
            isOneToOne: false;
            referencedRelation: "passes";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "access_scans_scanned_by_fkey";
            columns: ["scanned_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "access_scans_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      ai_usage_daily: {
        Row: {
          feature: string;
          request_count: number;
          usage_date: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          feature: string;
          request_count?: number;
          usage_date?: string;
          user_id: string;
        };
        Update: {
          feature?: string;
          request_count?: number;
          usage_date?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "ai_usage_daily_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      automation_sends: {
        Row: {
          facility_id: string;
          kind: string;
          sent_at: string;
          subject_key: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          facility_id: string;
          kind: string;
          sent_at?: string;
          subject_key: string;
          user_id: string;
        };
        Update: {
          facility_id?: string;
          kind?: string;
          sent_at?: string;
          subject_key?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "automation_sends_facility_id_fkey";
            columns: ["facility_id"];
            isOneToOne: false;
            referencedRelation: "facilities";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "automation_sends_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      business_follows: {
        Row: {
          created_at: string;
          facility_id: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          facility_id: string;
          user_id?: string;
        };
        Update: {
          created_at?: string;
          facility_id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "business_follows_facility_id_fkey";
            columns: ["facility_id"];
            isOneToOne: false;
            referencedRelation: "facilities";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "business_follows_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      business_posts: {
        Row: {
          author_id: string | null;
          body: string;
          created_at: string;
          event_id: string | null;
          facility_id: string;
          id: string;
          product_id: string | null;
          publish_at: string;
          status: Database["public"]["Enums"]["business_post_status"];
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          author_id?: string | null;
          body: string;
          created_at?: string;
          event_id?: string | null;
          facility_id: string;
          id?: string;
          product_id?: string | null;
          publish_at?: string;
          status?: Database["public"]["Enums"]["business_post_status"];
          updated_at?: string;
        };
        Update: {
          author_id?: string | null;
          body?: string;
          created_at?: string;
          event_id?: string | null;
          facility_id?: string;
          id?: string;
          product_id?: string | null;
          publish_at?: string;
          status?: Database["public"]["Enums"]["business_post_status"];
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "business_posts_author_id_fkey";
            columns: ["author_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "business_posts_event_id_fkey";
            columns: ["event_id"];
            isOneToOne: false;
            referencedRelation: "events";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "business_posts_facility_id_fkey";
            columns: ["facility_id"];
            isOneToOne: false;
            referencedRelation: "facilities";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "business_posts_product_id_fkey";
            columns: ["product_id"];
            isOneToOne: false;
            referencedRelation: "facility_products";
            referencedColumns: ["id"];
          },
        ];
      };
      challenge_entries: {
        Row: {
          challenge_id: string | null;
          created_at: string | null;
          id: string;
          proof_video: string | null;
          status: string | null;
          user_id: string | null;
          user_name: string;
          value: number;
        };
        ComputedFields: never;
        Insert: {
          challenge_id?: string | null;
          created_at?: string | null;
          id?: string;
          proof_video?: string | null;
          status?: string | null;
          user_id?: string | null;
          user_name: string;
          value: number;
        };
        Update: {
          challenge_id?: string | null;
          created_at?: string | null;
          id?: string;
          proof_video?: string | null;
          status?: string | null;
          user_id?: string | null;
          user_name?: string;
          value?: number;
        };
        Relationships: [
          {
            foreignKeyName: "challenge_entries_challenge_id_fkey";
            columns: ["challenge_id"];
            isOneToOne: false;
            referencedRelation: "pr_challenges";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "challenge_entries_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      class_bookings: {
        Row: {
          attended_at: string | null;
          booked_name: string;
          contact_id: string | null;
          created_at: string;
          facility_id: string;
          id: string;
          session_id: string;
          status: string;
          user_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          attended_at?: string | null;
          booked_name: string;
          contact_id?: string | null;
          created_at?: string;
          facility_id: string;
          id?: string;
          session_id: string;
          status?: string;
          user_id?: string | null;
        };
        Update: {
          attended_at?: string | null;
          booked_name?: string;
          contact_id?: string | null;
          created_at?: string;
          facility_id?: string;
          id?: string;
          session_id?: string;
          status?: string;
          user_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "class_bookings_contact_id_fkey";
            columns: ["contact_id"];
            isOneToOne: false;
            referencedRelation: "facility_imported_members";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "class_bookings_facility_id_fkey";
            columns: ["facility_id"];
            isOneToOne: false;
            referencedRelation: "facilities";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "class_bookings_session_id_fkey";
            columns: ["session_id"];
            isOneToOne: false;
            referencedRelation: "class_sessions";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "class_bookings_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      class_sessions: {
        Row: {
          capacity: number;
          created_at: string;
          created_by: string | null;
          ends_at: string;
          facility_id: string;
          id: string;
          instructor: string | null;
          price_php: number | null;
          starts_at: string;
          status: string;
          title: string;
        };
        ComputedFields: never;
        Insert: {
          capacity: number;
          created_at?: string;
          created_by?: string | null;
          ends_at: string;
          facility_id: string;
          id?: string;
          instructor?: string | null;
          price_php?: number | null;
          starts_at: string;
          status?: string;
          title: string;
        };
        Update: {
          capacity?: number;
          created_at?: string;
          created_by?: string | null;
          ends_at?: string;
          facility_id?: string;
          id?: string;
          instructor?: string | null;
          price_php?: number | null;
          starts_at?: string;
          status?: string;
          title?: string;
        };
        Relationships: [
          {
            foreignKeyName: "class_sessions_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "class_sessions_facility_id_fkey";
            columns: ["facility_id"];
            isOneToOne: false;
            referencedRelation: "facilities";
            referencedColumns: ["id"];
          },
        ];
      };
      coach_clients: {
        Row: {
          client_id: string;
          coach_id: string;
          created_at: string | null;
          facility_id: string | null;
          invited_by: string | null;
          status: Database["public"]["Enums"]["membership_status"];
          updated_at: string | null;
        };
        ComputedFields: never;
        Insert: {
          client_id: string;
          coach_id: string;
          created_at?: string | null;
          facility_id?: string | null;
          invited_by?: string | null;
          status?: Database["public"]["Enums"]["membership_status"];
          updated_at?: string | null;
        };
        Update: {
          client_id?: string;
          coach_id?: string;
          created_at?: string | null;
          facility_id?: string | null;
          invited_by?: string | null;
          status?: Database["public"]["Enums"]["membership_status"];
          updated_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "coach_clients_client_id_fkey";
            columns: ["client_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "coach_clients_coach_id_fkey";
            columns: ["coach_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "coach_clients_facility_id_fkey";
            columns: ["facility_id"];
            isOneToOne: false;
            referencedRelation: "facilities";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "coach_clients_invited_by_fkey";
            columns: ["invited_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      coach_packs: {
        Row: {
          client_id: string | null;
          contact_id: string | null;
          coach_id: string;
          created_at: string;
          facility_id: string | null;
          id: string;
          name: string;
          price_php: number | null;
          sessions_total: number;
        };
        ComputedFields: never;
        Insert: {
          client_id?: string | null;
          contact_id?: string | null;
          coach_id?: string;
          created_at?: string;
          facility_id?: string | null;
          id?: string;
          name: string;
          price_php?: number | null;
          sessions_total: number;
        };
        Update: {
          client_id?: string | null;
          contact_id?: string | null;
          coach_id?: string;
          created_at?: string;
          facility_id?: string | null;
          id?: string;
          name?: string;
          price_php?: number | null;
          sessions_total?: number;
        };
        Relationships: [
          {
            foreignKeyName: "coach_packs_client_id_fkey";
            columns: ["client_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "coach_packs_coach_id_fkey";
            columns: ["coach_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "coach_packs_facility_id_fkey";
            columns: ["facility_id"];
            isOneToOne: false;
            referencedRelation: "facilities";
            referencedColumns: ["id"];
          },
        ];
      };
      coach_plans: {
        Row: {
          client_id: string;
          coach_id: string;
          created_at: string;
          days: NonNullable<Json>;
          ended_at: string | null;
          id: string;
          title: string;
        };
        ComputedFields: never;
        Insert: {
          client_id: string;
          coach_id?: string;
          created_at?: string;
          days: NonNullable<Json>;
          ended_at?: string | null;
          id?: string;
          title: string;
        };
        Update: {
          client_id?: string;
          coach_id?: string;
          created_at?: string;
          days?: NonNullable<Json>;
          ended_at?: string | null;
          id?: string;
          title?: string;
        };
        Relationships: [
          {
            foreignKeyName: "coach_plans_client_id_fkey";
            columns: ["client_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "coach_plans_coach_id_fkey";
            columns: ["coach_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      coach_sessions: {
        Row: {
          created_at: string;
          held_at: string;
          id: string;
          note: string | null;
          pack_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          held_at?: string;
          id?: string;
          note?: string | null;
          pack_id: string;
        };
        Update: {
          created_at?: string;
          held_at?: string;
          id?: string;
          note?: string | null;
          pack_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "coach_sessions_pack_id_fkey";
            columns: ["pack_id"];
            isOneToOne: false;
            referencedRelation: "coach_packs";
            referencedColumns: ["id"];
          },
        ];
      };
      content_reports: {
        Row: {
          created_at: string;
          details: string | null;
          handled_at: string | null;
          handled_by: string | null;
          id: number;
          reason: string;
          reporter_id: string | null;
          snapshot: string | null;
          snapshot_media: string | null;
          status: Database["public"]["Enums"]["problem_report_status"];
          taken_down_at: string | null;
          target_id: string;
          target_kind: string;
          target_user_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          details?: string | null;
          handled_at?: string | null;
          handled_by?: string | null;
          id?: never;
          reason: string;
          reporter_id?: string | null;
          snapshot?: string | null;
          snapshot_media?: string | null;
          status?: Database["public"]["Enums"]["problem_report_status"];
          taken_down_at?: string | null;
          target_id: string;
          target_kind: string;
          target_user_id?: string | null;
        };
        Update: {
          created_at?: string;
          details?: string | null;
          handled_at?: string | null;
          handled_by?: string | null;
          id?: never;
          reason?: string;
          reporter_id?: string | null;
          snapshot?: string | null;
          snapshot_media?: string | null;
          status?: Database["public"]["Enums"]["problem_report_status"];
          taken_down_at?: string | null;
          target_id?: string;
          target_kind?: string;
          target_user_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "content_reports_handled_by_fkey";
            columns: ["handled_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "content_reports_reporter_id_fkey";
            columns: ["reporter_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "content_reports_target_user_id_fkey";
            columns: ["target_user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      conversation_participants: {
        Row: {
          conversation_id: string;
          joined_at: string | null;
          last_read_at: string | null;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          conversation_id: string;
          joined_at?: string | null;
          last_read_at?: string | null;
          user_id: string;
        };
        Update: {
          conversation_id?: string;
          joined_at?: string | null;
          last_read_at?: string | null;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "conversation_participants_conversation_id_fkey";
            columns: ["conversation_id"];
            isOneToOne: false;
            referencedRelation: "conversations";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "conversation_participants_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      conversations: {
        Row: {
          athlete_id: string | null;
          created_at: string | null;
          created_by: string | null;
          disappear_after_seconds: number | null;
          facility_id: string | null;
          id: string;
          kind: Database["public"]["Enums"]["conversation_kind"];
          last_message_at: string | null;
          title: string | null;
        };
        ComputedFields: never;
        Insert: {
          athlete_id?: string | null;
          created_at?: string | null;
          created_by?: string | null;
          disappear_after_seconds?: number | null;
          facility_id?: string | null;
          id?: string;
          kind: Database["public"]["Enums"]["conversation_kind"];
          last_message_at?: string | null;
          title?: string | null;
        };
        Update: {
          athlete_id?: string | null;
          created_at?: string | null;
          created_by?: string | null;
          disappear_after_seconds?: number | null;
          facility_id?: string | null;
          id?: string;
          kind?: Database["public"]["Enums"]["conversation_kind"];
          last_message_at?: string | null;
          title?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "conversations_athlete_id_fkey";
            columns: ["athlete_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "conversations_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "conversations_facility_id_fkey";
            columns: ["facility_id"];
            isOneToOne: false;
            referencedRelation: "facilities";
            referencedColumns: ["id"];
          },
        ];
      };
      crm_broadcasts: {
        Row: {
          audience: string;
          badge_text: string | null;
          body: string;
          created_at: string | null;
          created_by: string;
          facility_id: string;
          id: string;
          promo_code: string | null;
          recipient_count: number;
          segment_id: string | null;
          suite_mode: string;
          target_user_id: string | null;
          title: string;
        };
        ComputedFields: never;
        Insert: {
          audience: string;
          badge_text?: string | null;
          body: string;
          created_at?: string | null;
          created_by: string;
          facility_id: string;
          id?: string;
          promo_code?: string | null;
          recipient_count?: number;
          segment_id?: string | null;
          suite_mode: string;
          target_user_id?: string | null;
          title: string;
        };
        Update: {
          audience?: string;
          badge_text?: string | null;
          body?: string;
          created_at?: string | null;
          created_by?: string;
          facility_id?: string;
          id?: string;
          promo_code?: string | null;
          recipient_count?: number;
          segment_id?: string | null;
          suite_mode?: string;
          target_user_id?: string | null;
          title?: string;
        };
        Relationships: [
          {
            foreignKeyName: "crm_broadcasts_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "crm_broadcasts_facility_id_fkey";
            columns: ["facility_id"];
            isOneToOne: false;
            referencedRelation: "facilities";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "crm_broadcasts_segment_id_fkey";
            columns: ["segment_id"];
            isOneToOne: false;
            referencedRelation: "facility_segments";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "crm_broadcasts_target_user_id_fkey";
            columns: ["target_user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      desk_payments: {
        Row: {
          amount_php: number;
          created_at: string;
          facility_id: string;
          id: string;
          kind: string;
          method: string;
          note: string | null;
          payer_name: string | null;
          ref_id: string | null;
          reverses: string | null;
          shift_id: string | null;
          taken_by: string | null;
          user_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          amount_php: number;
          created_at?: string;
          facility_id: string;
          id?: string;
          kind: string;
          method: string;
          note?: string | null;
          payer_name?: string | null;
          ref_id?: string | null;
          reverses?: string | null;
          shift_id?: string | null;
          taken_by?: string | null;
          user_id?: string | null;
        };
        Update: {
          amount_php?: number;
          created_at?: string;
          facility_id?: string;
          id?: string;
          kind?: string;
          method?: string;
          note?: string | null;
          payer_name?: string | null;
          ref_id?: string | null;
          reverses?: string | null;
          shift_id?: string | null;
          taken_by?: string | null;
          user_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "desk_payments_facility_id_fkey";
            columns: ["facility_id"];
            isOneToOne: false;
            referencedRelation: "facilities";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "desk_payments_reverses_fkey";
            columns: ["reverses"];
            isOneToOne: true;
            referencedRelation: "desk_payments";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "desk_payments_shift_id_fkey";
            columns: ["shift_id"];
            isOneToOne: false;
            referencedRelation: "desk_shifts";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "desk_payments_taken_by_fkey";
            columns: ["taken_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "desk_payments_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      desk_shifts: {
        Row: {
          closed_at: string | null;
          counted_cash: number | null;
          expected_cash: number | null;
          facility_id: string;
          id: string;
          note: string | null;
          opened_at: string;
          opened_by: string;
          opening_float: number;
        };
        ComputedFields: never;
        Insert: {
          closed_at?: string | null;
          counted_cash?: number | null;
          expected_cash?: number | null;
          facility_id: string;
          id?: string;
          note?: string | null;
          opened_at?: string;
          opened_by?: string;
          opening_float: number;
        };
        Update: {
          closed_at?: string | null;
          counted_cash?: number | null;
          expected_cash?: number | null;
          facility_id?: string;
          id?: string;
          note?: string | null;
          opened_at?: string;
          opened_by?: string;
          opening_float?: number;
        };
        Relationships: [
          {
            foreignKeyName: "desk_shifts_facility_id_fkey";
            columns: ["facility_id"];
            isOneToOne: false;
            referencedRelation: "facilities";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "desk_shifts_opened_by_fkey";
            columns: ["opened_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      event_registrations: {
        Row: {
          category: string | null;
          checked_in_at: string | null;
          checked_in_by: string | null;
          event_id: string;
          registered_at: string | null;
          status: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          category?: string | null;
          checked_in_at?: string | null;
          checked_in_by?: string | null;
          event_id: string;
          registered_at?: string | null;
          status?: string;
          user_id?: string;
        };
        Update: {
          category?: string | null;
          checked_in_at?: string | null;
          checked_in_by?: string | null;
          event_id?: string;
          registered_at?: string | null;
          status?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "event_registrations_checked_in_by_fkey";
            columns: ["checked_in_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "event_registrations_event_id_fkey";
            columns: ["event_id"];
            isOneToOne: false;
            referencedRelation: "events";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "event_registrations_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      event_walk_ins: {
        Row: {
          added_by: string | null;
          category: string | null;
          checked_in_at: string | null;
          checked_in_by: string | null;
          contact_id: string | null;
          event_id: string;
          id: string;
          name: string;
          registered_at: string;
          status: string;
        };
        ComputedFields: never;
        Insert: {
          added_by?: string | null;
          category?: string | null;
          checked_in_at?: string | null;
          checked_in_by?: string | null;
          contact_id?: string | null;
          event_id: string;
          id?: string;
          name: string;
          registered_at?: string;
          status?: string;
        };
        Update: {
          added_by?: string | null;
          category?: string | null;
          checked_in_at?: string | null;
          checked_in_by?: string | null;
          contact_id?: string | null;
          event_id?: string;
          id?: string;
          name?: string;
          registered_at?: string;
          status?: string;
        };
        Relationships: [];
      };
      events: {
        Row: {
          bracket: Json | null;
          capacity: number | null;
          categories: string[];
          created_at: string | null;
          description: string | null;
          ends_at: string | null;
          entry_fee_php: number | null;
          facility_id: string | null;
          id: string;
          organizer_id: string;
          sport: string | null;
          starts_at: string;
          status: Database["public"]["Enums"]["event_status"];
          title: string;
          updated_at: string | null;
        };
        ComputedFields: never;
        Insert: {
          bracket?: Json | null;
          capacity?: number | null;
          categories?: string[];
          created_at?: string | null;
          description?: string | null;
          ends_at?: string | null;
          entry_fee_php?: number | null;
          facility_id?: string | null;
          id?: string;
          organizer_id?: string;
          sport?: string | null;
          starts_at: string;
          status?: Database["public"]["Enums"]["event_status"];
          title: string;
          updated_at?: string | null;
        };
        Update: {
          bracket?: Json | null;
          capacity?: number | null;
          categories?: string[];
          created_at?: string | null;
          description?: string | null;
          ends_at?: string | null;
          entry_fee_php?: number | null;
          facility_id?: string | null;
          id?: string;
          organizer_id?: string;
          sport?: string | null;
          starts_at?: string;
          status?: Database["public"]["Enums"]["event_status"];
          title?: string;
          updated_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "events_facility_id_fkey";
            columns: ["facility_id"];
            isOneToOne: false;
            referencedRelation: "facilities";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "events_organizer_id_fkey";
            columns: ["organizer_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      facilities: {
        Row: {
          about: string | null;
          address: string;
          amenities: string[] | null;
          app_booking: boolean;
          business_kind: Database["public"]["Enums"]["business_kind"];
          category: string;
          challenge_title: string | null;
          closed_at: string | null;
          contact_email: string | null;
          contact_phone: string | null;
          coords: NonNullable<Json>;
          court_hourly_price: number | null;
          court_hourly_price_php: number | null;
          cover_image: string | null;
          cover_url: string | null;
          created_at: string | null;
          day_pass_price: number | null;
          day_pass_price_php: number | null;
          distance: string | null;
          free_member_count: number | null;
          has_active_challenge: boolean | null;
          hours: string | null;
          id: string;
          inside_now_count: number | null;
          is_open: boolean | null;
          lat: number | null;
          live_capacity: NonNullable<Json>;
          lng: number | null;
          location: unknown;
          logo: string | null;
          logo_url: string | null;
          max_capacity: number | null;
          membership_grace_days: number;
          monthly_sub_price: number | null;
          monthly_sub_price_php: number | null;
          name: string;
          owner_id: string | null;
          peak_end_hour: number | null;
          peak_start_hour: number | null;
          plan: Database["public"]["Enums"]["subscription_plan"];
          rating: number | null;
          registry: string;
          registry_type: Database["public"]["Enums"]["registry_type"];
          review_count: number | null;
          sells_memberships: boolean;
          sells_passes: boolean;
          slug: string | null;
          spatial_assets: Json | null;
          terms_accepted_at: string | null;
          terms_version: string | null;
          updated_at: string | null;
          website_url: string | null;
        };
        ComputedFields: never;
        Insert: {
          about?: string | null;
          address?: string;
          amenities?: string[] | null;
          app_booking?: boolean;
          business_kind: Database["public"]["Enums"]["business_kind"];
          category?: string;
          challenge_title?: string | null;
          closed_at?: string | null;
          contact_email?: string | null;
          contact_phone?: string | null;
          coords?: NonNullable<Json>;
          court_hourly_price?: number | null;
          court_hourly_price_php?: number | null;
          cover_image?: string | null;
          cover_url?: string | null;
          created_at?: string | null;
          day_pass_price?: number | null;
          day_pass_price_php?: number | null;
          distance?: string | null;
          free_member_count?: number | null;
          has_active_challenge?: boolean | null;
          hours?: string | null;
          id?: string;
          inside_now_count?: number | null;
          is_open?: boolean | null;
          lat?: number | null;
          live_capacity?: NonNullable<Json>;
          lng?: number | null;
          location?: never;
          logo?: string | null;
          logo_url?: string | null;
          max_capacity?: number | null;
          membership_grace_days?: number;
          monthly_sub_price?: number | null;
          monthly_sub_price_php?: number | null;
          name: string;
          owner_id?: string | null;
          peak_end_hour?: number | null;
          peak_start_hour?: number | null;
          plan?: Database["public"]["Enums"]["subscription_plan"];
          rating?: number | null;
          registry?: never;
          registry_type: Database["public"]["Enums"]["registry_type"];
          review_count?: number | null;
          sells_memberships?: boolean;
          sells_passes?: boolean;
          slug?: string | null;
          spatial_assets?: Json | null;
          terms_accepted_at?: string | null;
          terms_version?: string | null;
          updated_at?: string | null;
          website_url?: string | null;
        };
        Update: {
          about?: string | null;
          address?: string;
          amenities?: string[] | null;
          app_booking?: boolean;
          business_kind?: Database["public"]["Enums"]["business_kind"];
          category?: string;
          challenge_title?: string | null;
          closed_at?: string | null;
          contact_email?: string | null;
          contact_phone?: string | null;
          coords?: NonNullable<Json>;
          court_hourly_price?: number | null;
          court_hourly_price_php?: number | null;
          cover_image?: string | null;
          cover_url?: string | null;
          created_at?: string | null;
          day_pass_price?: number | null;
          day_pass_price_php?: number | null;
          distance?: string | null;
          free_member_count?: number | null;
          has_active_challenge?: boolean | null;
          hours?: string | null;
          id?: string;
          inside_now_count?: number | null;
          is_open?: boolean | null;
          lat?: number | null;
          live_capacity?: NonNullable<Json>;
          lng?: number | null;
          location?: never;
          logo?: string | null;
          logo_url?: string | null;
          max_capacity?: number | null;
          membership_grace_days?: number;
          monthly_sub_price?: number | null;
          monthly_sub_price_php?: number | null;
          name?: string;
          owner_id?: string | null;
          peak_end_hour?: number | null;
          peak_start_hour?: number | null;
          plan?: Database["public"]["Enums"]["subscription_plan"];
          rating?: number | null;
          registry?: never;
          registry_type?: Database["public"]["Enums"]["registry_type"];
          review_count?: number | null;
          sells_memberships?: boolean;
          sells_passes?: boolean;
          slug?: string | null;
          spatial_assets?: Json | null;
          terms_accepted_at?: string | null;
          terms_version?: string | null;
          updated_at?: string | null;
          website_url?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "facilities_owner_id_fkey";
            columns: ["owner_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      facility_audit_log: {
        Row: {
          action: string;
          actor_id: string;
          created_at: string;
          details: Json;
          facility_id: string;
          id: number;
          label: string | null;
          subject: string;
        };
        ComputedFields: never;
        Insert: {
          action: string;
          actor_id: string;
          created_at?: string;
          details?: Json;
          facility_id: string;
          id?: never;
          label?: string | null;
          subject: string;
        };
        Update: {
          action?: string;
          actor_id?: string;
          created_at?: string;
          details?: Json;
          facility_id?: string;
          id?: never;
          label?: string | null;
          subject?: string;
        };
        Relationships: [];
      };
      facility_automations: {
        Row: {
          body: string;
          enabled: boolean;
          facility_id: string;
          kind: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          body: string;
          enabled?: boolean;
          facility_id: string;
          kind: string;
          updated_at?: string;
        };
        Update: {
          body?: string;
          enabled?: boolean;
          facility_id?: string;
          kind?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "facility_automations_facility_id_fkey";
            columns: ["facility_id"];
            isOneToOne: false;
            referencedRelation: "facilities";
            referencedColumns: ["id"];
          },
        ];
      };
      facility_imported_members: {
        Row: {
          created_at: string;
          email: string | null;
          expires_on: string | null;
          facility_id: string;
          full_name: string;
          id: string;
          imported_by: string | null;
          linked_at: string | null;
          notes: string | null;
          phone: string | null;
          plan_name: string | null;
          source: string;
          user_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          email?: string | null;
          expires_on?: string | null;
          facility_id: string;
          full_name: string;
          id?: string;
          imported_by?: string | null;
          linked_at?: string | null;
          notes?: string | null;
          phone?: string | null;
          plan_name?: string | null;
          source?: string;
          user_id?: string | null;
        };
        Update: {
          created_at?: string;
          email?: string | null;
          expires_on?: string | null;
          facility_id?: string;
          full_name?: string;
          id?: string;
          imported_by?: string | null;
          linked_at?: string | null;
          notes?: string | null;
          phone?: string | null;
          plan_name?: string | null;
          source?: string;
          user_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "facility_imported_members_facility_id_fkey";
            columns: ["facility_id"];
            isOneToOne: false;
            referencedRelation: "facilities";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "facility_imported_members_imported_by_fkey";
            columns: ["imported_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "facility_imported_members_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      facility_memberships: {
        Row: {
          broadcasts_muted: boolean;
          facility_id: string;
          joined_at: string | null;
          source: string;
          status: Database["public"]["Enums"]["membership_status"];
          updated_at: string | null;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          broadcasts_muted?: boolean;
          facility_id: string;
          joined_at?: string | null;
          source?: string;
          status?: Database["public"]["Enums"]["membership_status"];
          updated_at?: string | null;
          user_id: string;
        };
        Update: {
          broadcasts_muted?: boolean;
          facility_id?: string;
          joined_at?: string | null;
          source?: string;
          status?: Database["public"]["Enums"]["membership_status"];
          updated_at?: string | null;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "facility_memberships_facility_id_fkey";
            columns: ["facility_id"];
            isOneToOne: false;
            referencedRelation: "facilities";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "facility_memberships_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      facility_payout_accounts: {
        Row: {
          charges_enabled: boolean;
          facility_id: string;
          is_sandbox: boolean;
          live_requested_at: string | null;
          maya_merchant_id: string | null;
          preferred_provider: Database["public"]["Enums"]["payment_provider"] | null;
          stripe_account_id: string | null;
          updated_at: string | null;
          xendit_sub_account_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          charges_enabled?: boolean;
          facility_id: string;
          is_sandbox?: boolean;
          live_requested_at?: string | null;
          maya_merchant_id?: string | null;
          preferred_provider?: Database["public"]["Enums"]["payment_provider"] | null;
          stripe_account_id?: string | null;
          updated_at?: string | null;
          xendit_sub_account_id?: string | null;
        };
        Update: {
          charges_enabled?: boolean;
          facility_id?: string;
          is_sandbox?: boolean;
          live_requested_at?: string | null;
          maya_merchant_id?: string | null;
          preferred_provider?: Database["public"]["Enums"]["payment_provider"] | null;
          stripe_account_id?: string | null;
          updated_at?: string | null;
          xendit_sub_account_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "facility_payout_accounts_facility_id_fkey";
            columns: ["facility_id"];
            isOneToOne: true;
            referencedRelation: "facilities";
            referencedColumns: ["id"];
          },
        ];
      };
      facility_products: {
        Row: {
          created_at: string | null;
          description: string;
          duration_days: number;
          facility_id: string;
          id: string;
          is_active: boolean;
          kind: string;
          legacy_sku: string | null;
          name: string;
          price_php: number;
          sort_order: number;
          updated_at: string | null;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string | null;
          description?: string;
          duration_days: number;
          facility_id: string;
          id?: string;
          is_active?: boolean;
          kind: string;
          legacy_sku?: string | null;
          name: string;
          price_php: number;
          sort_order?: number;
          updated_at?: string | null;
        };
        Update: {
          created_at?: string | null;
          description?: string;
          duration_days?: number;
          facility_id?: string;
          id?: string;
          is_active?: boolean;
          kind?: string;
          legacy_sku?: string | null;
          name?: string;
          price_php?: number;
          sort_order?: number;
          updated_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "facility_products_facility_id_fkey";
            columns: ["facility_id"];
            isOneToOne: false;
            referencedRelation: "facilities";
            referencedColumns: ["id"];
          },
        ];
      };
      facility_segment_members: {
        Row: {
          added_at: string | null;
          segment_id: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          added_at?: string | null;
          segment_id: string;
          user_id: string;
        };
        Update: {
          added_at?: string | null;
          segment_id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "facility_segment_members_segment_id_fkey";
            columns: ["segment_id"];
            isOneToOne: false;
            referencedRelation: "facility_segments";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "facility_segment_members_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      facility_segments: {
        Row: {
          created_at: string | null;
          facility_id: string;
          id: string;
          key: string;
          label: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string | null;
          facility_id: string;
          id?: string;
          key: string;
          label: string;
        };
        Update: {
          created_at?: string | null;
          facility_id?: string;
          id?: string;
          key?: string;
          label?: string;
        };
        Relationships: [
          {
            foreignKeyName: "facility_segments_facility_id_fkey";
            columns: ["facility_id"];
            isOneToOne: false;
            referencedRelation: "facilities";
            referencedColumns: ["id"];
          },
        ];
      };
      facility_spaces: {
        Row: {
          created_at: string;
          facility_id: string;
          id: string;
          is_active: boolean;
          name: string;
          parent_id: string | null;
          peak_rate_php: number | null;
          rate_php: number | null;
          sport: string | null;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          facility_id: string;
          id?: string;
          is_active?: boolean;
          name: string;
          parent_id?: string | null;
          peak_rate_php?: number | null;
          rate_php?: number | null;
          sport?: string | null;
        };
        Update: {
          created_at?: string;
          facility_id?: string;
          id?: string;
          is_active?: boolean;
          name?: string;
          parent_id?: string | null;
          peak_rate_php?: number | null;
          rate_php?: number | null;
          sport?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "facility_spaces_facility_id_fkey";
            columns: ["facility_id"];
            isOneToOne: false;
            referencedRelation: "facilities";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "facility_spaces_parent_id_fkey";
            columns: ["parent_id"];
            isOneToOne: false;
            referencedRelation: "facility_spaces";
            referencedColumns: ["id"];
          },
        ];
      };
      facility_staff: {
        Row: {
          created_at: string | null;
          facility_id: string;
          role: Database["public"]["Enums"]["facility_role"];
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string | null;
          facility_id: string;
          role: Database["public"]["Enums"]["facility_role"];
          user_id: string;
        };
        Update: {
          created_at?: string | null;
          facility_id?: string;
          role?: Database["public"]["Enums"]["facility_role"];
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "facility_staff_facility_id_fkey";
            columns: ["facility_id"];
            isOneToOne: false;
            referencedRelation: "facilities";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "facility_staff_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      facility_staff_invites: {
        Row: {
          accepted_at: string | null;
          accepted_by: string | null;
          cancelled_at: string | null;
          created_at: string;
          email: string | null;
          facility_id: string;
          id: string;
          invited_by: string | null;
          invited_user: string | null;
          role: Database["public"]["Enums"]["facility_role"];
        };
        ComputedFields: never;
        Insert: {
          accepted_at?: string | null;
          accepted_by?: string | null;
          cancelled_at?: string | null;
          created_at?: string;
          email?: string | null;
          facility_id: string;
          id?: string;
          invited_by?: string | null;
          invited_user?: string | null;
          role: Database["public"]["Enums"]["facility_role"];
        };
        Update: {
          accepted_at?: string | null;
          accepted_by?: string | null;
          cancelled_at?: string | null;
          created_at?: string;
          email?: string | null;
          facility_id?: string;
          id?: string;
          invited_by?: string | null;
          invited_user?: string | null;
          role?: Database["public"]["Enums"]["facility_role"];
        };
        Relationships: [
          {
            foreignKeyName: "facility_staff_invites_accepted_by_fkey";
            columns: ["accepted_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "facility_staff_invites_facility_id_fkey";
            columns: ["facility_id"];
            isOneToOne: false;
            referencedRelation: "facilities";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "facility_staff_invites_invited_by_fkey";
            columns: ["invited_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      follows: {
        Row: {
          created_at: string | null;
          followee_id: string;
          follower_id: string;
          status: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string | null;
          followee_id: string;
          follower_id: string;
          status?: string;
        };
        Update: {
          created_at?: string | null;
          followee_id?: string;
          follower_id?: string;
          status?: string;
        };
        Relationships: [
          {
            foreignKeyName: "follows_followee_id_fkey";
            columns: ["followee_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "follows_follower_id_fkey";
            columns: ["follower_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      food_logs: {
        Row: {
          calories: number;
          carbs: number | null;
          created_at: string | null;
          fat: number | null;
          id: string;
          items: Json | null;
          name: string;
          notes: string | null;
          protein: number | null;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          calories: number;
          carbs?: number | null;
          created_at?: string | null;
          fat?: number | null;
          id?: string;
          items?: Json | null;
          name: string;
          notes?: string | null;
          protein?: number | null;
          user_id?: string;
        };
        Update: {
          calories?: number;
          carbs?: number | null;
          created_at?: string | null;
          fat?: number | null;
          id?: string;
          items?: Json | null;
          name?: string;
          notes?: string | null;
          protein?: number | null;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "food_logs_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      friendships: {
        Row: {
          accepted_at: string | null;
          created_at: string;
          requested_by: string;
          status: string;
          user_a: string;
          user_b: string;
        };
        ComputedFields: never;
        Insert: {
          accepted_at?: string | null;
          created_at?: string;
          requested_by: string;
          status?: string;
          user_a: string;
          user_b: string;
        };
        Update: {
          accepted_at?: string | null;
          created_at?: string;
          requested_by?: string;
          status?: string;
          user_a?: string;
          user_b?: string;
        };
        Relationships: [
          {
            foreignKeyName: "friendships_requested_by_fkey";
            columns: ["requested_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "friendships_user_a_fkey";
            columns: ["user_a"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "friendships_user_b_fkey";
            columns: ["user_b"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      hydration_logs: {
        Row: {
          created_at: string | null;
          id: string;
          liters: number;
          logged_date: string | null;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string | null;
          id?: string;
          liters: number;
          logged_date?: string | null;
          user_id?: string;
        };
        Update: {
          created_at?: string | null;
          id?: string;
          liters?: number;
          logged_date?: string | null;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "hydration_logs_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      ledger_transactions: {
        Row: {
          amount: number;
          buyer_display_name: string | null;
          description: string;
          entry_type: string | null;
          facility_id: string | null;
          facility_name: string | null;
          gross_amount_php: number | null;
          id: string;
          idempotency_key: string | null;
          member_name: string | null;
          metadata: Json | null;
          method: string;
          net_facility_amount_php: number | null;
          payment_method: string | null;
          payment_order_id: string | null;
          platform_fee_php: number | null;
          reference_no: string;
          reversing_transaction_id: string | null;
          status: string;
          timestamp: string | null;
          type: string;
          user_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          amount: number;
          buyer_display_name?: string | null;
          description: string;
          entry_type?: string | null;
          facility_id?: string | null;
          facility_name?: string | null;
          gross_amount_php?: number | null;
          id?: string;
          idempotency_key?: string | null;
          member_name?: string | null;
          metadata?: Json | null;
          method: string;
          net_facility_amount_php?: number | null;
          payment_method?: string | null;
          payment_order_id?: string | null;
          platform_fee_php?: number | null;
          reference_no: string;
          reversing_transaction_id?: string | null;
          status?: string;
          timestamp?: string | null;
          type: string;
          user_id?: string | null;
        };
        Update: {
          amount?: number;
          buyer_display_name?: string | null;
          description?: string;
          entry_type?: string | null;
          facility_id?: string | null;
          facility_name?: string | null;
          gross_amount_php?: number | null;
          id?: string;
          idempotency_key?: string | null;
          member_name?: string | null;
          metadata?: Json | null;
          method?: string;
          net_facility_amount_php?: number | null;
          payment_method?: string | null;
          payment_order_id?: string | null;
          platform_fee_php?: number | null;
          reference_no?: string;
          reversing_transaction_id?: string | null;
          status?: string;
          timestamp?: string | null;
          type?: string;
          user_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "ledger_payment_order_fk";
            columns: ["payment_order_id"];
            isOneToOne: false;
            referencedRelation: "payment_orders";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "ledger_transactions_facility_id_fkey";
            columns: ["facility_id"];
            isOneToOne: false;
            referencedRelation: "facilities";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "ledger_transactions_reversing_transaction_id_fkey";
            columns: ["reversing_transaction_id"];
            isOneToOne: true;
            referencedRelation: "ledger_transactions";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "ledger_transactions_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      message_hidden: {
        Row: {
          hidden_at: string;
          message_id: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          hidden_at?: string;
          message_id: string;
          user_id?: string;
        };
        Update: {
          hidden_at?: string;
          message_id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "message_hidden_message_id_fkey";
            columns: ["message_id"];
            isOneToOne: false;
            referencedRelation: "messages";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "message_hidden_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      member_activity: {
        Row: {
          last_active_at: string;
          show_status: boolean;
          user_id: string;
        };
        Insert: {
          last_active_at?: string;
          show_status?: boolean;
          user_id: string;
        };
        Update: {
          last_active_at?: string;
          show_status?: boolean;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "member_activity_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: true;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      message_reactions: {
        Row: {
          conversation_id: string;
          emoji: string | null;
          id: number;
          message_id: string;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          conversation_id: string;
          emoji?: string | null;
          id?: never;
          message_id: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          conversation_id?: string;
          emoji?: string | null;
          id?: never;
          message_id?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "message_reactions_conversation_id_fkey";
            columns: ["conversation_id"];
            isOneToOne: false;
            referencedRelation: "conversations";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "message_reactions_message_id_fkey";
            columns: ["message_id"];
            isOneToOne: false;
            referencedRelation: "messages";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "message_reactions_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      messages: {
        Row: {
          attachment_kind: string | null;
          attachment_mime: string | null;
          attachment_name: string | null;
          attachment_path: string | null;
          attachment_size: number | null;
          body: string;
          broadcast_id: string | null;
          conversation_id: string;
          created_at: string | null;
          edited_at: string | null;
          expires_at: string | null;
          id: string;
          reply_to_id: string | null;
          sender_id: string;
          sender_kind: Database["public"]["Enums"]["sender_kind"];
          unsent_at: string | null;
        };
        ComputedFields: never;
        Insert: {
          attachment_kind?: string | null;
          attachment_mime?: string | null;
          attachment_name?: string | null;
          attachment_path?: string | null;
          attachment_size?: number | null;
          body: string;
          broadcast_id?: string | null;
          conversation_id: string;
          created_at?: string | null;
          edited_at?: string | null;
          expires_at?: string | null;
          id?: string;
          reply_to_id?: string | null;
          sender_id?: string;
          sender_kind?: Database["public"]["Enums"]["sender_kind"];
          unsent_at?: string | null;
        };
        Update: {
          attachment_kind?: string | null;
          attachment_mime?: string | null;
          attachment_name?: string | null;
          attachment_path?: string | null;
          attachment_size?: number | null;
          body?: string;
          broadcast_id?: string | null;
          conversation_id?: string;
          created_at?: string | null;
          edited_at?: string | null;
          expires_at?: string | null;
          id?: string;
          reply_to_id?: string | null;
          sender_id?: string;
          sender_kind?: Database["public"]["Enums"]["sender_kind"];
          unsent_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "messages_broadcast_id_fkey";
            columns: ["broadcast_id"];
            isOneToOne: false;
            referencedRelation: "crm_broadcasts";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "messages_conversation_id_fkey";
            columns: ["conversation_id"];
            isOneToOne: false;
            referencedRelation: "conversations";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "messages_reply_to_id_fkey";
            columns: ["reply_to_id"];
            isOneToOne: false;
            referencedRelation: "messages";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "messages_sender_id_fkey";
            columns: ["sender_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      pass_credentials: {
        Row: {
          pass_id: string;
          rotated_at: string;
          secret: string;
        };
        ComputedFields: never;
        Insert: {
          pass_id: string;
          rotated_at?: string;
          secret?: string;
        };
        Update: {
          pass_id?: string;
          rotated_at?: string;
          secret?: string;
        };
        Relationships: [
          {
            foreignKeyName: "pass_credentials_pass_id_fkey";
            columns: ["pass_id"];
            isOneToOne: true;
            referencedRelation: "passes";
            referencedColumns: ["id"];
          },
        ];
      };
      passes: {
        Row: {
          created_at: string | null;
          facility_id: string | null;
          gifted_by_user_id: string | null;
          id: string;
          owner_id: string | null;
          pass_type: string;
          payment_order_id: string | null;
          sku_id: string;
          status: Database["public"]["Enums"]["pass_status"];
          valid_until: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string | null;
          facility_id?: string | null;
          gifted_by_user_id?: string | null;
          id?: string;
          owner_id?: string | null;
          pass_type?: string;
          payment_order_id?: string | null;
          sku_id?: string;
          status?: Database["public"]["Enums"]["pass_status"];
          valid_until?: string;
        };
        Update: {
          created_at?: string | null;
          facility_id?: string | null;
          gifted_by_user_id?: string | null;
          id?: string;
          owner_id?: string | null;
          pass_type?: string;
          payment_order_id?: string | null;
          sku_id?: string;
          status?: Database["public"]["Enums"]["pass_status"];
          valid_until?: string;
        };
        Relationships: [
          {
            foreignKeyName: "passes_facility_id_fkey";
            columns: ["facility_id"];
            isOneToOne: false;
            referencedRelation: "facilities";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "passes_gifted_by_user_id_fkey";
            columns: ["gifted_by_user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "passes_owner_id_fkey";
            columns: ["owner_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "passes_payment_order_fk";
            columns: ["payment_order_id"];
            isOneToOne: false;
            referencedRelation: "payment_orders";
            referencedColumns: ["id"];
          },
        ];
      };
      payment_orders: {
        Row: {
          base_amount_php: number;
          billing_kind: string;
          checkout_url: string | null;
          created_at: string | null;
          currency: string;
          duration_days: number | null;
          facility_id: string;
          failure_reason: string | null;
          id: string;
          idempotency_key: string;
          paid_at: string | null;
          pass_id: string | null;
          product_id: string | null;
          product_name: string | null;
          provider: Database["public"]["Enums"]["payment_provider"];
          provider_ref: string | null;
          service_fee_php: number;
          sku: string;
          status: Database["public"]["Enums"]["payment_order_status"];
          total_php: number;
          updated_at: string | null;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          base_amount_php: number;
          billing_kind: string;
          checkout_url?: string | null;
          created_at?: string | null;
          currency?: string;
          duration_days?: number | null;
          facility_id: string;
          failure_reason?: string | null;
          id?: string;
          idempotency_key: string;
          paid_at?: string | null;
          pass_id?: string | null;
          product_id?: string | null;
          product_name?: string | null;
          provider: Database["public"]["Enums"]["payment_provider"];
          provider_ref?: string | null;
          service_fee_php: number;
          sku: string;
          status?: Database["public"]["Enums"]["payment_order_status"];
          total_php: number;
          updated_at?: string | null;
          user_id: string;
        };
        Update: {
          base_amount_php?: number;
          billing_kind?: string;
          checkout_url?: string | null;
          created_at?: string | null;
          currency?: string;
          duration_days?: number | null;
          facility_id?: string;
          failure_reason?: string | null;
          id?: string;
          idempotency_key?: string;
          paid_at?: string | null;
          pass_id?: string | null;
          product_id?: string | null;
          product_name?: string | null;
          provider?: Database["public"]["Enums"]["payment_provider"];
          provider_ref?: string | null;
          service_fee_php?: number;
          sku?: string;
          status?: Database["public"]["Enums"]["payment_order_status"];
          total_php?: number;
          updated_at?: string | null;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "payment_orders_facility_id_fkey";
            columns: ["facility_id"];
            isOneToOne: false;
            referencedRelation: "facilities";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "payment_orders_pass_id_fkey";
            columns: ["pass_id"];
            isOneToOne: false;
            referencedRelation: "passes";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "payment_orders_product_id_fkey";
            columns: ["product_id"];
            isOneToOne: false;
            referencedRelation: "facility_products";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "payment_orders_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      payment_webhook_events: {
        Row: {
          event_id: string;
          event_type: string;
          id: number;
          payload: NonNullable<Json>;
          provider: Database["public"]["Enums"]["payment_provider"];
          received_at: string | null;
        };
        ComputedFields: never;
        Insert: {
          event_id: string;
          event_type: string;
          id?: never;
          payload: NonNullable<Json>;
          provider: Database["public"]["Enums"]["payment_provider"];
          received_at?: string | null;
        };
        Update: {
          event_id?: string;
          event_type?: string;
          id?: never;
          payload?: NonNullable<Json>;
          provider?: Database["public"]["Enums"]["payment_provider"];
          received_at?: string | null;
        };
        Relationships: [];
      };
      pr_challenges: {
        Row: {
          benchmark: string;
          category: string;
          created_at: string | null;
          expires_in_days: number | null;
          facility_id: string | null;
          id: string;
          participants_count: number | null;
          title: string;
        };
        ComputedFields: never;
        Insert: {
          benchmark: string;
          category: string;
          created_at?: string | null;
          expires_in_days?: number | null;
          facility_id?: string | null;
          id?: string;
          participants_count?: number | null;
          title: string;
        };
        Update: {
          benchmark?: string;
          category?: string;
          created_at?: string | null;
          expires_in_days?: number | null;
          facility_id?: string | null;
          id?: string;
          participants_count?: number | null;
          title?: string;
        };
        Relationships: [
          {
            foreignKeyName: "pr_challenges_facility_id_fkey";
            columns: ["facility_id"];
            isOneToOne: false;
            referencedRelation: "facilities";
            referencedColumns: ["id"];
          },
        ];
      };
      profiles: {
        Row: {
          active_role: string | null;
          avatar: string | null;
          avatar_url: string | null;
          bio: string | null;
          city: string | null;
          coach_plan: Database["public"]["Enums"]["subscription_plan"];
          cover_url: string | null;
          created_at: string | null;
          default_launch_tab: string | null;
          dob: string | null;
          first_name: string | null;
          home_location: string | null;
          id: string;
          is_private: boolean | null;
          last_name: string | null;
          metrics: Json | null;
          name: string;
          phone_hash: string | null;
          roles: string[] | null;
          soft_deleted_at: string | null;
          sports: string[] | null;
          streak_freeze_available: boolean | null;
          streak_goal: number | null;
          streak_goal_per_week: number | null;
          streak_weeks: number | null;
          updated_at: string | null;
          user_roles: string[] | null;
          username: string | null;
          website_url: string | null;
          weights: Json | null;
        };
        ComputedFields: never;
        Insert: {
          active_role?: string | null;
          avatar?: string | null;
          avatar_url?: string | null;
          bio?: string | null;
          city?: string | null;
          coach_plan?: Database["public"]["Enums"]["subscription_plan"];
          cover_url?: string | null;
          created_at?: string | null;
          default_launch_tab?: string | null;
          dob?: string | null;
          first_name?: string | null;
          home_location?: string | null;
          id: string;
          is_private?: boolean | null;
          last_name?: string | null;
          metrics?: Json | null;
          name?: string;
          phone_hash?: string | null;
          roles?: string[] | null;
          soft_deleted_at?: string | null;
          sports?: string[] | null;
          streak_freeze_available?: boolean | null;
          streak_goal?: number | null;
          streak_goal_per_week?: number | null;
          streak_weeks?: number | null;
          updated_at?: string | null;
          user_roles?: string[] | null;
          username?: string | null;
          website_url?: string | null;
          weights?: Json | null;
        };
        Update: {
          active_role?: string | null;
          avatar?: string | null;
          avatar_url?: string | null;
          bio?: string | null;
          city?: string | null;
          coach_plan?: Database["public"]["Enums"]["subscription_plan"];
          cover_url?: string | null;
          created_at?: string | null;
          default_launch_tab?: string | null;
          dob?: string | null;
          first_name?: string | null;
          home_location?: string | null;
          id?: string;
          is_private?: boolean | null;
          last_name?: string | null;
          metrics?: Json | null;
          name?: string;
          phone_hash?: string | null;
          roles?: string[] | null;
          soft_deleted_at?: string | null;
          sports?: string[] | null;
          streak_freeze_available?: boolean | null;
          streak_goal?: number | null;
          streak_goal_per_week?: number | null;
          streak_weeks?: number | null;
          updated_at?: string | null;
          user_roles?: string[] | null;
          username?: string | null;
          website_url?: string | null;
          weights?: Json | null;
        };
        Relationships: [];
      };
      push_tokens: {
        Row: {
          created_at: string;
          platform: string;
          token: string;
          updated_at: string;
          user_id: string;
        };
        Insert: {
          created_at?: string;
          platform: string;
          token: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          platform?: string;
          token?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      qr_codes: {
        Row: {
          created_at: string;
          event_id: string | null;
          facility_id: string | null;
          kind: Database["public"]["Enums"]["qr_kind"];
          revoked_at: string | null;
          status: string;
          token: string;
          user_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          event_id?: string | null;
          facility_id?: string | null;
          kind: Database["public"]["Enums"]["qr_kind"];
          revoked_at?: string | null;
          status?: string;
          token: string;
          user_id?: string | null;
        };
        Update: {
          created_at?: string;
          event_id?: string | null;
          facility_id?: string | null;
          kind?: Database["public"]["Enums"]["qr_kind"];
          revoked_at?: string | null;
          status?: string;
          token?: string;
          user_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "qr_codes_event_id_fkey";
            columns: ["event_id"];
            isOneToOne: false;
            referencedRelation: "events";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "qr_codes_facility_id_fkey";
            columns: ["facility_id"];
            isOneToOne: false;
            referencedRelation: "facilities";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "qr_codes_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      saved_posts: {
        Row: {
          created_at: string;
          post_id: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          post_id: string;
          user_id?: string;
        };
        Update: {
          created_at?: string;
          post_id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "saved_posts_post_id_fkey";
            columns: ["post_id"];
            isOneToOne: false;
            referencedRelation: "sodia_posts";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "saved_posts_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      sodia_comment_likes: {
        Row: {
          comment_id: string;
          created_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          comment_id: string;
          created_at?: string;
          user_id?: string;
        };
        Update: {
          comment_id?: string;
          created_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "sodia_comment_likes_comment_id_fkey";
            columns: ["comment_id"];
            isOneToOne: false;
            referencedRelation: "sodia_post_comments";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "sodia_comment_likes_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      sodia_post_comments: {
        Row: {
          body: string;
          created_at: string | null;
          id: string;
          parent_id: string | null;
          post_id: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          body: string;
          created_at?: string | null;
          id?: string;
          parent_id?: string | null;
          post_id: string;
          user_id?: string;
        };
        Update: {
          body?: string;
          created_at?: string | null;
          id?: string;
          parent_id?: string | null;
          post_id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "sodia_post_comments_post_id_fkey";
            columns: ["post_id"];
            isOneToOne: false;
            referencedRelation: "sodia_posts";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "sodia_post_comments_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      sodia_post_likes: {
        Row: {
          created_at: string | null;
          post_id: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string | null;
          post_id: string;
          user_id?: string;
        };
        Update: {
          created_at?: string | null;
          post_id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "sodia_post_likes_post_id_fkey";
            columns: ["post_id"];
            isOneToOne: false;
            referencedRelation: "sodia_posts";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "sodia_post_likes_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      sodia_posts: {
        Row: {
          author_avatar: string | null;
          author_name: string;
          author_role: string | null;
          comments_count: number | null;
          comments_off: boolean;
          content: string;
          created_at: string | null;
          facility_tag: Json | null;
          id: string;
          likes_count: number | null;
          media_url: string | null;
          media_urls: string[] | null;
          stamp: Json | null;
          user_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          author_avatar?: string | null;
          author_name?: string;
          author_role?: string | null;
          comments_count?: number | null;
          comments_off?: boolean;
          content: string;
          created_at?: string | null;
          facility_tag?: Json | null;
          id?: string;
          likes_count?: number | null;
          media_url?: string | null;
          media_urls?: string[] | null;
          stamp?: Json | null;
          user_id?: string | null;
        };
        Update: {
          author_avatar?: string | null;
          author_name?: string;
          author_role?: string | null;
          comments_count?: number | null;
          comments_off?: boolean;
          content?: string;
          created_at?: string | null;
          facility_tag?: Json | null;
          id?: string;
          likes_count?: number | null;
          media_url?: string | null;
          media_urls?: string[] | null;
          stamp?: Json | null;
          user_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "sodia_posts_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      sodia_stories: {
        Row: {
          author_avatar: string | null;
          author_name: string;
          caption: string | null;
          caption_style: string;
          created_at: string | null;
          expires_at: string | null;
          id: string;
          media_url: string;
          user_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          author_avatar?: string | null;
          author_name?: string;
          caption?: string | null;
          caption_style?: string;
          created_at?: string | null;
          expires_at?: string | null;
          id?: string;
          media_url: string;
          user_id?: string | null;
        };
        Update: {
          author_avatar?: string | null;
          author_name?: string;
          caption?: string | null;
          caption_style?: string;
          created_at?: string | null;
          expires_at?: string | null;
          id?: string;
          media_url?: string;
          user_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "sodia_stories_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      story_comments: {
        Row: {
          body: string;
          created_at: string;
          id: string;
          story_id: string;
          user_id: string;
        };
        Insert: {
          body: string;
          created_at?: string;
          id?: string;
          story_id: string;
          user_id?: string;
        };
        Update: {
          body?: string;
          created_at?: string;
          id?: string;
          story_id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "story_comments_story_id_fkey";
            columns: ["story_id"];
            isOneToOne: false;
            referencedRelation: "sodia_stories";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "story_comments_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      story_likes: {
        Row: {
          created_at: string;
          story_id: string;
          user_id: string;
        };
        Insert: {
          created_at?: string;
          story_id: string;
          user_id?: string;
        };
        Update: {
          created_at?: string;
          story_id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "story_likes_story_id_fkey";
            columns: ["story_id"];
            isOneToOne: false;
            referencedRelation: "sodia_stories";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "story_likes_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      story_mutes: {
        Row: {
          created_at: string;
          muted_id: string;
          user_id: string;
        };
        Insert: {
          created_at?: string;
          muted_id: string;
          user_id?: string;
        };
        Update: {
          created_at?: string;
          muted_id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "story_mutes_muted_id_fkey";
            columns: ["muted_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "story_mutes_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      story_views: {
        Row: {
          story_id: string;
          viewed_at: string;
          viewer_id: string;
        };
        Insert: {
          story_id: string;
          viewed_at?: string;
          viewer_id?: string;
        };
        Update: {
          story_id?: string;
          viewed_at?: string;
          viewer_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "story_views_story_id_fkey";
            columns: ["story_id"];
            isOneToOne: false;
            referencedRelation: "sodia_stories";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "story_views_viewer_id_fkey";
            columns: ["viewer_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      space_bookings: {
        Row: {
          booked_for: string;
          contact_id: string | null;
          created_at: string;
          created_by: string | null;
          ends_at: string;
          facility_id: string;
          id: string;
          note: string | null;
          price_php: number | null;
          space_id: string;
          starts_at: string;
          status: Database["public"]["Enums"]["booking_status"];
          user_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          booked_for: string;
          contact_id?: string | null;
          created_at?: string;
          created_by?: string | null;
          ends_at: string;
          facility_id: string;
          id?: string;
          note?: string | null;
          price_php?: number | null;
          space_id: string;
          starts_at: string;
          status?: Database["public"]["Enums"]["booking_status"];
          user_id?: string | null;
        };
        Update: {
          booked_for?: string;
          contact_id?: string | null;
          created_at?: string;
          created_by?: string | null;
          ends_at?: string;
          facility_id?: string;
          id?: string;
          note?: string | null;
          price_php?: number | null;
          space_id?: string;
          starts_at?: string;
          status?: Database["public"]["Enums"]["booking_status"];
          user_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "space_bookings_contact_id_fkey";
            columns: ["contact_id"];
            isOneToOne: false;
            referencedRelation: "facility_imported_members";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "space_bookings_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "space_bookings_facility_id_fkey";
            columns: ["facility_id"];
            isOneToOne: false;
            referencedRelation: "facilities";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "space_bookings_space_id_fkey";
            columns: ["space_id"];
            isOneToOne: false;
            referencedRelation: "facility_spaces";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "space_bookings_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      tournament_matches: {
        Row: {
          court_slot: string | null;
          facility_id: string | null;
          id: string;
          player_a: string;
          player_b: string;
          round: string;
          score_a: number | null;
          score_b: number | null;
          sport: string;
          status: string | null;
          updated_at: string | null;
        };
        ComputedFields: never;
        Insert: {
          court_slot?: string | null;
          facility_id?: string | null;
          id?: string;
          player_a: string;
          player_b: string;
          round: string;
          score_a?: number | null;
          score_b?: number | null;
          sport: string;
          status?: string | null;
          updated_at?: string | null;
        };
        Update: {
          court_slot?: string | null;
          facility_id?: string | null;
          id?: string;
          player_a?: string;
          player_b?: string;
          round?: string;
          score_a?: number | null;
          score_b?: number | null;
          sport?: string;
          status?: string | null;
          updated_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "tournament_matches_facility_id_fkey";
            columns: ["facility_id"];
            isOneToOne: false;
            referencedRelation: "facilities";
            referencedColumns: ["id"];
          },
        ];
      };
      training_programs: {
        Row: {
          created_at: string;
          days: Json;
          description: string | null;
          id: string;
          title: string;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          days?: Json;
          description?: string | null;
          id?: string;
          title: string;
          updated_at?: string;
          user_id?: string;
        };
        Update: {
          created_at?: string;
          days?: Json;
          description?: string | null;
          id?: string;
          title?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "training_programs_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      user_blocks: {
        Row: {
          blocked_id: string;
          blocker_id: string;
          created_at: string;
        };
        ComputedFields: never;
        Insert: {
          blocked_id: string;
          blocker_id: string;
          created_at?: string;
        };
        Update: {
          blocked_id?: string;
          blocker_id?: string;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "user_blocks_blocked_id_fkey";
            columns: ["blocked_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "user_blocks_blocker_id_fkey";
            columns: ["blocker_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      workouts_lift: {
        Row: {
          created_at: string | null;
          duration_seconds: number | null;
          exercises: Json | null;
          id: string;
          title: string;
          user_id: string;
          verified_stamp: Json | null;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string | null;
          duration_seconds?: number | null;
          exercises?: Json | null;
          id?: string;
          title?: string;
          user_id?: string;
          verified_stamp?: Json | null;
        };
        Update: {
          created_at?: string | null;
          duration_seconds?: number | null;
          exercises?: Json | null;
          id?: string;
          title?: string;
          user_id?: string;
          verified_stamp?: Json | null;
        };
        Relationships: [
          {
            foreignKeyName: "workouts_lift_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      workouts_move: {
        Row: {
          calories: number | null;
          created_at: string | null;
          current_pace: string | null;
          details: Json | null;
          distance_km: number | null;
          duration_seconds: number | null;
          ended_at: string | null;
          id: string;
          is_court_mode: boolean | null;
          match_result: string | null;
          opponent_username: string | null;
          route: unknown;
          route_geojson: Json | null;
          score: string | null;
          sport: string | null;
          started_at: string | null;
          title: string | null;
          type: string;
          user_id: string;
          verified_stamp: Json | null;
        };
        ComputedFields: never;
        Insert: {
          calories?: number | null;
          created_at?: string | null;
          current_pace?: string | null;
          details?: Json | null;
          distance_km?: number | null;
          duration_seconds?: number | null;
          ended_at?: string | null;
          id?: string;
          is_court_mode?: boolean | null;
          match_result?: string | null;
          opponent_username?: string | null;
          route?: unknown;
          route_geojson?: Json | null;
          score?: string | null;
          sport?: string | null;
          started_at?: string | null;
          title?: string | null;
          type?: string;
          user_id?: string;
          verified_stamp?: Json | null;
        };
        Update: {
          calories?: number | null;
          created_at?: string | null;
          current_pace?: string | null;
          details?: Json | null;
          distance_km?: number | null;
          duration_seconds?: number | null;
          ended_at?: string | null;
          id?: string;
          is_court_mode?: boolean | null;
          match_result?: string | null;
          opponent_username?: string | null;
          route?: unknown;
          route_geojson?: Json | null;
          score?: string | null;
          sport?: string | null;
          started_at?: string | null;
          title?: string | null;
          type?: string;
          user_id?: string;
          verified_stamp?: Json | null;
        };
        Relationships: [
          {
            foreignKeyName: "workouts_move_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      accept_legal_documents: {
        Args: { p_source?: string; p_version: string };
        Returns: string;
      };
      add_event_walk_in: {
        Args: {
          p_category?: string;
          p_contact_id?: string;
          p_event_id: string;
          p_name: string;
        };
        Returns: string;
      };
      admin_list_businesses: {
        Args: { p_query?: string };
        Returns: {
          active_members: number;
          business_kind: string;
          facility_id: string;
          name: string;
          owner_name: string;
          plan: Database["public"]["Enums"]["subscription_plan"];
          registry_type: Database["public"]["Enums"]["registry_type"];
        }[];
      };
      admin_set_business_plan: {
        Args: {
          p_facility_id: string;
          p_plan: Database["public"]["Enums"]["subscription_plan"];
        };
        Returns: undefined;
      };
      admin_set_coach_plan: {
        Args: {
          p_plan: Database["public"]["Enums"]["subscription_plan"];
          p_username: string;
        };
        Returns: string;
      };
      answer_contact_suggestion: {
        Args: { p_contact_id: string; p_is_me: boolean };
        Returns: string;
      };
      add_member_by_username: {
        Args: { p_facility_id: string; p_username: string };
        Returns: Json;
      };
      add_facility_staff: {
        Args: {
          p_facility_id: string;
          p_role: Database["public"]["Enums"]["facility_role"];
          p_username: string;
        };
        Returns: Json;
      };
      admin_assign_staff: {
        Args: {
          p_facility_id: string;
          p_role?: Database["public"]["Enums"]["facility_role"];
          p_who: string;
        };
        Returns: {
          facility_id: string;
          facility_role: Database["public"]["Enums"]["facility_role"];
          roles: string[];
          user_id: string;
        }[];
      };
      admin_grant_role: {
        Args: { p_role: string; p_who: string };
        Returns: {
          roles: string[];
          user_id: string;
          username: string;
        }[];
      };
      admin_list_role_holders: {
        Args: Record<PropertyKey, never>;
        Returns: {
          name: string;
          roles: string[];
          user_id: string;
          username: string;
          venues: Json;
        }[];
      };
      admin_revoke_role: {
        Args: { p_role: string; p_who: string };
        Returns: {
          roles: string[];
          user_id: string;
          username: string;
        }[];
      };
      admin_set_payments_mode: { Args: { p_mode: string }; Returns: string };
      assert_can_manage_qr: {
        Args: {
          p_kind: Database["public"]["Enums"]["qr_kind"];
          p_target: string;
        };
        Returns: undefined;
      };
      attach_payment_checkout: {
        Args: {
          p_checkout_url: string;
          p_order_id: string;
          p_provider_ref: string;
        };
        Returns: {
          base_amount_php: number;
          billing_kind: string;
          checkout_url: string | null;
          created_at: string | null;
          currency: string;
          duration_days: number | null;
          facility_id: string;
          failure_reason: string | null;
          id: string;
          idempotency_key: string;
          paid_at: string | null;
          pass_id: string | null;
          product_id: string | null;
          product_name: string | null;
          provider: Database["public"]["Enums"]["payment_provider"];
          provider_ref: string | null;
          service_fee_php: number;
          sku: string;
          status: Database["public"]["Enums"]["payment_order_status"];
          total_php: number;
          updated_at: string | null;
          user_id: string;
        };
        SetofOptions: {
          from: "*";
          to: "payment_orders";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      block_user: { Args: { p_user_id: string }; Returns: undefined };
      blocked_with_me: { Args: { p_other: string }; Returns: boolean };
      book_class: { Args: { p_session_id: string }; Returns: string };
      book_court: {
        Args: { p_minutes: number; p_space_id: string; p_starts_at: string };
        Returns: Json;
      };
      business_audience: {
        Args: { p_facility_id: string };
        Returns: {
          followers: number;
          members: number;
          reach: number;
        }[];
      };
      business_coach_roster: {
        Args: { p_facility_id: string };
        Returns: {
          awaiting: string;
          client_id: string;
          coach_id: string;
          coach_name: string;
          is_mine: boolean;
          last_workout_at: string;
          name: string;
          since: string;
          status: Database["public"]["Enums"]["membership_status"];
          username: string;
          workouts_28d: number;
          workouts_7d: number;
        }[];
      };
      business_contact_search: {
        Args: { p_facility_id: string; p_query?: string };
        Returns: {
          avatar_url: string;
          id: string;
          last_at: string;
          name: string;
          tie: string;
          username: string;
        }[];
      };
      business_feed: {
        Args: { p_before?: string; p_limit?: number };
        Returns: {
          body: string;
          business_kind: Database["public"]["Enums"]["business_kind"];
          business_name: string;
          event_id: string;
          event_starts_at: string;
          event_title: string;
          facility_id: string;
          logo_url: string;
          post_id: string;
          product_id: string;
          product_name: string;
          product_price_php: number;
          published_at: string;
        }[];
      };
      business_profile: { Args: { p_facility_id: string }; Returns: Json };
      calculate_service_fee: {
        Args: { p_base: number; p_billing_kind: string };
        Returns: number;
      };
      can_access_conversation: {
        Args: { p_conversation_id: string };
        Returns: boolean;
      };
      can_manage_event: { Args: { p_event_id: string }; Returns: boolean };
      can_view_user_content: { Args: { p_author: string }; Returns: boolean };
      cancel_class_booking: {
        Args: { p_booking_id: string };
        Returns: undefined;
      };
      cancel_event_walk_in: { Args: { p_entry_id: string }; Returns: undefined };
      cancel_staff_invite: { Args: { p_invite_id: string }; Returns: undefined };
      cancel_event_registration: {
        Args: { p_event_id: string };
        Returns: string;
      };
      cancel_court_booking: {
        Args: { p_booking_id: string };
        Returns: undefined;
      };
      chat_suggestions: {
        Args: Record<PropertyKey, never>;
        Returns: {
          avatar_url: string;
          id: string;
          kind: string;
          name: string;
          username: string;
        }[];
      };
      close_desk_shift: {
        Args: { p_counted_cash: number; p_note?: string; p_shift_id: string };
        Returns: Json;
      };
      close_facility: { Args: { p_facility_id: string }; Returns: undefined };
      close_payment_order: {
        Args: {
          p_order_id: string;
          p_reason?: string;
          p_status: Database["public"]["Enums"]["payment_order_status"];
        };
        Returns: {
          base_amount_php: number;
          billing_kind: string;
          checkout_url: string | null;
          created_at: string | null;
          currency: string;
          duration_days: number | null;
          facility_id: string;
          failure_reason: string | null;
          id: string;
          idempotency_key: string;
          paid_at: string | null;
          pass_id: string | null;
          product_id: string | null;
          product_name: string | null;
          provider: Database["public"]["Enums"]["payment_provider"];
          provider_ref: string | null;
          service_fee_php: number;
          sku: string;
          status: Database["public"]["Enums"]["payment_order_status"];
          total_php: number;
          updated_at: string | null;
          user_id: string;
        };
        SetofOptions: {
          from: "*";
          to: "payment_orders";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      coach_roster: {
        Args: Record<PropertyKey, never>;
        Returns: {
          avatar_url: string;
          awaiting: string;
          client_id: string;
          last_workout_at: string;
          name: string;
          since: string;
          status: Database["public"]["Enums"]["membership_status"];
          username: string;
          workouts_28d: number;
          workouts_7d: number;
        }[];
      };
      connect_sandbox_payouts: {
        Args: { p_facility_id: string };
        Returns: {
          charges_enabled: boolean;
          facility_id: string;
          is_sandbox: boolean;
          live_requested_at: string | null;
          maya_merchant_id: string | null;
          preferred_provider: Database["public"]["Enums"]["payment_provider"] | null;
          stripe_account_id: string | null;
          updated_at: string | null;
          xendit_sub_account_id: string | null;
        };
        SetofOptions: {
          from: "*";
          to: "facility_payout_accounts";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      consume_ai_quota: {
        Args: { p_daily_limit: number; p_feature: string };
        Returns: boolean;
      };
      content_report_inbox: {
        Args: {
          p_before?: number;
          p_limit?: number;
          p_status?: Database["public"]["Enums"]["problem_report_status"];
        };
        Returns: {
          created_at: string;
          details: string;
          handled_at: string;
          id: number;
          reason: string;
          reporter_name: string;
          reports_on_target: number;
          snapshot: string;
          snapshot_media: string;
          status: Database["public"]["Enums"]["problem_report_status"];
          still_there: boolean;
          taken_down_at: string;
          target_id: string;
          target_kind: string;
          target_user_id: string;
          target_user_name: string;
          target_user_username: string;
        }[];
      };
      conversation_facility_id: {
        Args: { p_conversation_id: string };
        Returns: string;
      };
      court_availability: {
        Args: { p_day: string; p_facility_id: string };
        Returns: Json;
      };
      create_demo_venue: { Args: Record<PropertyKey, never>; Returns: string };
      create_payment_order: {
        Args: {
          p_facility_id: string;
          p_idempotency_key: string;
          p_sku: string;
        };
        Returns: {
          base_amount_php: number;
          billing_kind: string;
          checkout_url: string | null;
          created_at: string | null;
          currency: string;
          duration_days: number | null;
          facility_id: string;
          failure_reason: string | null;
          id: string;
          idempotency_key: string;
          paid_at: string | null;
          pass_id: string | null;
          product_id: string | null;
          product_name: string | null;
          provider: Database["public"]["Enums"]["payment_provider"];
          provider_ref: string | null;
          service_fee_php: number;
          sku: string;
          status: Database["public"]["Enums"]["payment_order_status"];
          total_php: number;
          updated_at: string | null;
          user_id: string;
        };
        SetofOptions: {
          from: "*";
          to: "payment_orders";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      create_standard_product: {
        Args: {
          p_facility_id: string;
          p_legacy_sku: string;
          p_price_php: number;
        };
        Returns: {
          created_at: string | null;
          description: string;
          duration_days: number;
          facility_id: string;
          id: string;
          is_active: boolean;
          kind: string;
          legacy_sku: string | null;
          name: string;
          price_php: number;
          sort_order: number;
          updated_at: string | null;
        };
        SetofOptions: {
          from: "*";
          to: "facility_products";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      delete_court: { Args: { p_space_id: string }; Returns: undefined };
      delete_message_for_me: { Args: { p_message_id: string }; Returns: undefined };
      delete_my_account: { Args: Record<PropertyKey, never>; Returns: undefined };
      derive_business_kind: {
        Args: {
          p_category: string;
          p_registry: Database["public"]["Enums"]["registry_type"];
        };
        Returns: Database["public"]["Enums"]["business_kind"];
      };
      desk_paid: {
        Args: { p_facility_id: string; p_kind: string };
        Returns: {
          paid_php: number;
          ref_id: string;
          user_id: string;
        }[];
      };
      desk_totals: {
        Args: { p_facility_id: string; p_since: string };
        Returns: {
          kind: string;
          total_php: number;
        }[];
      };
      disconnect_sandbox_payouts: {
        Args: { p_facility_id: string };
        Returns: undefined;
      };
      edit_message: { Args: { p_body: string; p_message_id: string }; Returns: string };
      end_membership: {
        Args: { p_facility_id: string; p_user_id: string };
        Returns: Json;
      };
      ensure_facility_conversation: {
        Args: { p_athlete_id?: string; p_facility_id: string };
        Returns: string;
      };
      event_roster: {
        Args: { p_event_id: string };
        Returns: {
          category: string;
          checked_in_at: string;
          name: string;
          registered_at: string;
          status: string;
          user_id: string;
          username: string;
        }[];
      };
      facilities_nearby: {
        Args: {
          p_lat: number;
          p_limit?: number;
          p_lng: number;
          p_radius_km?: number;
          p_registry?: Database["public"]["Enums"]["registry_type"];
        };
        Returns: {
          category: string;
          distance_km: number;
          id: string;
          inside_now_count: number;
          is_open: boolean;
          lat: number;
          lng: number;
          logo_url: string;
          max_capacity: number;
          name: string;
          rating: number;
          registry_type: Database["public"]["Enums"]["registry_type"];
          slug: string;
        }[];
      };
      facility_takes_app_payments: {
        Args: { p_facility_id: string };
        Returns: boolean;
      };
      decide_contact_claim: {
        Args: { p_claim_id: string; p_confirm: boolean };
        Returns: undefined;
      };
      facility_contact_claims: {
        Args: { p_facility_id: string };
        Returns: {
          account_name: string;
          account_username: string;
          claim_id: string;
          created_at: string;
          record_email: string;
          record_name: string;
          record_phone: string;
        }[];
      };
      facility_activity: {
        Args: { p_before?: number; p_facility_id: string; p_limit?: number };
        Returns: {
          action: string;
          actor_name: string;
          created_at: string;
          details: Json;
          id: number;
          label: string;
          subject: string;
        }[];
      };
      facility_scan_summary: {
        Args: {
          p_facility_id: string;
          p_previous_start: string;
          p_range_start: string;
          p_since: string;
          p_today_start: string;
        };
        Returns: Json;
      };
      facility_classes: {
        Args: { p_facility_id: string; p_from: string; p_to: string };
        Returns: {
          attended: number;
          booked: number;
          capacity: number;
          ends_at: string;
          id: string;
          instructor: string;
          price_php: number;
          starts_at: string;
          status: string;
          title: string;
          waitlist: number;
        }[];
      };
      facility_events: {
        Args: { p_facility_id: string };
        Returns: {
          capacity: number;
          categories: string[];
          checked_in: number;
          description: string;
          ends_at: string;
          entry_fee_php: number;
          id: string;
          registered: number;
          sport: string;
          starts_at: string;
          status: Database["public"]["Enums"]["event_status"];
          title: string;
        }[];
      };
      facility_member_directory: {
        Args: { p_facility_id: string };
        Returns: {
          avatar_url: string;
          broadcasts_muted: boolean;
          joined_at: string;
          last_pass_ended_at: string;
          last_visit_at: string;
          membership_status: Database["public"]["Enums"]["membership_status"];
          name: string;
          pass_valid_until: string;
          source: string;
          standing: string;
          user_id: string;
          username: string;
        }[];
      };
      facility_people: {
        Args: { p_facility_id: string };
        Returns: {
          bookings_count: number;
          contact_id: string;
          contact_source: string;
          email: string;
          events_count: number;
          first_seen_at: string;
          last_event_at: string;
          name: string;
          next_booking_at: string;
          on_app: boolean;
          person_key: string;
          phone: string;
          plan_expires_on: string;
          plan_name: string;
          standing: string;
          user_id: string;
          username: string;
        }[];
      };
      facility_team: {
        Args: { p_facility_id: string };
        Returns: {
          added_at: string;
          name: string;
          role: Database["public"]["Enums"]["facility_role"];
          user_id: string;
          username: string;
        }[];
      };
      forget_expired_stories: {
        Args: { p_ids: string[] };
        Returns: number;
      };
      forget_message_files: {
        Args: { p_paths: string[] };
        Returns: number;
      };
      forget_push_token: {
        Args: { p_token: string };
        Returns: undefined;
      };
      followers_of: {
        Args: { p_user: string };
        Returns: {
          avatar_url: string;
          i_follow: boolean;
          id: string;
          name: string;
          username: string;
        }[];
      };
      following_of: {
        Args: { p_user: string };
        Returns: {
          avatar_url: string;
          i_follow: boolean;
          id: string;
          name: string;
          username: string;
        }[];
      };
      friends_of: {
        Args: { p_user: string };
        Returns: {
          avatar_url: string;
          id: string;
          mutual: boolean;
          name: string;
          username: string;
        }[];
      };
      friendship_status: { Args: { p_user: string }; Returns: string };
      get_my_profile: {
        Args: Record<PropertyKey, never>;
        Returns: {
          active_role: string | null;
          avatar: string | null;
          avatar_url: string | null;
          bio: string | null;
          city: string | null;
          coach_plan: Database["public"]["Enums"]["subscription_plan"];
          cover_url: string | null;
          created_at: string | null;
          default_launch_tab: string | null;
          dob: string | null;
          first_name: string | null;
          home_location: string | null;
          id: string;
          is_private: boolean | null;
          last_name: string | null;
          metrics: Json | null;
          name: string;
          phone_hash: string | null;
          roles: string[] | null;
          soft_deleted_at: string | null;
          sports: string[] | null;
          streak_freeze_available: boolean | null;
          streak_goal: number | null;
          streak_goal_per_week: number | null;
          streak_weeks: number | null;
          updated_at: string | null;
          user_roles: string[] | null;
          username: string | null;
          website_url: string | null;
          weights: Json | null;
        };
        SetofOptions: {
          from: "*";
          to: "profiles";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      get_qr_code: {
        Args: {
          p_kind: Database["public"]["Enums"]["qr_kind"];
          p_target?: string;
        };
        Returns: Json;
      };
      grant_complimentary_pass: {
        Args: { p_days: number; p_facility_id: string; p_user_id: string };
        Returns: Json;
      };
      has_facility_role: {
        Args: {
          p_facility_id: string;
          p_roles: Database["public"]["Enums"]["facility_role"][];
        };
        Returns: boolean;
      };
      import_facility_members: {
        Args: { p_facility_id: string; p_rows: Json };
        Returns: number;
      };
      invite_coach_client: { Args: { p_username: string }; Returns: Json };
      is_conversation_participant: {
        Args: { p_conversation_id: string };
        Returns: boolean;
      };
      invite_facility_staff: {
        Args: {
          p_email: string;
          p_facility_id: string;
          p_role: Database["public"]["Enums"]["facility_role"];
        };
        Returns: Json;
      };
      is_facility_admin: { Args: { p_facility_id: string }; Returns: boolean };
      is_facility_member: { Args: { p_facility_id: string }; Returns: boolean };
      is_facility_staff: { Args: { p_facility_id: string }; Returns: boolean };
      issue_qr_code: {
        Args: {
          p_event_id?: string;
          p_facility_id?: string;
          p_kind: Database["public"]["Enums"]["qr_kind"];
          p_user_id?: string;
        };
        Returns: {
          created_at: string;
          event_id: string | null;
          facility_id: string | null;
          kind: Database["public"]["Enums"]["qr_kind"];
          revoked_at: string | null;
          status: string;
          token: string;
          user_id: string | null;
        };
        SetofOptions: {
          from: "*";
          to: "qr_codes";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      is_platform_admin: {
        Args: Record<PropertyKey, never>;
        Returns: boolean;
      };
      leave_facility: { Args: { p_facility_id: string }; Returns: undefined };
      leave_team: { Args: { p_facility_id: string }; Returns: undefined };
      manual_check_in: {
        Args: { p_facility_id: string; p_user_id: string };
        Returns: Json;
      };
      mark_notifications_read: {
        Args: never;
        Returns: undefined;
      };
      activity_of: {
        Args: { p_user_ids: string[] };
        Returns: { last_active_at: string; user_id: string }[];
      };
      my_activity_status: { Args: never; Returns: boolean };
      set_activity_status: { Args: { p_show: boolean }; Returns: undefined };
      touch_activity: { Args: never; Returns: undefined };
      typing_conversation: { Args: { p_topic: string }; Returns: string };
      can_see_story: { Args: { p_story: string }; Returns: boolean };
      story_author: { Args: { p_story: string }; Returns: string };
      story_viewers: {
        Args: { p_story: string };
        Returns: { avatar_url: string; liked: boolean; name: string; user_id: string; viewed_at: string }[];
      };
      mark_conversation_read: {
        Args: { p_conversation_id: string };
        Returns: undefined;
      };
      message_people: {
        Args: { p_body: string; p_facility_id: string; p_user_ids: string[] };
        Returns: number;
      };
      my_blocked_people: {
        Args: Record<PropertyKey, never>;
        Returns: {
          avatar_url: string;
          blocked_at: string;
          id: string;
          name: string;
          username: string;
        }[];
      };
      my_expired_stories: {
        Args: never;
        Returns: {
          id: string;
          media_url: string;
        }[];
      };
      my_friend_requests: {
        Args: Record<PropertyKey, never>;
        Returns: {
          avatar_url: string;
          id: string;
          mutual_count: number;
          name: string;
          requested_at: string;
          username: string;
        }[];
      };
      my_message_files_to_remove: {
        Args: never;
        Returns: {
          path: string;
        }[];
      };
      my_notifications: {
        Args: never;
        Returns: {
          actor_avatar: string | null;
          actor_id: string;
          actor_name: string;
          created_at: string;
          excerpt: string | null;
          id: string;
          kind: string;
          post_id: string | null;
          post_media: string | null;
          read_at: string | null;
          request_open: boolean;
        }[];
      };
      my_coaches: {
        Args: Record<PropertyKey, never>;
        Returns: {
          avatar_url: string;
          coach_id: string;
          name: string;
          since: string;
          status: Database["public"]["Enums"]["membership_status"];
          username: string;
        }[];
      };
      my_staff_invitations: {
        Args: Record<PropertyKey, never>;
        Returns: {
          business_kind: Database["public"]["Enums"]["business_kind"];
          facility_id: string;
          facility_name: string;
          invite_id: string;
          invited_at: string;
          invited_by_name: string;
          role: Database["public"]["Enums"]["facility_role"];
        }[];
      };
      my_contact_suggestions: {
        Args: Record<PropertyKey, never>;
        Returns: {
          contact_id: string;
          facility_id: string;
          facility_name: string;
          links_at_once: boolean;
          record_name: string;
        }[];
      };
      my_legal_acceptances: {
        Args: Record<PropertyKey, never>;
        Returns: {
          accepted_at: string;
          document: string;
          version: string;
        }[];
      };
      my_memberships: {
        Args: Record<PropertyKey, never>;
        Returns: {
          broadcasts_muted: boolean;
          facility_id: string;
          facility_name: string;
          joined_at: string;
          logo_url: string;
          pass_valid_until: string;
          registry_type: Database["public"]["Enums"]["registry_type"];
          slug: string;
          standing: string;
        }[];
      };
      new_qr_token: { Args: Record<PropertyKey, never>; Returns: string };
      open_business_conversation: {
        Args: { p_facility_id: string; p_user_id: string };
        Returns: string;
      };
      open_direct_conversation: {
        Args: { p_other_user_id: string };
        Returns: string;
      };
      payments_mode: { Args: Record<PropertyKey, never>; Returns: string };
      post_likers: {
        Args: { p_post: string };
        Returns: {
          avatar_url: string;
          id: string;
          liked_at: string;
          name: string;
          username: string;
        }[];
      };
      profile_summary: {
        Args: { p_user: string };
        Returns: {
          avatar_url: string;
          bio: string;
          can_view: boolean;
          city: string;
          cover_url: string;
          follow_status: string;
          followers: number;
          following: number;
          friends: number;
          friendship: string;
          id: string;
          is_private: boolean;
          mutual_friends: number;
          name: string;
          posts: number;
          sports: string[];
          username: string;
          website_url: string;
        }[];
      };
      react_to_message: {
        Args: { p_emoji: string | null; p_message_id: string };
        Returns: undefined;
      };
      record_payment_webhook_event: {
        Args: {
          p_event_id: string;
          p_event_type: string;
          p_payload: Json;
          p_provider: Database["public"]["Enums"]["payment_provider"];
        };
        Returns: boolean;
      };
      redeem_qr_code: { Args: { p_token: string }; Returns: Json };
      refund_payment_order: {
        Args: { p_order_id: string; p_reason: string };
        Returns: {
          base_amount_php: number;
          billing_kind: string;
          checkout_url: string | null;
          created_at: string | null;
          currency: string;
          duration_days: number | null;
          facility_id: string;
          failure_reason: string | null;
          id: string;
          idempotency_key: string;
          paid_at: string | null;
          pass_id: string | null;
          product_id: string | null;
          product_name: string | null;
          provider: Database["public"]["Enums"]["payment_provider"];
          provider_ref: string | null;
          service_fee_php: number;
          sku: string;
          status: Database["public"]["Enums"]["payment_order_status"];
          total_php: number;
          updated_at: string | null;
          user_id: string;
        };
        SetofOptions: {
          from: "*";
          to: "payment_orders";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      remove_demo_workspaces: {
        Args: Record<PropertyKey, never>;
        Returns: number;
      };
      remove_facility_staff: {
        Args: { p_facility_id: string; p_user_id: string };
        Returns: undefined;
      };
      remove_friend: { Args: { p_user: string }; Returns: undefined };
      reopen_facility: { Args: { p_facility_id: string }; Returns: undefined };
      report_content: {
        Args: {
          p_details?: string;
          p_kind: string;
          p_reason: string;
          p_target_id: string;
        };
        Returns: number;
      };
      request_live_payouts: { Args: { p_facility_id: string }; Returns: string };
      resolve_qr_code: { Args: { p_token: string }; Returns: Json };
      problem_report_inbox: {
        Args: {
          p_before?: number;
          p_limit?: number;
          p_status?: Database["public"]["Enums"]["problem_report_status"];
        };
        Returns: {
          context: Json;
          created_at: string;
          facility_id: string;
          facility_name: string;
          handled_at: string;
          id: number;
          message: string;
          reporter_email: string;
          reporter_name: string;
          reporter_username: string;
          source: string;
          status: Database["public"]["Enums"]["problem_report_status"];
          topic: string;
        }[];
      };
      register_push_token: {
        Args: { p_platform: string; p_token: string };
        Returns: undefined;
      };
      register_for_event: {
        Args: { p_category?: string; p_event_id: string };
        Returns: string;
      };
      respond_coach_invite: {
        Args: { p_accept: boolean; p_coach_id: string };
        Returns: Database["public"]["Enums"]["membership_status"];
      };
      respond_friend_request: {
        Args: { p_accept: boolean; p_user: string };
        Returns: string;
      };
      reverse_desk_payment: { Args: { p_payment_id: string }; Returns: string };
      rotate_qr_code: {
        Args: {
          p_kind: Database["public"]["Enums"]["qr_kind"];
          p_target?: string;
        };
        Returns: Json;
      };
      run_all_automations: { Args: Record<PropertyKey, never>; Returns: number };
      run_automations: { Args: { p_facility_id: string }; Returns: number };
      sell_pass_at_desk: {
        Args: {
          p_facility_id: string;
          p_method: string;
          p_payer_name?: string;
          p_product_id: string;
          p_user_id: string;
        };
        Returns: Json;
      };
      send_crm_broadcast: {
        Args: {
          p_audience: string;
          p_badge_text?: string;
          p_body: string;
          p_facility_id: string;
          p_promo_code?: string;
          p_segment_key?: string;
          p_suite_mode: string;
          p_target_user_id?: string;
          p_title: string;
        };
        Returns: {
          audience: string;
          badge_text: string | null;
          body: string;
          created_at: string | null;
          created_by: string;
          facility_id: string;
          id: string;
          promo_code: string | null;
          recipient_count: number;
          segment_id: string | null;
          suite_mode: string;
          target_user_id: string | null;
          title: string;
        };
        SetofOptions: {
          from: "*";
          to: "crm_broadcasts";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      send_friend_request: { Args: { p_user: string }; Returns: string };
      set_class_attendance: {
        Args: { p_booking_id: string; p_present: boolean };
        Returns: undefined;
      };
      set_content_report_status: {
        Args: {
          p_id: number;
          p_status: Database["public"]["Enums"]["problem_report_status"];
        };
        Returns: undefined;
      };
      set_event_attendance: {
        Args: { p_event_id: string; p_present: boolean; p_user_id: string };
        Returns: string;
      };
      set_venue_broadcasts_muted: {
        Args: { p_facility_id: string; p_muted: boolean };
        Returns: undefined;
      };
      set_walk_in_attendance: {
        Args: { p_entry_id: string; p_present: boolean };
        Returns: undefined;
      };
      settle_payment_order: {
        Args: {
          p_order_id: string;
          p_paid_amount: number;
          p_provider: Database["public"]["Enums"]["payment_provider"];
          p_provider_ref: string;
        };
        Returns: {
          base_amount_php: number;
          billing_kind: string;
          checkout_url: string | null;
          created_at: string | null;
          currency: string;
          duration_days: number | null;
          facility_id: string;
          failure_reason: string | null;
          id: string;
          idempotency_key: string;
          paid_at: string | null;
          pass_id: string | null;
          product_id: string | null;
          product_name: string | null;
          provider: Database["public"]["Enums"]["payment_provider"];
          provider_ref: string | null;
          service_fee_php: number;
          sku: string;
          status: Database["public"]["Enums"]["payment_order_status"];
          total_php: number;
          updated_at: string | null;
          user_id: string;
        };
        SetofOptions: {
          from: "*";
          to: "payment_orders";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      slugify: { Args: { p_text: string }; Returns: string };
      staff_book_class: {
        Args: {
          p_contact_id?: string;
          p_name: string;
          p_session_id: string;
          p_user_id?: string;
        };
        Returns: string;
      };
      take_down_reported_content: { Args: { p_id: number }; Returns: undefined };
      totp_code: {
        Args: { p_counter: number; p_secret: string };
        Returns: string;
      };
      transfer_facility_ownership: {
        Args: { p_facility_id: string; p_new_owner: string };
        Returns: undefined;
      };
      respond_staff_invite: {
        Args: { p_accept: boolean; p_invite_id: string };
        Returns: string;
      };
      search_people: {
        Args: { p_query: string };
        Returns: {
          avatar_url: string | null;
          follow_status: string;
          id: string;
          is_private: boolean;
          name: string;
          username: string | null;
        }[];
      };
      set_disappearing_messages: {
        Args: { p_conversation_id: string; p_seconds: number | null };
        Returns: undefined;
      };
      set_problem_report_status: {
        Args: {
          p_id: number;
          p_status: Database["public"]["Enums"]["problem_report_status"];
        };
        Returns: undefined;
      };
      submit_problem_report: {
        Args: {
          p_context?: Json;
          p_facility_id?: string;
          p_may_contact?: boolean;
          p_message: string;
          p_source: string;
          p_topic: string;
        };
        Returns: number;
      };
      unblock_user: { Args: { p_user_id: string }; Returns: undefined };
      unregister_push_token: {
        Args: { p_token: string };
        Returns: undefined;
      };
      unsend_message: { Args: { p_message_id: string }; Returns: undefined };
      upcoming_events: {
        Args: { p_facility_id?: string };
        Returns: {
          categories: string[];
          description: string;
          ends_at: string;
          entry_fee_php: number;
          facility_id: string;
          host_name: string;
          id: string;
          my_category: string;
          my_status: string;
          places_left: number;
          sport: string;
          starts_at: string;
          title: string;
        }[];
      };
      venue_recent_checkins: {
        Args: { p_facility_ids: string[] };
        Returns: {
          facility_id: string;
          recent: number;
        }[];
      };
      verify_pass_code: {
        Args: { p_at?: string; p_code: string; p_pass_id: string };
        Returns: Json;
      };
    };
    Enums: {
      booking_status: "CONFIRMED" | "CANCELLED";
      business_kind: "GYM" | "STUDIO" | "CLUB" | "COACH" | "ORGANIZER";
      business_post_status: "SCHEDULED" | "PUBLISHED" | "ARCHIVED";
      conversation_kind: "DIRECT" | "GROUP" | "FACILITY";
      event_status: "DRAFT" | "PUBLISHED" | "CANCELLED";
      facility_role: "OWNER" | "ADMIN" | "STAFF" | "COACH";
      membership_status: "ACTIVE" | "CANCELLED" | "PENDING";
      pass_status: "ACTIVE" | "EXPIRED" | "REVOKED";
      payment_order_status: "PENDING" | "PAID" | "EXPIRED" | "FAILED" | "REFUNDED";
      problem_report_status: "NEW" | "SEEN" | "RESOLVED";
      payment_provider: "XENDIT" | "STRIPE" | "MAYA";
      qr_kind: "USER" | "COACH" | "ORGANIZER" | "FACILITY" | "EVENT";
      registry_type: "COMMERCIAL" | "COMMUNITY";
      scan_status: "GRANTED" | "DENIED";
      sender_kind: "USER" | "FACILITY";
      subscription_plan: "FREE" | "PRO";
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    keyof (DefaultSchema["Tables"] & DefaultSchema["Views"]) | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    keyof DefaultSchema["CompositeTypes"] | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {
      booking_status: ["CONFIRMED", "CANCELLED"],
      business_kind: ["GYM", "STUDIO", "CLUB", "COACH", "ORGANIZER"],
      business_post_status: ["SCHEDULED", "PUBLISHED", "ARCHIVED"],
      conversation_kind: ["DIRECT", "GROUP", "FACILITY"],
      event_status: ["DRAFT", "PUBLISHED", "CANCELLED"],
      facility_role: ["OWNER", "ADMIN", "STAFF", "COACH"],
      membership_status: ["ACTIVE", "CANCELLED", "PENDING"],
      pass_status: ["ACTIVE", "EXPIRED", "REVOKED"],
      payment_order_status: ["PENDING", "PAID", "EXPIRED", "FAILED", "REFUNDED"],
      problem_report_status: ["NEW", "SEEN", "RESOLVED"],
      payment_provider: ["XENDIT", "STRIPE", "MAYA"],
      qr_kind: ["USER", "COACH", "ORGANIZER", "FACILITY", "EVENT"],
      registry_type: ["COMMERCIAL", "COMMUNITY"],
      scan_status: ["GRANTED", "DENIED"],
      sender_kind: ["USER", "FACILITY"],
      subscription_plan: ["FREE", "PRO"],
    },
  },
} as const;
