export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export interface Database {
  public: {
    Tables: {
      users: {
        Row: {
          id: string;
          email: string | null;
          full_name: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          email?: string | null;
          full_name?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          email?: string | null;
          full_name?: string | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      habits: {
        Row: {
          id: string;
          user_id: string;
          date: string;
          workouts: boolean;
          water_intake: number;
          sleep_hours: number | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          date: string;
          workouts?: boolean;
          water_intake?: number;
          sleep_hours?: number | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          date?: string;
          workouts?: boolean;
          water_intake?: number;
          sleep_hours?: number | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      debts: {
        Row: {
          id: string;
          user_id: string;
          name: string;
          amount: number;
          interest_rate: number;
          category: 'credit_card' | 'student_loan' | 'car_loan' | 'mortgage' | 'personal_loan' | 'medical' | 'other';
          payment_schedule: 'weekly' | 'biweekly' | 'monthly' | 'yearly' | 'one_time';
          minimum_payment: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          name: string;
          amount: number;
          interest_rate?: number;
          category?: 'credit_card' | 'student_loan' | 'car_loan' | 'mortgage' | 'personal_loan' | 'medical' | 'other';
          payment_schedule?: 'weekly' | 'biweekly' | 'monthly' | 'yearly' | 'one_time';
          minimum_payment?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          name?: string;
          amount?: number;
          interest_rate?: number;
          category?: 'credit_card' | 'student_loan' | 'car_loan' | 'mortgage' | 'personal_loan' | 'medical' | 'other';
          payment_schedule?: 'weekly' | 'biweekly' | 'monthly' | 'yearly' | 'one_time';
          minimum_payment?: number;
          created_at?: string;
          updated_at?: string;
        };
      };
      assets: {
        Row: {
          id: string;
          user_id: string;
          name: string;
          amount: number;
          type: 'cash' | 'investment' | 'real_estate' | 'vehicle' | 'other';
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          name: string;
          amount: number;
          type?: 'cash' | 'investment' | 'real_estate' | 'vehicle' | 'other';
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          name?: string;
          amount?: number;
          type?: 'cash' | 'investment' | 'real_estate' | 'vehicle' | 'other';
          created_at?: string;
          updated_at?: string;
        };
      };
      integrations: {
        Row: {
          id: string;
          user_id: string;
          platform: 'bank' | 'credit_card' | 'gmail' | 'instagram' | 'facebook' | 'github' | 'obsidian';
          connected: boolean;
          account_identifier: string | null;
          access_token: string | null;
          refresh_token: string | null;
          last_synced: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          platform: 'bank' | 'credit_card' | 'gmail' | 'instagram' | 'facebook' | 'github' | 'obsidian';
          connected?: boolean;
          account_identifier?: string | null;
          access_token?: string | null;
          refresh_token?: string | null;
          last_synced?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          platform?: 'bank' | 'credit_card' | 'gmail' | 'instagram' | 'facebook' | 'github' | 'obsidian';
          connected?: boolean;
          account_identifier?: string | null;
          access_token?: string | null;
          refresh_token?: string | null;
          last_synced?: string | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      manual_entries: {
        Row: {
          id: string;
          user_id: string;
          starting_weight: number | null;
          current_weight: number | null;
          cash_savings: number;
          financial_goals: Json;
          notes: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          starting_weight?: number | null;
          current_weight?: number | null;
          cash_savings?: number;
          financial_goals?: Json;
          notes?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          starting_weight?: number | null;
          current_weight?: number | null;
          cash_savings?: number;
          financial_goals?: Json;
          notes?: string | null;
          created_at?: string;
          updated_at?: string;
        };
      };
    };
    Views: {};
    Functions: {
      handle_new_user: {
        Args: Record<string, never>;
        Returns: unknown;
      };
    };
    Enums: {
      debt_category: 'credit_card' | 'student_loan' | 'car_loan' | 'mortgage' | 'personal_loan' | 'medical' | 'other';
      payment_schedule: 'weekly' | 'biweekly' | 'monthly' | 'yearly' | 'one_time';
      asset_type: 'cash' | 'investment' | 'real_estate' | 'vehicle' | 'other';
      platform: 'bank' | 'credit_card' | 'gmail' | 'instagram' | 'facebook' | 'github' | 'obsidian';
      financial_goal_type: 'savings' | 'depay_debt' | 'investment' | 'emergency_fund';
    };
  };
}
