'use client';

import { useEffect, useState } from 'react';
import { createBrowserClient } from '@supabase/ssr';
import Link from 'next/link';
import {
  TrendingUp,
  DollarSign,
  Zap,
  HeartPulse,
  MessageSquare,
  X,
  Send,
} from 'lucide-react';
import { useDashboardStore } from '@/lib/store';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line,
  AreaChart,
  Area,
} from 'recharts';

interface HabitDataPoint {
  date: string;
  workouts: number;
  water_intake: number;
  sleep_hours: number | null;
}

export default function DashboardPage() {
  const supabase = createBrowserClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);
  const [loading, setLoading] = useState(true);
  const [chatInput, setChatInput] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);

  // Zustand store
  const {
    habits,
    debts,
    assets,
    chatMessages,
    isChatOpen,
    toggleChat,
    addChatMessage,
    setChatStreaming,
  } = useDashboardStore();

  // Fetch data on mount
  useEffect(() => {
    const fetchData = async () => {
      try {
        const { data: { session } } = await supabase.getSession();
        if (!session) return;

        const [habitsRes, debtsRes, assetsRes] = await Promise.all([
          supabase.from('habits').select('*').eq('user_id', session.user.id),
          supabase.from('debts').select('*').eq('user_id', session.user.id),
          supabase.from('assets').select('*').eq('user_id', session.user.id),
        ]);

        if (habitsRes.data) useDashboardStore.getState().setHabits(habitsRes.data);
        if (debtsRes.data) useDashboardStore.getState().setDebts(debtsRes.data);
        if (assetsRes.data) useDashboardStore.getState().setAssets(assetsRes.data);
      } catch (error) {
        console.error('Error fetching dashboard data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [supabase]);

  // Transform habits for charts (last 14 days)
  const chartData: HabitDataPoint[] = (() => {
    const data: HabitDataPoint[] = [];
    for (let i = 13; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      const dateStr = date.toISOString().split('T')[0];

      const habit = habits.find((h) => h.date === dateStr);
      data.push({
        date: date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        workouts: habit?.workouts ? 1 : 0,
        water_intake: habit?.water_intake || 0,
        sleep_hours: habit?.sleep_hours || null,
      });
    }
    return data;
  })();

  // Calculate summary stats
  const totalNetWorth = useDashboardStore.getState().getTotalNetWorth();
  const totalDebt = useDashboardStore.getState().getTotalDebt();
  const workoutStreak = useDashboardStore.getState().getWorkoutStreak();
  const healthScore = useDashboardStore.getState().getHealthScore();

  // Handle chat submission
  const handleChatSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim() || isStreaming) return;

    const userMessage = chatInput;
    setChatInput('');
    addChatMessage({ role: 'user', content: userMessage });
    setIsStreaming(true);
    setChatStreaming(true);

    try {
      const response = await fetch('/api/ai-chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: userMessage }),
      });

      if (!response.ok) throw new Error('Failed to get AI response');

      const reader = response.body?.getReader();
      if (!reader) throw new Error('No reader');

      let aiResponse = '';
      const decoder = new TextDecoder();

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value);
        aiResponse += chunk;
        addChatMessage({ role: 'assistant', content: aiResponse });
      }
    } catch (error) {
      console.error('Chat error:', error);
      addChatMessage({
        role: 'assistant',
        content: "Sorry, I couldn't fetch a response.",
      });
    } finally {
      setIsStreaming(false);
      setChatStreaming(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-zinc-50 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      {/* Header */}
      <header className="border-b border-zinc-800 bg-zinc-950/50 backdrop-blur-sm sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
          <h1 className="text-xl font-bold tracking-tight">Dashboard</h1>
          <nav className="flex gap-2">
            <Link
              href="/settings"
              className="px-3 py-2 text-sm rounded-lg hover:bg-zinc-800 transition-colors"
            >
              Settings
            </Link>
            <Link
              href="/admin"
              className="px-3 py-2 text-sm rounded-lg hover:bg-zinc-800 transition-colors opacity-50"
              title="Admin (hidden from nav)"
            >
              Admin
            </Link>
          </nav>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-8">
        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {/* Net Worth Card */}
          <Link href="/networth" className="group">
            <div className="bg-zinc-900/50 border border-zinc-800 rounded-xl p-6 hover:border-emerald-500/50 transition-colors cursor-pointer">
              <div className="flex items-center gap-3 mb-2">
                <TrendingUp className="h-5 w-5 text-emerald-400" />
                <p className="text-sm font-medium text-zinc-400">Net Worth</p>
              </div>
              <p className="text-2xl font-bold tracking-tight">
                ${totalNetWorth.toLocaleString(undefined, { minimumFractionDigits: 2 })}
              </p>
            </div>
          </Link>

          {/* Total Debt Card */}
          <Link href="/debt" className="group">
            <div className="bg-zinc-900/50 border border-zinc-800 rounded-xl p-6 hover:border-red-500/50 transition-colors cursor-pointer">
              <div className="flex items-center gap-3 mb-2">
                <DollarSign className="h-5 w-5 text-red-400" />
                <p className="text-sm font-medium text-zinc-400">Total Debt</p>
              </div>
              <p className="text-2xl font-bold tracking-tight">
                ${totalDebt.toLocaleString(undefined, { minimumFractionDigits: 2 })}
              </p>
            </div>
          </Link>

          {/* Streaks Card */}
          <div className="bg-zinc-900/50 border border-zinc-800 rounded-xl p-6">
            <div className="flex items-center gap-3 mb-2">
              <Zap className="h-5 w-5 text-yellow-400" />
              <p className="text-sm font-medium text-zinc-400">Workout Streak</p>
            </div>
            <p className="text-2xl font-bold tracking-tight">{workoutStreak} days</p>
          </div>

          {/* Health Status Card */}
          <div className="bg-zinc-900/50 border border-zinc-800 rounded-xl p-6">
            <div className="flex items-center gap-3 mb-2">
              <HeartPulse className="h-5 w-5 text-pink-400" />
              <p className="text-sm font-medium text-zinc-400">Health Score</p>
            </div>
            <div className="flex items-center gap-3">
              <p className="text-2xl font-bold tracking-tight">{healthScore}/100</p>
              <div className="w-16 h-2 bg-zinc-800 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-pink-500 to-purple-500 transition-all"
                  style={{ width: `${healthScore}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Charts Section */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-8">
          {/* Workouts Chart */}
          <div className="bg-zinc-900/50 border border-zinc-800 rounded-xl p-6">
            <h3 className="text-sm font-medium text-zinc-400 mb-4">Workout Activity</h3>
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
                <XAxis dataKey="date" stroke="#71717a" fontSize={12} tickMargin={8} />
                <YAxis stroke="#71717a" fontSize={12} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#18181b', border: '1px solid #27272a' }}
                  labelStyle={{ color: '#a1a1aa' }}
                />
                <Bar dataKey="workouts" fill="#10b981" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Water Intake Chart */}
          <div className="bg-zinc-900/50 border border-zinc-800 rounded-xl p-6">
            <h3 className="text-sm font-medium text-zinc-400 mb-4">Water Intake (ml)</h3>
            <ResponsiveContainer width="100%" height={200}>
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
                <XAxis dataKey="date" stroke="#71717a" fontSize={12} tickMargin={8} />
                <YAxis stroke="#71717a" fontSize={12} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#18181b', border: '1px solid #27272a' }}
                  labelStyle={{ color: '#a1a1aa' }}
                />
                <Line type="monotone" dataKey="water_intake" stroke="#3b82f6" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>

          {/* Sleep Hours Chart */}
          <div className="bg-zinc-900/50 border border-zinc-800 rounded-xl p-6">
            <h3 className="text-sm font-medium text-zinc-400 mb-4">Sleep Hours</h3>
            <ResponsiveContainer width="100%" height={200}>
              <AreaChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
                <XAxis dataKey="date" stroke="#71717a" fontSize={12} tickMargin={8} />
                <YAxis stroke="#71717a" fontSize={12} domain={[0, 12]} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#18181b', border: '1px solid #27272a' }}
                  labelStyle={{ color: '#a1a1aa' }}
                />
                <Area type="monotone" dataKey="sleep_hours" stroke="#a855f7" fill="#a855f7" fillOpacity={0.3} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* AI Chat Widget */}
        <button
          onClick={toggleChat}
          className="fixed bottom-6 right-6 z-50 bg-emerald-500 hover:bg-emerald-600 text-white p-4 rounded-full shadow-lg transition-colors"
        >
          {isChatOpen ? (
            <X className="h-6 w-6" />
          ) : (
            <>
              <MessageSquare className="h-6 w-6" />
              {chatMessages.length > 0 && !isStreaming && (
                <span className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 rounded-full text-xs flex items-center justify-center">
                  {chatMessages.length}
                </span>
              )}
            </>
          )}
        </button>

        {/* Chat Panel */}
        {isChatOpen && (
          <div className="fixed bottom-24 right-6 z-50 w-full max-w-md">
            <div className="bg-zinc-900 border border-zinc-800 rounded-xl shadow-2xl overflow-hidden">
              {/* Chat Header */}
              <div className="p-4 border-b border-zinc-800 bg-zinc-950/50 flex items-center justify-between">
                <h3 className="font-medium flex items-center gap-2">
                  <MessageSquare className="h-4 w-4 text-emerald-400" />
                  AI Assistant
                </h3>
              </div>

              {/* Chat Messages */}
              <div className="max-h-96 overflow-y-auto p-4 space-y-3">
                {chatMessages.length === 0 && (
                  <p className="text-sm text-zinc-500 text-center py-8">
                    Ask about your finances, habits, or health!
                  </p>
                )}
                {chatMessages.map((msg, idx) => (
                  <div
                    key={idx}
                    className={`p-3 rounded-lg ${
                      msg.role === 'user'
                        ? 'bg-emerald-500/20 text-emerald-100 ml-8'
                        : 'bg-zinc-800 text-zinc-200 mr-8'
                    }`}
                  >
                    <p className="text-sm whitespace-pre-wrap">{msg.content}</p>
                  </div>
                ))}
                {isStreaming && (
                  <div className="p-3 bg-zinc-800 text-zinc-200 mr-8 rounded-lg">
                    <span className="animate-pulse">...</span>
                  </div>
                )}
              </div>

              {/* Chat Input */}
              <form onSubmit={handleChatSubmit} className="p-4 border-t border-zinc-800">
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    placeholder="Ask about your data..."
                    disabled={isStreaming}
                    className="flex-1 bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-emerald-500"
                  />
                  <button
                    type="submit"
                    disabled={!chatInput.trim() || isStreaming}
                    className="bg-emerald-500 hover:bg-emerald-600 disabled:opacity-50 disabled:cursor-not-allowed px-4 py-2 rounded-lg transition-colors"
                  >
                    <Send className="h-4 w-4" />
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
