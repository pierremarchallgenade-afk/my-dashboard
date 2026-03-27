-- Personal Finance & Health Dashboard Schema
-- Run this in your Supabase SQL Editor

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================
-- USERS TABLE (extends auth.users)
-- ============================================
CREATE TABLE IF NOT EXISTS public.users (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT,
    full_name TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- HABITS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS public.habits (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
    date DATE NOT NULL,
    workouts BOOLEAN DEFAULT FALSE,
    water_intake INTEGER DEFAULT 0, -- in ml
    sleep_hours NUMERIC(3,1) CHECK (sleep_hours >= 0 AND sleep_hours <= 24),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(user_id, date)
);

-- ============================================
-- DEBTS TABLE
-- ============================================
CREATE TYPE debt_category AS ENUM ('credit_card', 'student_loan', 'car_loan', 'mortgage', 'personal_loan', 'medical', 'other');
CREATE TYPE payment_schedule AS ENUM ('weekly', 'biweekly', 'monthly', 'yearly', 'one_time');

CREATE TABLE IF NOT EXISTS public.debts (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    amount NUMERIC(12,2) NOT NULL CHECK (amount > 0),
    interest_rate NUMERIC(5,2) CHECK (interest_rate >= 0 AND interest_rate <= 100),
    category debt_category DEFAULT 'credit_card',
    payment_schedule payment_schedule DEFAULT 'monthly',
    minimum_payment NUMERIC(12,2) DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- ASSETS TABLE
-- ============================================
CREATE TYPE asset_type AS ENUM ('cash', 'investment', 'real_estate', 'vehicle', 'other');

CREATE TABLE IF NOT EXISTS public.assets (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    amount NUMERIC(12,2) NOT NULL CHECK (amount >= 0),
    type asset_type DEFAULT 'cash',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- INTEGRATIONS TABLE
-- ============================================
CREATE TYPE platform AS ENUM ('bank', 'credit_card', 'gmail', 'instagram', 'facebook', 'github', 'obsidian');

CREATE TABLE IF NOT EXISTS public.integrations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
    platform platform NOT NULL,
    connected BOOLEAN DEFAULT FALSE,
    account_identifier TEXT, -- e.g., email, username
    access_token TEXT, -- encrypted
    refresh_token TEXT, -- encrypted
    last_synced TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(user_id, platform)
);

-- ============================================
-- MANUAL_ENTRIES TABLE
-- ============================================
CREATE TYPE financial_goal_type AS ENUM ('savings', 'depay_debt', 'investment', 'emergency_fund');

CREATE TABLE IF NOT EXISTS public.manual_entries (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
    starting_weight NUMERIC(5,2), -- in lbs or kg
    current_weight NUMERIC(5,2),
    cash_savings NUMERIC(12,2) DEFAULT 0,
    financial_goals JSONB DEFAULT '[]', -- array of {type, name, target_amount, deadline}
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- ============================================

-- Enable RLS on all tables
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.habits ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.debts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.integrations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.manual_entries ENABLE ROW LEVEL SECURITY;

-- USERS policies
CREATE POLICY "Users can view own profile" ON public.users
    FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Users insert own profile on auth" ON public.users
    FOR INSERT WITH CHECK (auth.uid() = id);

CREATE POLICY "Users update own profile" ON public.users
    FOR UPDATE USING (auth.uid() = id);

-- HABITS policies
CREATE POLICY "Users can view own habits" ON public.habits
    FOR SELECT USING (user_id = (SELECT id FROM public.users WHERE id = auth.uid()));

CREATE POLICY "Users insert own habits" ON public.habits
    FOR INSERT WITH CHECK (user_id = (SELECT id FROM public.users WHERE id = auth.uid()));

CREATE POLICY "Users update own habits" ON public.habits
    FOR UPDATE USING (user_id = (SELECT id FROM public.users WHERE id = auth.uid()));

CREATE POLICY "Users delete own habits" ON public.habits
    FOR DELETE USING (user_id = (SELECT id FROM public.users WHERE id = auth.uid()));

-- DEBTS policies
CREATE POLICY "Users can view own debts" ON public.debts
    FOR SELECT USING (user_id = (SELECT id FROM public.users WHERE id = auth.uid()));

CREATE POLICY "Users insert own debts" ON public.debts
    FOR INSERT WITH CHECK (user_id = (SELECT id FROM public.users WHERE id = auth.uid()));

CREATE POLICY "Users update own debts" ON public.debts
    FOR UPDATE USING (user_id = (SELECT id FROM public.users WHERE id = auth.uid()));

CREATE POLICY "Users delete own debts" ON public.debts
    FOR DELETE USING (user_id = (SELECT id FROM public.users WHERE id = auth.uid()));

-- ASSETS policies
CREATE POLICY "Users can view own assets" ON public.assets
    FOR SELECT USING (user_id = (SELECT id FROM public.users WHERE id = auth.uid()));

CREATE POLICY "Users insert own assets" ON public.assets
    FOR INSERT WITH CHECK (user_id = (SELECT id FROM public.users WHERE id = auth.uid()));

CREATE POLICY "Users update own assets" ON public.assets
    FOR UPDATE USING (user_id = (SELECT id FROM public.users WHERE id = auth.uid()));

CREATE POLICY "Users delete own assets" ON public.assets
    FOR DELETE USING (user_id = (SELECT id FROM public.users WHERE id = auth.uid()));

-- INTEGRATIONS policies
CREATE POLICY "Users can view own integrations" ON public.integrations
    FOR SELECT USING (user_id = (SELECT id FROM public.users WHERE id = auth.uid()));

CREATE POLICY "Users insert own integrations" ON public.integrations
    FOR INSERT WITH CHECK (user_id = (SELECT id FROM public.users WHERE id = auth.uid()));

CREATE POLICY "Users update own integrations" ON public.integrations
    FOR UPDATE USING (user_id = (SELECT id FROM public.users WHERE id = auth.uid()));

CREATE POLICY "Users delete own integrations" ON public.integrations
    FOR DELETE USING (user_id = (SELECT id FROM public.users WHERE id = auth.uid()));

-- MANUAL_ENTRIES policies
CREATE POLICY "Users can view own manual entries" ON public.manual_entries
    FOR SELECT USING (user_id = (SELECT id FROM public.users WHERE id = auth.uid()));

CREATE POLICY "Users insert own manual entries" ON public.manual_entries
    FOR INSERT WITH CHECK (user_id = (SELECT id FROM public.users WHERE id = auth.uid()));

CREATE POLICY "Users update own manual entries" ON public.manual_entries
    FOR UPDATE USING (user_id = (SELECT id FROM public.users WHERE id = auth.uid()));

CREATE POLICY "Users delete own manual entries" ON public.manual_entries
    FOR DELETE USING (user_id = (SELECT id FROM public.users WHERE id = auth.uid()));

-- ============================================
-- TRIGGERS FOR updated_at
-- ============================================

CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER set_users_updated_at BEFORE UPDATE ON public.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE TRIGGER set_habits_updated_at BEFORE UPDATE ON public.habits
    FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE TRIGGER set_debts_updated_at BEFORE UPDATE ON public.debts
    FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE TRIGGER set_assets_updated_at BEFORE UPDATE ON public.assets
    FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE TRIGGER set_integrations_updated_at BEFORE UPDATE ON public.integrations
    FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE TRIGGER set_manual_entries_updated_at BEFORE UPDATE ON public.manual_entries
    FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- ============================================
-- HELPER FUNCTIONS
-- ============================================

-- Function to create user profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO public.users (id, email)
    VALUES (NEW.id, NEW.email);
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger to create user profile on auth.user insert
CREATE OR REPLACE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
