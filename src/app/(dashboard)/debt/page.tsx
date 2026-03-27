'use client';

import { useEffect, useState } from 'react';
import { createBrowserClient } from '@supabase/ssr';
import Link from 'next/link';
import {
  DollarSign,
  TrendingUp,
  Calendar,
  Trash2,
  Plus,
  Loader2,
} from 'lucide-react';
import { useDashboardStore } from '@/lib/store';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip as RechartsTooltip } from 'recharts';

interface Debt {
  id: string;
  user_id: string;
  name: string;
  amount: number;
  interest_rate: number;
  category: string;
  payment_schedule: string;
  minimum_payment: number;
}

const CATEGORY_COLORS = {
  credit_card: '#ef4444',
  student_loan: '#f97316',
  car_loan: '#eab308',
  mortgage: '#22c55e',
  personal_loan: '#3b82f6',
  medical: '#a855f7',
  other: '#6b7280',
};

export default function DebtPage() {
  const supabase = createClientComponentClient();
  const [loading, setLoading] = useState(true);
  const [debts, setDebts] = useState<Debt[]>([]);
  const [isAdding, setIsAdding] = useState(false);
  const [newDebt, setNewDebt] = useState({
    name: '',
    amount: '',
    interest_rate: '',
    category: 'credit_card' as string,
    payment_schedule: 'monthly' as string,
    minimum_payment: '',
  });

  const { debts: storeDebts, deleteDebt } = useDashboardStore();

  useEffect(() => {
    fetchDebts();
  }, []);

  // Sync with store when it updates
  useEffect(() => {
    if (storeDebts.length > 0) setDebts(storeDebts);
  }, [storeDebts]);

  const fetchDebts = async () => {
    try {
      const { data: { session } } = await supabase.getSession();
      if (!session) return;

      const { data } = await supabase
        .from('debts')
        .select('*')
        .eq('user_id', session.user.id)
        .order('amount', { ascending: false });

      if (data) setDebts(data);
    } catch (error) {
      console.error('Error fetching debts:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleAddDebt = async () => {
    try {
      const { data: { session } } = await supabase.getSession();
      if (!session) return;

      const debt = {
        user_id: session.user.id,
        name: newDebt.name,
        amount: parseFloat(newDebt.amount),
        interest_rate: parseFloat(newDebt.interest_rate || '0'),
        category: newDebt.category as any,
        payment_schedule: newDebt.payment_schedule as any,
        minimum_payment: parseFloat(newDebt.minimum_payment || '0'),
      };

      const { data } = await supabase.from('debts').insert([debt]).select();
      if (data) setDebts([...debts, data[0]]);

      setIsAdding(false);
      setNewDebt({
        name: '',
        amount: '',
        interest_rate: '',
        category: 'credit_card',
        payment_schedule: 'monthly',
        minimum_payment: '',
      });
    } catch (error) {
      console.error('Error adding debt:', error);
    }
  };

  const handleDeleteDebt = async (id: string) => {
    try {
      await supabase.from('debts').delete().eq('id', id);
      setDebts(debts.filter((d) => d.id !== id));
      deleteDebt(id);
    } catch (error) {
      console.error('Error deleting debt:', error);
    }
  };

  // Calculate payoff timeline
  const calculatePayoff = (debt: Debt): string => {
    if (debt.minimum_payment <= 0 || debt.amount <= 0) return 'N/A';

    let balance = debt.amount;
    let monthlyRate = debt.interest_rate / 100 / 12;
    let months = 0;
    const maxMonths = 600; // 50 years

    while (balance > 0 && months < maxMonths) {
      const interest = balance * monthlyRate;
      balance -= debt.minimum_payment - interest;
      months++;
    }

    if (months >= maxMonths) return '50+ years';
    if (months < 12) return `${Math.ceil(months)} months`;
    return `${Math.ceil(months / 12)} years`;
  };

  // Chart data for debt distribution by category
  const chartData = debts.map((d) => ({
    name: d.name,
    value: d.amount,
    color: CATEGORY_COLORS[d.category as keyof typeof CATEGORY_COLORS] || '#6b7280',
  }));

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-zinc-50" />
      </div>
    );
  }

  const totalDebt = debts.reduce((sum, d) => sum + d.amount, 0);
  const monthlyMinimums = debts.reduce((sum, d) => sum + (d.minimum_payment || 0), 0);

  return (
    <div className="min-h-screen">
      {/* Header */}
      <header className="border-b border-zinc-800 bg-zinc-950/50 backdrop-blur-sm sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
          <h1 className="text-xl font-bold tracking-tight">Debt Tracker</h1>

          <button
            onClick={() => setIsAdding(true)}
            className="bg-emerald-500 hover:bg-emerald-600 px-4 py-2 rounded-lg text-sm font-medium transition-colors flex items-center gap-2"
          >
            <Plus className="h-4 w-4" />
            Add Debt
          </button>
        </div>

        {/* Summary Cards */}
        <div className="max-w-7xl mx-auto px-4 py-4 grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-zinc-900/50 border border-zinc-800 rounded-xl p-4">
            <p className="text-sm text-zinc-400 mb-1">Total Debt</p>
            <p className="text-2xl font-bold text-red-400">${totalDebt.toLocaleString(undefined, { minimumFractionDigits: 2 })}</p>
          </div>
          <div className="bg-zinc-900/50 border border-zinc-800 rounded-xl p-4">
            <p className="text-sm text-zinc-400 mb-1">Monthly Minimum</p>
            <p className="text-2xl font-bold">${monthlyMinimums.toLocaleString(undefined, { minimumFractionDigits: 2 })}</p>
          </div>
          <div className="bg-zinc-900/50 border border-zinc-800 rounded-xl p-4">
            <p className="text-sm text-zinc-400 mb-1">Debt Count</p>
            <p className="text-2xl font-bold">{debts.length}</p>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-8">
        {/* Add Debt Form */}
        {isAdding && (
          <div className="bg-zinc-900/50 border border-zinc-800 rounded-xl p-6 mb-6">
            <h3 className="text-lg font-semibold mb-4">Add New Debt</h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
              <input
                type="text"
                placeholder="Debt name (e.g., Credit Card)"
                value={newDebt.name}
                onChange={(e) => setNewDebt({ ...newDebt, name: e.target.value })}
                className="bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 focus:outline-none focus:border-emerald-500"
              />

              <input
                type="number"
                step="0.01"
                placeholder="Amount ($)"
                value={newDebt.amount}
                onChange={(e) => setNewDebt({ ...newDebt, amount: e.target.value })}
                className="bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 focus:outline-none focus:border-emerald-500"
              />

              <input
                type="number"
                step="0.01"
                placeholder="Interest Rate (%)"
                value={newDebt.interest_rate}
                onChange={(e) => setNewDebt({ ...newDebt, interest_rate: e.target.value })}
                className="bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 focus:outline-none focus:border-emerald-500"
              />

              <input
                type="number"
                step="0.01"
                placeholder="Minimum Payment ($)"
                value={newDebt.minimum_payment}
                onChange={(e) => setNewDebt({ ...newDebt, minimum_payment: e.target.value })}
                className="bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 focus:outline-none focus:border-emerald-500"
              />

              <select
                value={newDebt.category}
                onChange={(e) => setNewDebt({ ...newDebt, category: e.target.value })}
                className="bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 focus:outline-none focus:border-emerald-500"
              >
                <option value="credit_card">Credit Card</option>
                <option value="student_loan">Student Loan</option>
                <option value="car_loan">Car Loan</option>
                <option value="mortgage">Mortgage</option>
                <option value="personal_loan">Personal Loan</option>
                <option value="medical">Medical</option>
                <option value="other">Other</option>
              </select>

              <select
                value={newDebt.payment_schedule}
                onChange={(e) => setNewDebt({ ...newDebt, payment_schedule: e.target.value })}
                className="bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 focus:outline-none focus:border-emerald-500"
              >
                <option value="weekly">Weekly</option>
                <option value="biweekly">Bi-weekly</option>
                <option value="monthly">Monthly</option>
                <option value="yearly">Yearly</option>
                <option value="one_time">One-time</option>
              </select>
            </div>

            <div className="flex gap-2 justify-end">
              <button
                onClick={() => setIsAdding(false)}
                className="px-4 py-2 text-zinc-400 hover:text-white transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleAddDebt}
                className="bg-emerald-500 hover:bg-emerald-600 px-4 py-2 rounded-lg font-medium transition-colors"
              >
                Add Debt
              </button>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Debts List */}
          <div className="lg:col-span-2 space-y-4">
            {debts.length === 0 ? (
              <div className="bg-zinc-900/50 border border-zinc-800 rounded-xl p-12 text-center">
                <DollarSign className="h-12 w-12 text-zinc-600 mx-auto mb-4" />
                <p className="text-zinc-400 mb-4">No debts tracked yet</p>
                <button
                  onClick={() => setIsAdding(true)}
                  className="bg-emerald-500 hover:bg-emerald-600 px-6 py-2 rounded-lg font-medium transition-colors"
                >
                  Add Your First Debt
                </button>
              </div>
            ) : (
              debts.map((debt) => {
                const payoff = calculatePayoff(debt);
                return (
                  <div key={debt.id} className="bg-zinc-900/50 border border-zinc-800 rounded-xl p-6">
                    <div className="flex items-start justify-between mb-4">
                      <div>
                        <h3 className="text-lg font-semibold">{debt.name}</h3>
                        <p className="text-sm text-zinc-500 capitalize">{debt.category.replace('_', ' ')}</p>
                      </div>
                      <button
                        onClick={() => handleDeleteDebt(debt.id)}
                        className="p-2 text-red-400 hover:bg-red-900/20 rounded-lg transition-colors"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                      <div>
                        <p className="text-xs text-zinc-500 mb-1">Balance</p>
                        <p className="font-semibold">${debt.amount.toLocaleString(undefined, { minimumFractionDigits: 2 })}</p>
                      </div>

                      <div>
                        <p className="text-xs text-zinc-500 mb-1">Interest Rate</p>
                        <p className="font-semibold">{debt.interest_rate}%</p>
                      </div>

                      <div>
                        <p className="text-xs text-zinc-500 mb-1">Min Payment</p>
                        <p className="font-semibold">${debt.minimum_payment.toLocaleString(undefined, { minimumFractionDigits: 2 })}</p>
                      </div>

                      <div>
                        <p className="text-xs text-zinc-500 mb-1">Payment Schedule</p>
                        <p className="font-semibold capitalize">{debt.payment_schedule}</p>
                      </div>

                      <div className="md:col-span-2">
                        <p className="text-xs text-zinc-500 mb-1">Payoff Timeline (min payments only)</p>
                        <p className="font-semibold text-emerald-400">{payoff}</p>
                      </div>
                    </div>

                    {/* Progress bar visualization */}
                    <div className="mt-4 pt-4 border-t border-zinc-800">
                      <div className="flex items-center gap-2 text-sm text-zinc-500">
                        <TrendingUp className="h-4 w-4" />
                        <span>Track progress by reducing balance over time</span>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Debt Distribution Chart */}
          <div className="bg-zinc-900/50 border border-zinc-800 rounded-xl p-6">
            <h3 className="text-sm font-medium text-zinc-400 mb-4">Debt by Category</h3>

            {chartData.length > 0 ? (
              <>
                <ResponsiveContainer width="100%" height={250}>
                  <PieChart>
                    <Pie
                      data={chartData}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={80}
                      paddingAngle={2}
                      dataKey="value"
                    >
                      {chartData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <RechartsTooltip
                      contentStyle={{ backgroundColor: '#18181b', border: '1px solid #27272a' }}
                      labelStyle={{ color: '#a1a1aa' }}
                      formatter={(value: number) => [`$${value.toLocaleString()}`, 'Amount']}
                    />
                  </PieChart>
                </ResponsiveContainer>

                <div className="mt-4 space-y-2">
                  {chartData.map((entry, index) => (
                    <div key={index} className="flex items-center justify-between text-sm">
                      <div className="flex items-center gap-2">
                        <div className="w-3 h-3 rounded-full" style={{ backgroundColor: entry.color }} />
                        <span className="text-zinc-400">{entry.name}</span>
                      </div>
                      <span className="font-medium">${entry.value.toLocaleString()}</span>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <p className="text-sm text-zinc-500 text-center py-12">No debt data</p>
            )}

            {/* Tips */}
            <div className="mt-6 p-4 bg-zinc-800/50 rounded-lg">
              <h4 className="text-sm font-medium mb-2 flex items-center gap-2">
                <Calendar className="h-4 w-4 text-emerald-400" />
                Debt Payoff Tips
              </h4>
              <ul className="space-y-1 text-xs text-zinc-400">
                <li>• Snowball: Pay smallest debts first for quick wins</li>
                <li>• Avalanche: Pay highest interest first to save money</li>
                <li>• Consider balance transfers for lower rates</li>
              </ul>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
