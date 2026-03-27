import { create } from 'zustand';
import { persist } from 'zustand/middleware';

// Types for dashboard data
export interface Habit {
  id: string;
  user_id: string;
  date: string;
  workouts: boolean;
  water_intake: number;
  sleep_hours: number | null;
}

export interface Debt {
  id: string;
  user_id: string;
  name: string;
  amount: number;
  interest_rate: number;
  category: 'credit_card' | 'student_loan' | 'car_loan' | 'mortgage' | 'personal_loan' | 'medical' | 'other';
  payment_schedule: 'weekly' | 'biweekly' | 'monthly' | 'yearly' | 'one_time';
  minimum_payment: number;
}

export interface Asset {
  id: string;
  user_id: string;
  name: string;
  amount: number;
  type: 'cash' | 'investment' | 'real_estate' | 'vehicle' | 'other';
}

export interface Integration {
  id: string;
  user_id: string;
  platform: 'bank' | 'credit_card' | 'gmail' | 'instagram' | 'facebook' | 'github' | 'obsidian';
  connected: boolean;
  account_identifier?: string;
}

export interface ManualEntry {
  id: string;
  user_id: string;
  starting_weight?: number;
  current_weight?: number;
  cash_savings: number;
  financial_goals: Array<{
    type: 'savings' | 'depay_debt' | 'investment' | 'emergency_fund';
    name: string;
    target_amount: number;
    deadline?: string;
  }>;
}

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
  timestamp?: Date;
}

interface DashboardState {
  // Data state
  habits: Habit[];
  debts: Debt[];
  assets: Asset[];
  integrations: Integration[];
  manualEntry: ManualEntry | null;

  // Loading states
  loadingHabits: boolean;
  loadingDebts: boolean;
  loadingAssets: boolean;
  loadingIntegrations: boolean;
  loadingManualEntry: boolean;

  // Chat state
  chatMessages: ChatMessage[];
  isChatOpen: boolean;
  isChatStreaming: boolean;

  // Actions for habits
  setHabits: (habits: Habit[]) => void;
  addHabit: (habit: Habit) => void;
  updateHabit: (id: string, updates: Partial<Habit>) => void;
  deleteHabit: (id: string) => void;
  setLoadingHabits: (loading: boolean) => void;

  // Actions for debts
  setDebts: (debts: Debt[]) => void;
  addDebt: (debt: Debt) => void;
  updateDebt: (id: string, updates: Partial<Debt>) => void;
  deleteDebt: (id: string) => void;
  setLoadingDebts: (loading: boolean) => void;

  // Actions for assets
  setAssets: (assets: Asset[]) => void;
  addAsset: (asset: Asset) => void;
  updateAsset: (id: string, updates: Partial<Asset>) => void;
  deleteAsset: (id: string) => void;
  setLoadingAssets: (loading: boolean) => void;

  // Actions for integrations
  setIntegrations: (integrations: Integration[]) => void;
  updateIntegration: (id: string, updates: Partial<Integration>) => void;
  setLoadingIntegrations: (loading: boolean) => void;

  // Actions for manual entry
  setManualEntry: (entry: ManualEntry | null) => void;
  setLoadingManualEntry: (loading: boolean) => void;

  // Chat actions
  toggleChat: () => void;
  addChatMessage: (message: Omit<ChatMessage, 'timestamp'>) => void;
  setChatStreaming: (streaming: boolean) => void;
  clearChat: () => void;

  // Computed values
  getTotalNetWorth: () => number;
  getTotalDebt: () => number;
  getWorkoutStreak: () => number;
  getHealthScore: () => number;
}

export const useDashboardStore = create<DashboardState>()(
  persist(
    (set, get) => ({
      // Initial state
      habits: [],
      debts: [],
      assets: [],
      integrations: [],
      manualEntry: null,
      loadingHabits: false,
      loadingDebts: false,
      loadingAssets: false,
      loadingIntegrations: false,
      loadingManualEntry: false,
      chatMessages: [],
      isChatOpen: false,
      isChatStreaming: false,

      // Habits actions
      setHabits: (habits) => set({ habits }),
      addHabit: (habit) => set((state) => ({ habits: [...state.habits, habit] })),
      updateHabit: (id, updates) =>
        set((state) => ({
          habits: state.habits.map((h) => (h.id === id ? { ...h, ...updates } : h)),
        })),
      deleteHabit: (id) =>
        set((state) => ({ habits: state.habits.filter((h) => h.id !== id) })),
      setLoadingHabits: (loading) => set({ loadingHabits: loading }),

      // Debts actions
      setDebts: (debts) => set({ debts }),
      addDebt: (debt) => set((state) => ({ debts: [...state.debts, debt] })),
      updateDebt: (id, updates) =>
        set((state) => ({
          debts: state.debts.map((d) => (d.id === id ? { ...d, ...updates } : d)),
        })),
      deleteDebt: (id) =>
        set((state) => ({ debts: state.debts.filter((d) => d.id !== id) })),
      setLoadingDebts: (loading) => set({ loadingDebts: loading }),

      // Assets actions
      setAssets: (assets) => set({ assets }),
      addAsset: (asset) => set((state) => ({ assets: [...state.assets, asset] })),
      updateAsset: (id, updates) =>
        set((state) => ({
          assets: state.assets.map((a) => (a.id === id ? { ...a, ...updates } : a)),
        })),
      deleteAsset: (id) =>
        set((state) => ({ assets: state.assets.filter((a) => a.id !== id) })),
      setLoadingAssets: (loading) => set({ loadingAssets: loading }),

      // Integrations actions
      setIntegrations: (integrations) => set({ integrations }),
      updateIntegration: (id, updates) =>
        set((state) => ({
          integrations: state.integrations.map((i) =>
            i.id === id ? { ...i, ...updates } : i
          ),
        })),
      setLoadingIntegrations: (loading) => set({ loadingIntegrations: loading }),

      // Manual entry actions
      setManualEntry: (entry) => set({ manualEntry: entry }),
      setLoadingManualEntry: (loading) => set({ loadingManualEntry: loading }),

      // Chat actions
      toggleChat: () => set((state) => ({ isChatOpen: !state.isChatOpen })),
      addChatMessage: (message) =>
        set((state) => ({
          chatMessages: [
            ...state.chatMessages,
            { ...message, timestamp: new Date() },
          ],
        })),
      setChatStreaming: (streaming) => set({ isChatStreaming: streaming }),
      clearChat: () => set({ chatMessages: [] }),

      // Computed values
      getTotalNetWorth: () => {
        const { assets, debts } = get();
        const totalAssets = assets.reduce((sum, a) => sum + a.amount, 0);
        const totalDebts = debts.reduce((sum, d) => sum + d.amount, 0);
        return totalAssets - totalDebts;
      },

      getTotalDebt: () => {
        const { debts } = get();
        return debts.reduce((sum, d) => sum + d.amount, 0);
      },

      getWorkoutStreak: () => {
        const { habits } = get();
        if (habits.length === 0) return 0;

        // Sort by date descending
        const sorted = [...habits].sort(
          (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
        );

        let streak = 0;
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        for (const habit of sorted) {
          if (!habit.workouts) break;

          const habitDate = new Date(habit.date);
          habitDate.setHours(0, 0, 0, 0);

          // Check if consecutive day
          const diffDays = Math.floor(
            (today.getTime() - habitDate.getTime()) / (1000 * 60 * 60 * 24)
          );

          if (diffDays === streak || diffDays === streak + 1) {
            streak++;
            today.setDate(today.getDate() - 1);
          } else {
            break;
          }
        }

        return streak;
      },

      getHealthScore: () => {
        const { habits, manualEntry } = get();
        if (habits.length === 0) return 50; // Neutral score with no data

        let score = 50;

        // Workout contribution (up to +20 points)
        const workouts = habits.filter((h) => h.workouts).length;
        const totalDays = habits.length;
        if (totalDays > 0) {
          const workoutRatio = workouts / totalDays;
          score += Math.min(20, workoutRatio * 30);
        }

        // Water contribution (up to +20 points)
        const waterEntries = habits.filter((h) => h.water_intake > 0);
        if (totalDays > 0 && waterEntries.length > 0) {
          const avgWater =
            waterEntries.reduce((sum, h) => sum + h.water_intake, 0) /
            waterEntries.length;
          // Target: 2500ml per day
          if (avgWater >= 2500) score += 20;
          else if (avgWater >= 1500) score += 15;
          else if (avgWater >= 1000) score += 10;
          else if (avgWater > 0) score += 5;
        }

        // Sleep contribution (up to +20 points)
        const sleepEntries = habits.filter((h) => h.sleep_hours !== null);
        if (sleepEntries.length > 0) {
          const avgSleep =
            sleepEntries.reduce((sum, h) => sum + (h.sleep_hours || 0), 0) /
            sleepEntries.length;
          // Target: 7-9 hours
          if (avgSleep >= 7 && avgSleep <= 9) score += 20;
          else if ((avgSleep >= 6 && avgSleep < 7) || (avgSleep > 9 && avgSleep <= 10))
            score += 15;
          else if ((avgSleep >= 5 && avgSleep < 6) || avgSleep > 10) score += 10;
        }

        // Weight tracking contribution (up to +10 points)
        if (manualEntry?.current_weight && manualEntry.starting_weight) {
          const weightChange =
            manualEntry.current_weight - manualEntry.starting_weight;
          // Small change is good (within 5% of starting weight)
          const threshold = manualEntry.starting_weight * 0.05;
          if (Math.abs(weightChange) <= threshold) score += 10;
        }

        return Math.min(100, Math.max(0, Math.round(score)));
      },
    }),
    {
      name: 'dashboard-storage',
      partialize: (state) => ({
        chatMessages: state.chatMessages,
        isChatOpen: state.isChatOpen,
      }),
    }
  )
);
