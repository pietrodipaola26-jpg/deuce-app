export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  public: {
    Tables: {
      app_settings: {
        Row: {
          key: string
          updated_at: string
          value: Json
        }
        Insert: {
          key: string
          updated_at?: string
          value: Json
        }
        Update: {
          key?: string
          updated_at?: string
          value?: Json
        }
        Relationships: []
      }
      attendance_reports: {
        Row: {
          created_at: string
          game_id: string
          reporter_id: string
          state: Database["public"]["Enums"]["attendance"]
          subject_id: string
        }
        Insert: {
          created_at?: string
          game_id: string
          reporter_id: string
          state: Database["public"]["Enums"]["attendance"]
          subject_id: string
        }
        Update: {
          created_at?: string
          game_id?: string
          reporter_id?: string
          state?: Database["public"]["Enums"]["attendance"]
          subject_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "attendance_reports_game_id_fkey"
            columns: ["game_id"]
            isOneToOne: false
            referencedRelation: "games"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "attendance_reports_reporter_id_fkey"
            columns: ["reporter_id"]
            isOneToOne: false
            referencedRelation: "player_stats"
            referencedColumns: ["player_id"]
          },
          {
            foreignKeyName: "attendance_reports_reporter_id_fkey"
            columns: ["reporter_id"]
            isOneToOne: false
            referencedRelation: "player_stats_full"
            referencedColumns: ["player_id"]
          },
          {
            foreignKeyName: "attendance_reports_reporter_id_fkey"
            columns: ["reporter_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "attendance_reports_subject_id_fkey"
            columns: ["subject_id"]
            isOneToOne: false
            referencedRelation: "player_stats"
            referencedColumns: ["player_id"]
          },
          {
            foreignKeyName: "attendance_reports_subject_id_fkey"
            columns: ["subject_id"]
            isOneToOne: false
            referencedRelation: "player_stats_full"
            referencedColumns: ["player_id"]
          },
          {
            foreignKeyName: "attendance_reports_subject_id_fkey"
            columns: ["subject_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      blocked_emails: {
        Row: {
          blocked_at: string
          email: string
          reason: string
        }
        Insert: {
          blocked_at?: string
          email: string
          reason: string
        }
        Update: {
          blocked_at?: string
          email?: string
          reason?: string
        }
        Relationships: []
      }
      blocks: {
        Row: {
          blocked_id: string
          blocker_id: string
          created_at: string
        }
        Insert: {
          blocked_id: string
          blocker_id: string
          created_at?: string
        }
        Update: {
          blocked_id?: string
          blocker_id?: string
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "blocks_blocked_id_fkey"
            columns: ["blocked_id"]
            isOneToOne: false
            referencedRelation: "player_stats"
            referencedColumns: ["player_id"]
          },
          {
            foreignKeyName: "blocks_blocked_id_fkey"
            columns: ["blocked_id"]
            isOneToOne: false
            referencedRelation: "player_stats_full"
            referencedColumns: ["player_id"]
          },
          {
            foreignKeyName: "blocks_blocked_id_fkey"
            columns: ["blocked_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "blocks_blocker_id_fkey"
            columns: ["blocker_id"]
            isOneToOne: false
            referencedRelation: "player_stats"
            referencedColumns: ["player_id"]
          },
          {
            foreignKeyName: "blocks_blocker_id_fkey"
            columns: ["blocker_id"]
            isOneToOne: false
            referencedRelation: "player_stats_full"
            referencedColumns: ["player_id"]
          },
          {
            foreignKeyName: "blocks_blocker_id_fkey"
            columns: ["blocker_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      communities: {
        Row: {
          city: string
          created_at: string
          id: string
          is_sandbox: boolean
          name: string
          slug: string
          timezone: string
        }
        Insert: {
          city: string
          created_at?: string
          id?: string
          is_sandbox?: boolean
          name: string
          slug: string
          timezone?: string
        }
        Update: {
          city?: string
          created_at?: string
          id?: string
          is_sandbox?: boolean
          name?: string
          slug?: string
          timezone?: string
        }
        Relationships: []
      }
      community_domains: {
        Row: {
          account_type: Database["public"]["Enums"]["account_type"]
          community_id: string
          created_at: string
          domain: string
        }
        Insert: {
          account_type?: Database["public"]["Enums"]["account_type"]
          community_id: string
          created_at?: string
          domain: string
        }
        Update: {
          account_type?: Database["public"]["Enums"]["account_type"]
          community_id?: string
          created_at?: string
          domain?: string
        }
        Relationships: [
          {
            foreignKeyName: "community_domains_community_id_fkey"
            columns: ["community_id"]
            isOneToOne: false
            referencedRelation: "communities"
            referencedColumns: ["id"]
          },
        ]
      }
      error_log: {
        Row: {
          fingerprint: string
          first_seen: string
          last_seen: string
          message: string
          method: string | null
          notified_at: string | null
          occurrences: number
          route: string
          route_type: string | null
          source: string
        }
        Insert: {
          fingerprint: string
          first_seen?: string
          last_seen?: string
          message: string
          method?: string | null
          notified_at?: string | null
          occurrences?: number
          route: string
          route_type?: string | null
          source?: string
        }
        Update: {
          fingerprint?: string
          first_seen?: string
          last_seen?: string
          message?: string
          method?: string | null
          notified_at?: string | null
          occurrences?: number
          route?: string
          route_type?: string | null
          source?: string
        }
        Relationships: []
      }
      event_counts: {
        Row: {
          count: number
          day: string
          name: string
        }
        Insert: {
          count?: number
          day: string
          name: string
        }
        Update: {
          count?: number
          day?: string
          name?: string
        }
        Relationships: []
      }
      event_removals: {
        Row: {
          event_id: string
          player_id: string
          reason: string | null
          removed_at: string
        }
        Insert: {
          event_id: string
          player_id: string
          reason?: string | null
          removed_at?: string
        }
        Update: {
          event_id?: string
          player_id?: string
          reason?: string | null
          removed_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "event_removals_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "org_events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_removals_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "player_stats"
            referencedColumns: ["player_id"]
          },
          {
            foreignKeyName: "event_removals_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "player_stats_full"
            referencedColumns: ["player_id"]
          },
          {
            foreignKeyName: "event_removals_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      feedback: {
        Row: {
          author_id: string | null
          body: string
          created_at: string
          id: string
          page: string | null
          read_at: string | null
          read_by: string | null
        }
        Insert: {
          author_id?: string | null
          body: string
          created_at?: string
          id?: string
          page?: string | null
          read_at?: string | null
          read_by?: string | null
        }
        Update: {
          author_id?: string | null
          body?: string
          created_at?: string
          id?: string
          page?: string | null
          read_at?: string | null
          read_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "feedback_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "player_stats"
            referencedColumns: ["player_id"]
          },
          {
            foreignKeyName: "feedback_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "player_stats_full"
            referencedColumns: ["player_id"]
          },
          {
            foreignKeyName: "feedback_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "feedback_read_by_fkey"
            columns: ["read_by"]
            isOneToOne: false
            referencedRelation: "player_stats"
            referencedColumns: ["player_id"]
          },
          {
            foreignKeyName: "feedback_read_by_fkey"
            columns: ["read_by"]
            isOneToOne: false
            referencedRelation: "player_stats_full"
            referencedColumns: ["player_id"]
          },
          {
            foreignKeyName: "feedback_read_by_fkey"
            columns: ["read_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      game_answers: {
        Row: {
          answered_at: string
          game_id: string
          happened: boolean
          player_id: string
        }
        Insert: {
          answered_at?: string
          game_id: string
          happened: boolean
          player_id: string
        }
        Update: {
          answered_at?: string
          game_id?: string
          happened?: boolean
          player_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "game_answers_game_id_fkey"
            columns: ["game_id"]
            isOneToOne: false
            referencedRelation: "games"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "game_answers_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "player_stats"
            referencedColumns: ["player_id"]
          },
          {
            foreignKeyName: "game_answers_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "player_stats_full"
            referencedColumns: ["player_id"]
          },
          {
            foreignKeyName: "game_answers_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      game_change_log: {
        Row: {
          changed_at: string
          changed_by: string | null
          field: string
          game_id: string
          id: number
          new_value: string
          old_value: string
          players_in: number
        }
        Insert: {
          changed_at?: string
          changed_by?: string | null
          field: string
          game_id: string
          id?: never
          new_value: string
          old_value: string
          players_in: number
        }
        Update: {
          changed_at?: string
          changed_by?: string | null
          field?: string
          game_id?: string
          id?: never
          new_value?: string
          old_value?: string
          players_in?: number
        }
        Relationships: [
          {
            foreignKeyName: "game_change_log_changed_by_fkey"
            columns: ["changed_by"]
            isOneToOne: false
            referencedRelation: "player_stats"
            referencedColumns: ["player_id"]
          },
          {
            foreignKeyName: "game_change_log_changed_by_fkey"
            columns: ["changed_by"]
            isOneToOne: false
            referencedRelation: "player_stats_full"
            referencedColumns: ["player_id"]
          },
          {
            foreignKeyName: "game_change_log_changed_by_fkey"
            columns: ["changed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "game_change_log_game_id_fkey"
            columns: ["game_id"]
            isOneToOne: false
            referencedRelation: "games"
            referencedColumns: ["id"]
          },
        ]
      }
      game_players: {
        Row: {
          attendance: Database["public"]["Enums"]["attendance"]
          game_id: string
          is_host: boolean
          joined_at: string
          player_id: string
        }
        Insert: {
          attendance?: Database["public"]["Enums"]["attendance"]
          game_id: string
          is_host?: boolean
          joined_at?: string
          player_id: string
        }
        Update: {
          attendance?: Database["public"]["Enums"]["attendance"]
          game_id?: string
          is_host?: boolean
          joined_at?: string
          player_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "game_players_game_id_fkey"
            columns: ["game_id"]
            isOneToOne: false
            referencedRelation: "games"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "game_players_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "player_stats"
            referencedColumns: ["player_id"]
          },
          {
            foreignKeyName: "game_players_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "player_stats_full"
            referencedColumns: ["player_id"]
          },
          {
            foreignKeyName: "game_players_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      game_removals: {
        Row: {
          game_id: string
          player_id: string
          reason: string | null
          removed_at: string
        }
        Insert: {
          game_id: string
          player_id: string
          reason?: string | null
          removed_at?: string
        }
        Update: {
          game_id?: string
          player_id?: string
          reason?: string | null
          removed_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "game_removals_game_id_fkey"
            columns: ["game_id"]
            isOneToOne: false
            referencedRelation: "games"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "game_removals_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "player_stats"
            referencedColumns: ["player_id"]
          },
          {
            foreignKeyName: "game_removals_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "player_stats_full"
            referencedColumns: ["player_id"]
          },
          {
            foreignKeyName: "game_removals_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      game_views: {
        Row: {
          day: string
          game_id: string
          views: number
        }
        Insert: {
          day: string
          game_id: string
          views?: number
        }
        Update: {
          day?: string
          game_id?: string
          views?: number
        }
        Relationships: [
          {
            foreignKeyName: "game_views_game_id_fkey"
            columns: ["game_id"]
            isOneToOne: false
            referencedRelation: "games"
            referencedColumns: ["id"]
          },
        ]
      }
      games: {
        Row: {
          cancelled_at: string | null
          cancelled_by_moderator: boolean
          cancelled_reason: string | null
          community_id: string
          completed_at: string | null
          court_booked: boolean
          created_at: string
          event_id: string | null
          filled_at: string | null
          host_id: string
          id: string
          indoor: boolean
          level_max: number
          level_min: number
          minutes: number
          not_played_at: string | null
          note: string | null
          price_cents: number
          provides: string[]
          sport: Database["public"]["Enums"]["sport"]
          spots: number
          starts_at: string
          status: Database["public"]["Enums"]["game_status"]
          surface: Database["public"]["Enums"]["surface"]
          taken: number
          terms_changed_at: string | null
          title: string | null
          updated_at: string
          venue_id: string
          waiting: number
          host_organiser: {
            acronym: string
            active_event_cap: number
            bio: string | null
            created_at: string
            id: string
            name: string
            terms_accepted_at: string
            terms_version: string
            tint: number | null
            updated_at: string
          } | null
        }
        Insert: {
          cancelled_at?: string | null
          cancelled_by_moderator?: boolean
          cancelled_reason?: string | null
          community_id: string
          completed_at?: string | null
          court_booked: boolean
          created_at?: string
          event_id?: string | null
          filled_at?: string | null
          host_id: string
          id?: string
          indoor?: boolean
          level_max: number
          level_min: number
          minutes: number
          not_played_at?: string | null
          note?: string | null
          price_cents: number
          provides?: string[]
          sport: Database["public"]["Enums"]["sport"]
          spots: number
          starts_at: string
          status?: Database["public"]["Enums"]["game_status"]
          surface: Database["public"]["Enums"]["surface"]
          taken?: number
          terms_changed_at?: string | null
          title?: string | null
          updated_at?: string
          venue_id: string
          waiting?: number
        }
        Update: {
          cancelled_at?: string | null
          cancelled_by_moderator?: boolean
          cancelled_reason?: string | null
          community_id?: string
          completed_at?: string | null
          court_booked?: boolean
          created_at?: string
          event_id?: string | null
          filled_at?: string | null
          host_id?: string
          id?: string
          indoor?: boolean
          level_max?: number
          level_min?: number
          minutes?: number
          not_played_at?: string | null
          note?: string | null
          price_cents?: number
          provides?: string[]
          sport?: Database["public"]["Enums"]["sport"]
          spots?: number
          starts_at?: string
          status?: Database["public"]["Enums"]["game_status"]
          surface?: Database["public"]["Enums"]["surface"]
          taken?: number
          terms_changed_at?: string | null
          title?: string | null
          updated_at?: string
          venue_id?: string
          waiting?: number
        }
        Relationships: [
          {
            foreignKeyName: "games_community_id_fkey"
            columns: ["community_id"]
            isOneToOne: false
            referencedRelation: "communities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "games_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "org_events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "games_host_id_fkey"
            columns: ["host_id"]
            isOneToOne: false
            referencedRelation: "player_stats"
            referencedColumns: ["player_id"]
          },
          {
            foreignKeyName: "games_host_id_fkey"
            columns: ["host_id"]
            isOneToOne: false
            referencedRelation: "player_stats_full"
            referencedColumns: ["player_id"]
          },
          {
            foreignKeyName: "games_host_id_fkey"
            columns: ["host_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "games_venue_id_fkey"
            columns: ["venue_id"]
            isOneToOne: false
            referencedRelation: "venues"
            referencedColumns: ["id"]
          },
        ]
      }
      messages: {
        Row: {
          body: string
          created_at: string
          game_id: string
          id: string
          is_system: boolean
          removed_at: string | null
          sender_id: string | null
        }
        Insert: {
          body: string
          created_at?: string
          game_id: string
          id?: string
          is_system?: boolean
          removed_at?: string | null
          sender_id?: string | null
        }
        Update: {
          body?: string
          created_at?: string
          game_id?: string
          id?: string
          is_system?: boolean
          removed_at?: string | null
          sender_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "messages_game_id_fkey"
            columns: ["game_id"]
            isOneToOne: false
            referencedRelation: "games"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "messages_sender_id_fkey"
            columns: ["sender_id"]
            isOneToOne: false
            referencedRelation: "player_stats"
            referencedColumns: ["player_id"]
          },
          {
            foreignKeyName: "messages_sender_id_fkey"
            columns: ["sender_id"]
            isOneToOne: false
            referencedRelation: "player_stats_full"
            referencedColumns: ["player_id"]
          },
          {
            foreignKeyName: "messages_sender_id_fkey"
            columns: ["sender_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      moderation_log: {
        Row: {
          action: string
          actor_id: string | null
          created_at: string
          detail: string | null
          game_id: string | null
          id: string
          outcome: string | null
          reason: string
          report_id: string | null
          subject_id: string | null
        }
        Insert: {
          action: string
          actor_id?: string | null
          created_at?: string
          detail?: string | null
          game_id?: string | null
          id?: string
          outcome?: string | null
          reason: string
          report_id?: string | null
          subject_id?: string | null
        }
        Update: {
          action?: string
          actor_id?: string | null
          created_at?: string
          detail?: string | null
          game_id?: string | null
          id?: string
          outcome?: string | null
          reason?: string
          report_id?: string | null
          subject_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "moderation_log_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "player_stats"
            referencedColumns: ["player_id"]
          },
          {
            foreignKeyName: "moderation_log_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "player_stats_full"
            referencedColumns: ["player_id"]
          },
          {
            foreignKeyName: "moderation_log_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "moderation_log_game_id_fkey"
            columns: ["game_id"]
            isOneToOne: false
            referencedRelation: "games"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "moderation_log_report_id_fkey"
            columns: ["report_id"]
            isOneToOne: false
            referencedRelation: "reports"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "moderation_log_subject_id_fkey"
            columns: ["subject_id"]
            isOneToOne: false
            referencedRelation: "player_stats"
            referencedColumns: ["player_id"]
          },
          {
            foreignKeyName: "moderation_log_subject_id_fkey"
            columns: ["subject_id"]
            isOneToOne: false
            referencedRelation: "player_stats_full"
            referencedColumns: ["player_id"]
          },
          {
            foreignKeyName: "moderation_log_subject_id_fkey"
            columns: ["subject_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          actor_id: string | null
          body: string
          created_at: string
          event_id: string | null
          game_id: string | null
          id: string
          kind: Database["public"]["Enums"]["notification_kind"]
          read_at: string | null
          user_id: string
        }
        Insert: {
          actor_id?: string | null
          body: string
          created_at?: string
          event_id?: string | null
          game_id?: string | null
          id?: string
          kind: Database["public"]["Enums"]["notification_kind"]
          read_at?: string | null
          user_id: string
        }
        Update: {
          actor_id?: string | null
          body?: string
          created_at?: string
          event_id?: string | null
          game_id?: string | null
          id?: string
          kind?: Database["public"]["Enums"]["notification_kind"]
          read_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "player_stats"
            referencedColumns: ["player_id"]
          },
          {
            foreignKeyName: "notifications_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "player_stats_full"
            referencedColumns: ["player_id"]
          },
          {
            foreignKeyName: "notifications_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notifications_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "org_events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notifications_game_id_fkey"
            columns: ["game_id"]
            isOneToOne: false
            referencedRelation: "games"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notifications_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "player_stats"
            referencedColumns: ["player_id"]
          },
          {
            foreignKeyName: "notifications_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "player_stats_full"
            referencedColumns: ["player_id"]
          },
          {
            foreignKeyName: "notifications_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      org_events: {
        Row: {
          cancelled_at: string | null
          created_at: string
          description: string
          id: string
          organiser_id: string
          rules: string | null
          title: string | null
          updated_at: string
          visibility: string
        }
        Insert: {
          cancelled_at?: string | null
          created_at?: string
          description: string
          id?: string
          organiser_id: string
          rules?: string | null
          title?: string | null
          updated_at?: string
          visibility: string
        }
        Update: {
          cancelled_at?: string | null
          created_at?: string
          description?: string
          id?: string
          organiser_id?: string
          rules?: string | null
          title?: string | null
          updated_at?: string
          visibility?: string
        }
        Relationships: [
          {
            foreignKeyName: "org_events_organiser_id_fkey"
            columns: ["organiser_id"]
            isOneToOne: false
            referencedRelation: "player_stats"
            referencedColumns: ["player_id"]
          },
          {
            foreignKeyName: "org_events_organiser_id_fkey"
            columns: ["organiser_id"]
            isOneToOne: false
            referencedRelation: "player_stats_full"
            referencedColumns: ["player_id"]
          },
          {
            foreignKeyName: "org_events_organiser_id_fkey"
            columns: ["organiser_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      org_members: {
        Row: {
          joined_at: string | null
          organiser_id: string
          player_id: string
          requested_at: string
          status: string
        }
        Insert: {
          joined_at?: string | null
          organiser_id: string
          player_id: string
          requested_at?: string
          status: string
        }
        Update: {
          joined_at?: string | null
          organiser_id?: string
          player_id?: string
          requested_at?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "org_members_organiser_id_fkey"
            columns: ["organiser_id"]
            isOneToOne: false
            referencedRelation: "organisers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "org_members_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "player_stats"
            referencedColumns: ["player_id"]
          },
          {
            foreignKeyName: "org_members_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "player_stats_full"
            referencedColumns: ["player_id"]
          },
          {
            foreignKeyName: "org_members_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      organisers: {
        Row: {
          acronym: string
          active_event_cap: number
          bio: string | null
          created_at: string
          id: string
          name: string
          terms_accepted_at: string
          terms_version: string
          tint: number | null
          updated_at: string
        }
        Insert: {
          acronym: string
          active_event_cap?: number
          bio?: string | null
          created_at?: string
          id: string
          name: string
          terms_accepted_at: string
          terms_version: string
          tint?: number | null
          updated_at?: string
        }
        Update: {
          acronym?: string
          active_event_cap?: number
          bio?: string | null
          created_at?: string
          id?: string
          name?: string
          terms_accepted_at?: string
          terms_version?: string
          tint?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "organisers_id_fkey"
            columns: ["id"]
            isOneToOne: true
            referencedRelation: "player_stats"
            referencedColumns: ["player_id"]
          },
          {
            foreignKeyName: "organisers_id_fkey"
            columns: ["id"]
            isOneToOne: true
            referencedRelation: "player_stats_full"
            referencedColumns: ["player_id"]
          },
          {
            foreignKeyName: "organisers_id_fkey"
            columns: ["id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          account_type: Database["public"]["Enums"]["account_type"]
          age_confirmed_at: string | null
          banned_at: string | null
          banned_reason: string | null
          bio: string | null
          closed_at: string | null
          community_id: string
          created_at: string
          first_name: string | null
          id: string
          is_moderator: boolean
          languages: string[]
          last_name: string | null
          onboarded_at: string | null
          padel_level: number | null
          programme: string | null
          reports_seen_at: string | null
          study_year: string | null
          suspended_at: string | null
          suspended_reason: string | null
          tennis_level: number | null
          terms_accepted_at: string | null
          tint: number
          updated_at: string
        }
        Insert: {
          account_type?: Database["public"]["Enums"]["account_type"]
          age_confirmed_at?: string | null
          banned_at?: string | null
          banned_reason?: string | null
          bio?: string | null
          closed_at?: string | null
          community_id: string
          created_at?: string
          first_name?: string | null
          id: string
          is_moderator?: boolean
          languages?: string[]
          last_name?: string | null
          onboarded_at?: string | null
          padel_level?: number | null
          programme?: string | null
          reports_seen_at?: string | null
          study_year?: string | null
          suspended_at?: string | null
          suspended_reason?: string | null
          tennis_level?: number | null
          terms_accepted_at?: string | null
          tint?: number
          updated_at?: string
        }
        Update: {
          account_type?: Database["public"]["Enums"]["account_type"]
          age_confirmed_at?: string | null
          banned_at?: string | null
          banned_reason?: string | null
          bio?: string | null
          closed_at?: string | null
          community_id?: string
          created_at?: string
          first_name?: string | null
          id?: string
          is_moderator?: boolean
          languages?: string[]
          last_name?: string | null
          onboarded_at?: string | null
          padel_level?: number | null
          programme?: string | null
          reports_seen_at?: string | null
          study_year?: string | null
          suspended_at?: string | null
          suspended_reason?: string | null
          tennis_level?: number | null
          terms_accepted_at?: string | null
          tint?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "profiles_community_id_fkey"
            columns: ["community_id"]
            isOneToOne: false
            referencedRelation: "communities"
            referencedColumns: ["id"]
          },
        ]
      }
      push_tokens: {
        Row: {
          created_at: string
          token: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          token: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          token?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "push_tokens_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "player_stats"
            referencedColumns: ["player_id"]
          },
          {
            foreignKeyName: "push_tokens_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "player_stats_full"
            referencedColumns: ["player_id"]
          },
          {
            foreignKeyName: "push_tokens_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      ratings: {
        Row: {
          created_at: string
          game_id: string
          ratee_id: string
          rater_id: string
          signal: Database["public"]["Enums"]["level_signal"]
          stars: number
        }
        Insert: {
          created_at?: string
          game_id: string
          ratee_id: string
          rater_id: string
          signal?: Database["public"]["Enums"]["level_signal"]
          stars: number
        }
        Update: {
          created_at?: string
          game_id?: string
          ratee_id?: string
          rater_id?: string
          signal?: Database["public"]["Enums"]["level_signal"]
          stars?: number
        }
        Relationships: [
          {
            foreignKeyName: "ratings_game_id_fkey"
            columns: ["game_id"]
            isOneToOne: false
            referencedRelation: "games"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ratings_ratee_id_fkey"
            columns: ["ratee_id"]
            isOneToOne: false
            referencedRelation: "player_stats"
            referencedColumns: ["player_id"]
          },
          {
            foreignKeyName: "ratings_ratee_id_fkey"
            columns: ["ratee_id"]
            isOneToOne: false
            referencedRelation: "player_stats_full"
            referencedColumns: ["player_id"]
          },
          {
            foreignKeyName: "ratings_ratee_id_fkey"
            columns: ["ratee_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ratings_rater_id_fkey"
            columns: ["rater_id"]
            isOneToOne: false
            referencedRelation: "player_stats"
            referencedColumns: ["player_id"]
          },
          {
            foreignKeyName: "ratings_rater_id_fkey"
            columns: ["rater_id"]
            isOneToOne: false
            referencedRelation: "player_stats_full"
            referencedColumns: ["player_id"]
          },
          {
            foreignKeyName: "ratings_rater_id_fkey"
            columns: ["rater_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      reports: {
        Row: {
          created_at: string
          detail: string | null
          game_id: string | null
          id: string
          outcome: Database["public"]["Enums"]["report_outcome"] | null
          reason: Database["public"]["Enums"]["report_reason"]
          reporter_id: string
          resolution_note: string | null
          resolved_at: string | null
          resolved_by: string | null
          status: Database["public"]["Enums"]["report_status"]
          subject_id: string
        }
        Insert: {
          created_at?: string
          detail?: string | null
          game_id?: string | null
          id?: string
          outcome?: Database["public"]["Enums"]["report_outcome"] | null
          reason: Database["public"]["Enums"]["report_reason"]
          reporter_id: string
          resolution_note?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
          status?: Database["public"]["Enums"]["report_status"]
          subject_id: string
        }
        Update: {
          created_at?: string
          detail?: string | null
          game_id?: string | null
          id?: string
          outcome?: Database["public"]["Enums"]["report_outcome"] | null
          reason?: Database["public"]["Enums"]["report_reason"]
          reporter_id?: string
          resolution_note?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
          status?: Database["public"]["Enums"]["report_status"]
          subject_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "reports_game_id_fkey"
            columns: ["game_id"]
            isOneToOne: false
            referencedRelation: "games"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reports_reporter_id_fkey"
            columns: ["reporter_id"]
            isOneToOne: false
            referencedRelation: "player_stats"
            referencedColumns: ["player_id"]
          },
          {
            foreignKeyName: "reports_reporter_id_fkey"
            columns: ["reporter_id"]
            isOneToOne: false
            referencedRelation: "player_stats_full"
            referencedColumns: ["player_id"]
          },
          {
            foreignKeyName: "reports_reporter_id_fkey"
            columns: ["reporter_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reports_resolved_by_fkey"
            columns: ["resolved_by"]
            isOneToOne: false
            referencedRelation: "player_stats"
            referencedColumns: ["player_id"]
          },
          {
            foreignKeyName: "reports_resolved_by_fkey"
            columns: ["resolved_by"]
            isOneToOne: false
            referencedRelation: "player_stats_full"
            referencedColumns: ["player_id"]
          },
          {
            foreignKeyName: "reports_resolved_by_fkey"
            columns: ["resolved_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reports_subject_id_fkey"
            columns: ["subject_id"]
            isOneToOne: false
            referencedRelation: "player_stats"
            referencedColumns: ["player_id"]
          },
          {
            foreignKeyName: "reports_subject_id_fkey"
            columns: ["subject_id"]
            isOneToOne: false
            referencedRelation: "player_stats_full"
            referencedColumns: ["player_id"]
          },
          {
            foreignKeyName: "reports_subject_id_fkey"
            columns: ["subject_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      venues: {
        Row: {
          address: string | null
          area: string
          booking_url: string | null
          city: string
          contact_source: string | null
          country: string
          covered_in_winter: boolean
          created_at: string
          created_by: string | null
          drive_minutes: number | null
          facilities: string[]
          has_indoor: boolean
          has_outdoor: boolean
          id: string
          is_active: boolean
          is_verified: boolean
          lat: number | null
          lon: number | null
          name: string
          phone: string | null
          surfaces: Database["public"]["Enums"]["surface"][]
          travel: string | null
        }
        Insert: {
          address?: string | null
          area: string
          booking_url?: string | null
          city?: string
          contact_source?: string | null
          country?: string
          covered_in_winter?: boolean
          created_at?: string
          created_by?: string | null
          drive_minutes?: number | null
          facilities?: string[]
          has_indoor?: boolean
          has_outdoor?: boolean
          id?: string
          is_active?: boolean
          is_verified?: boolean
          lat?: number | null
          lon?: number | null
          name: string
          phone?: string | null
          surfaces?: Database["public"]["Enums"]["surface"][]
          travel?: string | null
        }
        Update: {
          address?: string | null
          area?: string
          booking_url?: string | null
          city?: string
          contact_source?: string | null
          country?: string
          covered_in_winter?: boolean
          created_at?: string
          created_by?: string | null
          drive_minutes?: number | null
          facilities?: string[]
          has_indoor?: boolean
          has_outdoor?: boolean
          id?: string
          is_active?: boolean
          is_verified?: boolean
          lat?: number | null
          lon?: number | null
          name?: string
          phone?: string | null
          surfaces?: Database["public"]["Enums"]["surface"][]
          travel?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "venues_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "player_stats"
            referencedColumns: ["player_id"]
          },
          {
            foreignKeyName: "venues_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "player_stats_full"
            referencedColumns: ["player_id"]
          },
          {
            foreignKeyName: "venues_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      waitlist: {
        Row: {
          game_id: string
          joined_at: string
          player_id: string
        }
        Insert: {
          game_id: string
          joined_at?: string
          player_id: string
        }
        Update: {
          game_id?: string
          joined_at?: string
          player_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "waitlist_game_id_fkey"
            columns: ["game_id"]
            isOneToOne: false
            referencedRelation: "games"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "waitlist_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "player_stats"
            referencedColumns: ["player_id"]
          },
          {
            foreignKeyName: "waitlist_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "player_stats_full"
            referencedColumns: ["player_id"]
          },
          {
            foreignKeyName: "waitlist_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      withdrawals: {
        Row: {
          game_id: string
          hours_before: number
          is_safety: boolean
          left_at: string
          player_id: string
          was_late: boolean | null
        }
        Insert: {
          game_id: string
          hours_before: number
          is_safety?: boolean
          left_at?: string
          player_id: string
          was_late?: boolean | null
        }
        Update: {
          game_id?: string
          hours_before?: number
          is_safety?: boolean
          left_at?: string
          player_id?: string
          was_late?: boolean | null
        }
        Relationships: [
          {
            foreignKeyName: "withdrawals_game_id_fkey"
            columns: ["game_id"]
            isOneToOne: false
            referencedRelation: "games"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "withdrawals_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "player_stats"
            referencedColumns: ["player_id"]
          },
          {
            foreignKeyName: "withdrawals_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "player_stats_full"
            referencedColumns: ["player_id"]
          },
          {
            foreignKeyName: "withdrawals_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      player_stats: {
        Row: {
          games_hosted: number | null
          games_hosted_played: number | null
          games_played: number | null
          host_reliability: number | null
          late_withdrawals: number | null
          no_shows: number | null
          player_id: string | null
          rating: number | null
          rating_count: number | null
          reliability: number | null
          reports: number | null
        }
        Insert: {
          games_hosted?: never
          games_hosted_played?: never
          games_played?: never
          host_reliability?: never
          late_withdrawals?: never
          no_shows?: never
          player_id?: string | null
          rating?: never
          rating_count?: never
          reliability?: never
          reports?: never
        }
        Update: {
          games_hosted?: never
          games_hosted_played?: never
          games_played?: never
          host_reliability?: never
          late_withdrawals?: never
          no_shows?: never
          player_id?: string | null
          rating?: never
          rating_count?: never
          reliability?: never
          reports?: never
        }
        Relationships: []
      }
      player_stats_full: {
        Row: {
          games_hosted: number | null
          games_hosted_played: number | null
          games_played: number | null
          host_reliability: number | null
          late_withdrawals: number | null
          no_shows: number | null
          player_id: string | null
          rating: number | null
          rating_count: number | null
          reliability: number | null
          reports: number | null
        }
        Insert: {
          games_hosted?: never
          games_hosted_played?: never
          games_played?: never
          host_reliability?: never
          late_withdrawals?: never
          no_shows?: never
          player_id?: string | null
          rating?: never
          rating_count?: never
          reliability?: never
          reports?: never
        }
        Update: {
          games_hosted?: never
          games_hosted_played?: never
          games_played?: never
          host_reliability?: never
          late_withdrawals?: never
          no_shows?: never
          player_id?: string | null
          rating?: never
          rating_count?: never
          reliability?: never
          reports?: never
        }
        Relationships: []
      }
    }
    Functions: {
      account_type_for_email: {
        Args: { addr: string }
        Returns: Database["public"]["Enums"]["account_type"]
      }
      add_event_games: {
        Args: { p_event: string; p_games: Json }
        Returns: undefined
      }
      answer_game: {
        Args: { p_game_id: string; p_happened: boolean }
        Returns: undefined
      }
      answer_membership_request: {
        Args: { p_accept: boolean; p_player: string }
        Returns: undefined
      }
      attendance_signals: {
        Args: { p_game_id: string }
        Returns: {
          created_at: string
          reporter_id: string
          state: Database["public"]["Enums"]["attendance"]
          subject_id: string
        }[]
      }
      block_member: { Args: { p_player: string }; Returns: undefined }
      blocked_with: { Args: { p_other: string }; Returns: boolean }
      cancel_event: {
        Args: { p_event: string; p_reason?: string }
        Returns: undefined
      }
      cancel_game: {
        Args: { p_game_id: string; p_reason?: string }
        Returns: undefined
      }
      claim_error_digest: {
        Args: never
        Returns: {
          last_seen: string
          message: string
          occurrences: number
          route: string
          source: string
        }[]
      }
      close_organiser: {
        Args: { p_organiser: string; p_reason: string }
        Returns: undefined
      }
      collect_game_nudges: { Args: never; Returns: number }
      collect_organiser_nudges: { Args: never; Returns: number }
      community_for_email: { Args: { addr: string }; Returns: string }
      complete_organiser_onboarding: {
        Args: {
          p_acronym: string
          p_bio: string
          p_name: string
          p_terms_version: string
        }
        Returns: undefined
      }
      create_event: {
        Args: {
          p_description: string
          p_games: Json
          p_rules: string
          p_title: string
          p_visibility: string
        }
        Returns: string
      }
      delete_my_organiser_account: { Args: never; Returns: undefined }
      deuce_courts: {
        Args: never
        Returns: {
          area: string
          games: number
          name: string
          played: number
        }[]
      }
      deuce_errors: {
        Args: never
        Returns: {
          first_seen: string
          last_seen: string
          message: string
          occurrences: number
          route: string
          route_type: string
          source: string
        }[]
      }
      deuce_funnel: {
        Args: { p_weeks?: number }
        Returns: {
          accounts: number
          code_entered: number
          codes_new: number
          codes_requested: number
          joined_a_game: number
          landing_views: number
          onboarded: number
          played_one: number
          played_two: number
          signup_views: number
          week_start: string
        }[]
      }
      deuce_hosts: {
        Args: never
        Returns: {
          first_name: string
          games: number
          last_name: string
          played: number
          player_id: string
        }[]
      }
      deuce_new_pairings: {
        Args: { p_weeks?: number }
        Returns: {
          games_with_a_new_pair: number
          played_games: number
          week_start: string
        }[]
      }
      deuce_numbers: {
        Args: never
        Returns: {
          all_time: number
          last_week: number
          metric: string
          this_week: number
        }[]
      }
      deuce_weekly: {
        Args: never
        Returns: {
          games_created: number
          games_played: number
          signups: number
          week_start: string
        }[]
      }
      drop_from_members_only_games: {
        Args: { p_body: string; p_organiser: string; p_player: string }
        Returns: undefined
      }
      emergency_delete_organiser: {
        Args: { p_email: string; p_reason: string }
        Returns: string
      }
      event_admits: {
        Args: { p_event: string; p_player: string }
        Returns: boolean
      }
      event_state: { Args: { p_event: string }; Returns: string }
      export_my_data: { Args: never; Returns: Json }
      game_answer_summary: {
        Args: { p_game_id: string }
        Returns: {
          closes_at: string
          mine: boolean
          no: number
          seated: number
          yes: number
        }[]
      }
      game_answers_close_at: {
        Args: { g: Database["public"]["Tables"]["games"]["Row"] }
        Returns: string
      }
      game_has_ended: { Args: { target: string }; Returns: boolean }
      game_hidden_by_block: { Args: { p_game: string }; Returns: boolean }
      game_id_visible: { Args: { p_game: string }; Returns: boolean }
      game_in_my_community: { Args: { p_game: string }; Returns: boolean }
      game_is_rateable: { Args: { target: string }; Returns: boolean }
      game_preview: {
        Args: { p_game_id: string }
        Returns: {
          area: string
          court_booked: boolean
          id: string
          indoor: boolean
          level_max: number
          level_min: number
          minutes: number
          price_cents: number
          sport: Database["public"]["Enums"]["sport"]
          spots: number
          starts_at: string
          status: Database["public"]["Enums"]["game_status"]
          surface: Database["public"]["Enums"]["surface"]
          taken: number
          title: string
          travel: string
        }[]
      }
      game_row_is_played: {
        Args: { g: Database["public"]["Tables"]["games"]["Row"] }
        Returns: boolean
      }
      game_visible: {
        Args: { p_event: string; p_game: string; p_host: string }
        Returns: boolean
      }
      get_event: {
        Args: { p_event: string }
        Returns: {
          acronym: string
          can_see: boolean
          created_at: string
          description: string
          games_count: number
          id: string
          organiser_id: string
          organiser_name: string
          removed: boolean
          rules: string
          sports: string
          spots_left: number
          spots_total: number
          state: string
          tint: number
          title: string
          visibility: string
        }[]
      }
      host_organiser: {
        Args: { "": Database["public"]["Tables"]["games"]["Row"] }
        Returns: {
          acronym: string
          active_event_cap: number
          bio: string | null
          created_at: string
          id: string
          name: string
          terms_accepted_at: string
          terms_version: string
          tint: number | null
          updated_at: string
        }
        SetofOptions: {
          from: "games"
          to: "organisers"
          isOneToOne: true
          isSetofReturn: true
        }
      }
      in_sandbox: { Args: never; Returns: boolean }
      insert_event_game: {
        Args: { n: number; p_event: string; p_host: string; x: Json }
        Returns: string
      }
      is_eligible_email: { Args: { addr: string }; Returns: boolean }
      is_in_game: { Args: { target: string }; Returns: boolean }
      is_member: { Args: never; Returns: boolean }
      is_moderator: { Args: never; Returns: boolean }
      is_organiser: { Args: never; Returns: boolean }
      join_game: { Args: { p_game_id: string }; Returns: string }
      join_waitlist: { Args: { p_game_id: string }; Returns: undefined }
      landing_games: {
        Args: { p_limit?: number }
        Returns: {
          area: string
          court_booked: boolean
          id: string
          indoor: boolean
          level_max: number
          level_min: number
          minutes: number
          price_cents: number
          sport: Database["public"]["Enums"]["sport"]
          spots: number
          starts_at: string
          surface: Database["public"]["Enums"]["surface"]
          taken: number
          travel: string
        }[]
      }
      leave_game: {
        Args: { p_game_id: string; p_safety?: boolean }
        Returns: undefined
      }
      leave_organiser: { Args: { p_organiser: string }; Returns: undefined }
      leave_waitlist: { Args: { p_game_id: string }; Returns: undefined }
      list_events: {
        Args: never
        Returns: {
          acronym: string
          can_see: boolean
          created_at: string
          description: string
          id: string
          organiser_id: string
          organiser_name: string
          sports: string
          spots_left: number
          spots_total: number
          tint: number
          title: string
          visibility: string
        }[]
      }
      list_organisers: {
        Args: never
        Returns: {
          acronym: string
          bio: string
          id: string
          members: number
          my_joined_at: string
          my_requested_at: string
          my_status: string
          name: string
          tint: number
        }[]
      }
      mark_attendance: {
        Args: {
          p_game_id: string
          p_player_id: string
          p_state: Database["public"]["Enums"]["attendance"]
        }
        Returns: undefined
      }
      mark_feedback_read: {
        Args: { p_feedback_id: string }
        Returns: undefined
      }
      mark_reports_seen: { Args: never; Returns: undefined }
      moderator_cancel_game: {
        Args: { p_game_id: string; p_reason: string }
        Returns: undefined
      }
      my_attendance_marks: {
        Args: { p_game_id: string }
        Returns: {
          state: Database["public"]["Enums"]["attendance"]
          subject_id: string
        }[]
      }
      my_blocks: {
        Args: never
        Returns: {
          blocked_at: string
          first_name: string
          last_name: string
          player_id: string
        }[]
      }
      my_community_id: { Args: never; Returns: string }
      my_waitlist_position: { Args: { p_game_id: string }; Returns: number }
      organiser_events: {
        Args: never
        Returns: {
          created_at: string
          description: string
          first_start: string
          games_count: number
          id: string
          last_end: string
          spots_taken: number
          spots_total: number
          state: string
          title: string
          visibility: string
        }[]
      }
      organiser_fields_valid: {
        Args: { p_acronym: string; p_bio: string; p_name: string }
        Returns: undefined
      }
      organiser_hosts_game: { Args: { p_game: string }; Returns: boolean }
      organiser_is_open: { Args: { p_organiser: string }; Returns: boolean }
      organiser_member_count: { Args: { p_organiser: string }; Returns: number }
      organiser_members: {
        Args: never
        Returns: {
          first_name: string
          joined_at: string
          last_name: string
          player_id: string
          requested_at: string
          status: string
          tint: number
        }[]
      }
      organiser_profile: {
        Args: { p_organiser: string }
        Returns: {
          acronym: string
          bio: string
          events_hosted: number
          games_hosted: number
          id: string
          members: number
          my_status: string
          name: string
          padel_games: number
          tennis_games: number
          tint: number
        }[]
      }
      organiser_sees_player: { Args: { p_player: string }; Returns: boolean }
      organiser_signup_open: { Args: never; Returns: boolean }
      player_clashes: {
        Args: {
          g: Database["public"]["Tables"]["games"]["Row"]
          p_player: string
        }
        Returns: boolean
      }
      player_organisations: {
        Args: { p_player: string }
        Returns: {
          acronym: string
          id: string
          joined_at: string
          name: string
          tint: number
        }[]
      }
      promote_from_waitlist: { Args: { p_game_id: string }; Returns: undefined }
      rate_player: {
        Args: {
          p_game_id: string
          p_ratee_id: string
          p_signal?: Database["public"]["Enums"]["level_signal"]
          p_stars: number
        }
        Returns: undefined
      }
      record_code_requested: { Args: { p_email: string }; Returns: undefined }
      record_error: {
        Args: {
          p_message: string
          p_method?: string
          p_route: string
          p_route_type?: string
          p_source?: string
        }
        Returns: undefined
      }
      record_event: { Args: { p_name: string }; Returns: undefined }
      record_game_view: { Args: { p_game_id: string }; Returns: undefined }
      register_push_token: { Args: { p_token: string }; Returns: undefined }
      remove_from_event: {
        Args: { p_event: string; p_player: string; p_reason?: string }
        Returns: undefined
      }
      remove_member: { Args: { p_player: string }; Returns: undefined }
      remove_message: {
        Args: { p_message_id: string; p_reason: string }
        Returns: undefined
      }
      remove_player: {
        Args: { p_game_id: string; p_player_id: string; p_reason?: string }
        Returns: undefined
      }
      report_allowed: {
        Args: { p_game: string; p_subject: string }
        Returns: boolean
      }
      request_membership: { Args: { p_organiser: string }; Returns: undefined }
      resolve_report: {
        Args: { p_note: string; p_outcome: string; p_report_id: string }
        Returns: undefined
      }
      restore_member: {
        Args: { p_member_id: string; p_reason: string }
        Returns: undefined
      }
      reviewer_code_ok: {
        Args: { p_code: string; p_email: string }
        Returns: boolean
      }
      reviewer_signin_open: { Args: { p_email: string }; Returns: boolean }
      send_feedback: {
        Args: { p_body: string; p_page: string }
        Returns: undefined
      }
      shares_game_with: { Args: { p_other: string }; Returns: boolean }
      suspend_member: {
        Args: { p_member_id: string; p_reason: string }
        Returns: undefined
      }
      sync_attendance: {
        Args: { p_game_id: string; p_subject: string }
        Returns: undefined
      }
      unblock_member: { Args: { p_player: string }; Returns: undefined }
      unregister_push_token: { Args: { p_token: string }; Returns: undefined }
      unseen_report_count: { Args: never; Returns: number }
      update_event: {
        Args: {
          p_description: string
          p_event: string
          p_rules: string
          p_title: string
        }
        Returns: undefined
      }
      update_event_game: {
        Args: {
          p_court_booked: boolean
          p_game_id: string
          p_indoor: boolean
          p_level_max: number
          p_level_min: number
          p_minutes: number
          p_note: string
          p_price_cents: number
          p_provides: string[]
          p_spots: number
          p_starts_at: string
          p_surface: Database["public"]["Enums"]["surface"]
          p_venue_id: string
        }
        Returns: undefined
      }
      update_game: {
        Args: {
          p_court_booked: boolean
          p_game_id: string
          p_indoor: boolean
          p_level_max: number
          p_level_min: number
          p_minutes: number
          p_note: string
          p_price_cents: number
          p_provides: string[]
          p_spots: number
          p_starts_at: string
          p_surface: Database["public"]["Enums"]["surface"]
          p_title: string
          p_venue_id: string
        }
        Returns: undefined
      }
      update_organiser: {
        Args: { p_acronym: string; p_bio: string; p_name: string }
        Returns: undefined
      }
      was_in_game: {
        Args: { p_game: string; p_player: string }
        Returns: boolean
      }
    }
    Enums: {
      account_type: "player" | "organiser"
      attendance: "unknown" | "played" | "no_show"
      game_status: "open" | "full" | "cancelled"
      level_signal: "too_low" | "about_right" | "too_high"
      notification_kind:
        | "game_joined"
        | "game_left"
        | "game_cancelled"
        | "game_message"
        | "game_full"
        | "rating_received"
        | "report_filed"
        | "report_resolved"
        | "moderation_decision"
        | "waitlist_promoted"
        | "waitlist_joined"
        | "safety_exit"
        | "game_to_confirm"
        | "game_to_rate"
        | "game_edited"
        | "removed_from_game"
        | "membership_requested"
        | "membership_accepted"
        | "membership_declined"
        | "membership_removed"
        | "event_posted"
        | "event_changed"
        | "game_activity"
        | "game_finished"
        | "event_finished"
      report_outcome: "warning" | "ban"
      report_reason: "no_show" | "conduct" | "safety" | "spam" | "other"
      report_status: "open" | "actioned" | "dismissed"
      sport: "tennis" | "padel"
      surface: "clay" | "hard" | "padel" | "grass"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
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
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      account_type: ["player", "organiser"],
      attendance: ["unknown", "played", "no_show"],
      game_status: ["open", "full", "cancelled"],
      level_signal: ["too_low", "about_right", "too_high"],
      notification_kind: [
        "game_joined",
        "game_left",
        "game_cancelled",
        "game_message",
        "game_full",
        "rating_received",
        "report_filed",
        "report_resolved",
        "moderation_decision",
        "waitlist_promoted",
        "waitlist_joined",
        "safety_exit",
        "game_to_confirm",
        "game_to_rate",
        "game_edited",
        "removed_from_game",
        "membership_requested",
        "membership_accepted",
        "membership_declined",
        "membership_removed",
        "event_posted",
        "event_changed",
        "game_activity",
        "game_finished",
        "event_finished",
      ],
      report_outcome: ["warning", "ban"],
      report_reason: ["no_show", "conduct", "safety", "spam", "other"],
      report_status: ["open", "actioned", "dismissed"],
      sport: ["tennis", "padel"],
      surface: ["clay", "hard", "padel", "grass"],
    },
  },
} as const

