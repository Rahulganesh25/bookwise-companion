export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      assessment_questions: {
        Row: {
          answer: string | null
          assessment_id: string
          chapter_title: string | null
          context: string | null
          correct_idea: string | null
          created_at: string
          difficulty: string
          expected_concepts: Json | null
          id: string
          max_score: number
          options: Json | null
          prompt: string
          score: number | null
          sort_order: number
          topic_id: string | null
          topic_title: string | null
          type: string
          user_id: string
          verdict: string | null
          why_lost: string | null
        }
        Insert: {
          answer?: string | null
          assessment_id: string
          chapter_title?: string | null
          context?: string | null
          correct_idea?: string | null
          created_at?: string
          difficulty?: string
          expected_concepts?: Json | null
          id: string
          max_score?: number
          options?: Json | null
          prompt: string
          score?: number | null
          sort_order?: number
          topic_id?: string | null
          topic_title?: string | null
          type?: string
          user_id: string
          verdict?: string | null
          why_lost?: string | null
        }
        Update: {
          answer?: string | null
          assessment_id?: string
          chapter_title?: string | null
          context?: string | null
          correct_idea?: string | null
          created_at?: string
          difficulty?: string
          expected_concepts?: Json | null
          id?: string
          max_score?: number
          options?: Json | null
          prompt?: string
          score?: number | null
          sort_order?: number
          topic_id?: string | null
          topic_title?: string | null
          type?: string
          user_id?: string
          verdict?: string | null
          why_lost?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "assessment_questions_assessment_id_fkey"
            columns: ["assessment_id"]
            isOneToOne: false
            referencedRelation: "assessments"
            referencedColumns: ["id"]
          },
        ]
      }
      assessments: {
        Row: {
          book_id: string
          created_at: string
          difficulty: string
          difficulty_scores: Json | null
          id: string
          overall: number | null
          question_count: number
          recommendations: Json | null
          revisit: Json | null
          status: string
          summary: string | null
          topic_scores: Json | null
          understood_well: Json | null
          updated_at: string
          user_id: string
        }
        Insert: {
          book_id: string
          created_at?: string
          difficulty?: string
          difficulty_scores?: Json | null
          id?: string
          overall?: number | null
          question_count?: number
          recommendations?: Json | null
          revisit?: Json | null
          status?: string
          summary?: string | null
          topic_scores?: Json | null
          understood_well?: Json | null
          updated_at?: string
          user_id: string
        }
        Update: {
          book_id?: string
          created_at?: string
          difficulty?: string
          difficulty_scores?: Json | null
          id?: string
          overall?: number | null
          question_count?: number
          recommendations?: Json | null
          revisit?: Json | null
          status?: string
          summary?: string | null
          topic_scores?: Json | null
          understood_well?: Json | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "assessments_book_id_fkey"
            columns: ["book_id"]
            isOneToOne: false
            referencedRelation: "books"
            referencedColumns: ["id"]
          },
        ]
      }
      book_chunks: {
        Row: {
          book_id: string
          chapter_title: string | null
          created_at: string
          embedding: string | null
          id: string
          kind: string
          page: number | null
          sort_order: number
          text: string
          topic_id: string | null
          topic_title: string | null
          user_id: string
        }
        Insert: {
          book_id: string
          chapter_title?: string | null
          created_at?: string
          embedding?: string | null
          id?: string
          kind?: string
          page?: number | null
          sort_order?: number
          text: string
          topic_id?: string | null
          topic_title?: string | null
          user_id: string
        }
        Update: {
          book_id?: string
          chapter_title?: string | null
          created_at?: string
          embedding?: string | null
          id?: string
          kind?: string
          page?: number | null
          sort_order?: number
          text?: string
          topic_id?: string | null
          topic_title?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "book_chunks_book_id_fkey"
            columns: ["book_id"]
            isOneToOne: false
            referencedRelation: "books"
            referencedColumns: ["id"]
          },
        ]
      }
      books: {
        Row: {
          created_at: string
          file_name: string | null
          file_type: string | null
          has_index: boolean
          id: string
          last_studied_at: string | null
          page_count: number
          process_error: string | null
          processed_chunks: number
          status: string
          title: string
          total_chunks: number
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          file_name?: string | null
          file_type?: string | null
          has_index?: boolean
          id: string
          last_studied_at?: string | null
          page_count?: number
          process_error?: string | null
          processed_chunks?: number
          status?: string
          title: string
          total_chunks?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          file_name?: string | null
          file_type?: string | null
          has_index?: boolean
          id?: string
          last_studied_at?: string | null
          page_count?: number
          process_error?: string | null
          processed_chunks?: number
          status?: string
          title?: string
          total_chunks?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      chat_messages: {
        Row: {
          book_id: string
          content: string
          created_at: string
          id: string
          role: string
          sources: Json | null
          topic_id: string | null
          user_id: string
        }
        Insert: {
          book_id: string
          content: string
          created_at?: string
          id?: string
          role: string
          sources?: Json | null
          topic_id?: string | null
          user_id: string
        }
        Update: {
          book_id?: string
          content?: string
          created_at?: string
          id?: string
          role?: string
          sources?: Json | null
          topic_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "chat_messages_book_id_fkey"
            columns: ["book_id"]
            isOneToOne: false
            referencedRelation: "books"
            referencedColumns: ["id"]
          },
        ]
      }
      feedback: {
        Row: {
          created_at: string
          id: string
          message: string
          page: string | null
          rating: number
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          message?: string
          page?: string | null
          rating?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          message?: string
          page?: string | null
          rating?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      payments: {
        Row: {
          amount_paise: number
          created_at: string
          currency: string
          id: string
          period_end: string | null
          period_start: string | null
          plan: string
          razorpay_order_id: string
          razorpay_payment_id: string | null
          status: string
          updated_at: string
          user_id: string
        }
        Insert: {
          amount_paise: number
          created_at?: string
          currency?: string
          id?: string
          period_end?: string | null
          period_start?: string | null
          plan: string
          razorpay_order_id: string
          razorpay_payment_id?: string | null
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          amount_paise?: number
          created_at?: string
          currency?: string
          id?: string
          period_end?: string | null
          period_start?: string | null
          plan?: string
          razorpay_order_id?: string
          razorpay_payment_id?: string | null
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          created_at: string
          display_name: string | null
          id: string
          onboarding: Json
          plan: string
          plan_expires_at: string | null
          plan_renews_at: string | null
          profession: string | null
          stripe_customer_id: string | null
          stripe_subscription_id: string | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          display_name?: string | null
          id: string
          onboarding?: Json
          plan?: string
          plan_expires_at?: string | null
          plan_renews_at?: string | null
          profession?: string | null
          stripe_customer_id?: string | null
          stripe_subscription_id?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          display_name?: string | null
          id?: string
          onboarding?: Json
          plan?: string
          plan_expires_at?: string | null
          plan_renews_at?: string | null
          profession?: string | null
          stripe_customer_id?: string | null
          stripe_subscription_id?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      study_events: {
        Row: {
          book_id: string | null
          created_at: string
          id: string
          kind: string
          label: string
          meta: Json | null
          topic_id: string | null
          user_id: string
        }
        Insert: {
          book_id?: string | null
          created_at?: string
          id?: string
          kind: string
          label: string
          meta?: Json | null
          topic_id?: string | null
          user_id: string
        }
        Update: {
          book_id?: string | null
          created_at?: string
          id?: string
          kind?: string
          label?: string
          meta?: Json | null
          topic_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "study_events_book_id_fkey"
            columns: ["book_id"]
            isOneToOne: false
            referencedRelation: "books"
            referencedColumns: ["id"]
          },
        ]
      }
      topics: {
        Row: {
          book_id: string
          chapter_number: number | null
          chapter_title: string
          created_at: string
          id: string
          is_chapter: boolean
          last_studied_at: string | null
          manual: boolean
          mastery: number | null
          sort_order: number
          title: string
          updated_at: string
          user_id: string
        }
        Insert: {
          book_id: string
          chapter_number?: number | null
          chapter_title?: string
          created_at?: string
          id: string
          is_chapter?: boolean
          last_studied_at?: string | null
          manual?: boolean
          mastery?: number | null
          sort_order?: number
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          book_id?: string
          chapter_number?: number | null
          chapter_title?: string
          created_at?: string
          id?: string
          is_chapter?: boolean
          last_studied_at?: string | null
          manual?: boolean
          mastery?: number | null
          sort_order?: number
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "topics_book_id_fkey"
            columns: ["book_id"]
            isOneToOne: false
            referencedRelation: "books"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      has_active_subscription: {
        Args: { check_env?: string; user_uuid: string }
        Returns: boolean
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
    Enums: {},
  },
} as const
