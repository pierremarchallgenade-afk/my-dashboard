'use client';

import { useEffect, useState } from 'react';
import { createBrowserClient } from '@supabase/ssr';
import Link from 'next/link';
import {
  Scale,
  DollarSign,
  Target,
  Plus,
  Trash2,
  Loader2,
} from 'lucide-react';

interface ManualEntry {
  id: string;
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

export default function AdminPage() {
  const supabase = createClientComponentClient();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [entry, setEntry] = useState<ManualEntry | null>(null);

  // Form state
  const [startingWeight, setStartingWeight] = useState('');
  const [currentWeight, setCurrentWeight] = useState('');
  const [cashSavings, setCashSavings] = useState('');
  const [goals, setGoals] = useState<Array<{ type: string; name: string; target_amount: number; deadline?: string }>>([]);

  useEffect(() => {
    fetchManualEntry();
  }, []);

  const fetchManualEntry = async () => {
    try {
      const { data: { session } } = await supabase.getSession();
      if (!session) return;

      const { data } = await supabase
        .from('manual_entries')
        .select('*')
        .eq('user_id', session.user.id)
        .single();

      setEntry(data);
      if (data) {
        setStartingWeight(data.starting_weight?.toString() || '');
        setCurrentWeight(data.current_weight?.toString() || '');
        setCashSavings(data.cash_savings.toString());
        setGoals(data.financial_goals || []);
      }
    } catch (error) {
      console.error('Error fetching manual entry:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    try {
      setSaving(true);

      const newEntry: ManualEntry = {
        starting_weight: startingWeight ? parseFloat(startingWeight) : null,
        current_weight: currentWeight ? parseFloat(currentWeight) : null,
        cash_savings: parseFloat(cashSavings) || 0,
        financial_goals: goals.length > 0 ? goals : [],
      };

      if (entry) {
        await supabase.from('manual_entries').update(newEntry).eq('id', entry.id);
      } else {
        const { data: { session } } = await supabase.getSession();
        if (session) {
          await supabase.from('manual_entries').insert([{ ...newEntry, user_id: session.user.id }]);
        }
      }

      await fetchManualEntry();
    } catch (error) {
      console.error('Error saving manual entry:', error);
    } finally {
      setSaving(false);
    }
  };

  const addGoal = () => {
    setGoals([...goals, { type: 'savings', name: '', target_amount: 0 }]);
  };

  const updateGoal = (index: number, field: keyof typeof goals[0], value: any) => {
    const newGoals = [...goals];
    newGoals[index] = { ...newGoals[index], [field]: value };
    setGoals(newGoals);
  };

  const removeGoal = (index: number) => {
    setGoals(goals.filter((_, i) => i !== index));
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-zinc-50" />
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      {/* Header */}
      <header className="border-b border-zinc-800 bg-zinc-950/50 backdrop-blur-sm sticky top-0 z-40">
        <div className="max-w-3xl mx-auto px-4 py-4 flex items-center gap-4">
          <Link href="/" className="text-zinc-400 hover:text-white transition-colors">
            ← Back
          </Link>
          <h1 className="text-xl font-bold tracking-tight">Admin</h1>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-8">
        {/* Weight Tracking */}
        <section className="bg-zinc-900/50 border border-zinc-800 rounded-xl p-6 mb-6">
          <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <Scale className="h-5 w-5 text-emerald-400" />
            Weight Tracking
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-zinc-400 mb-2">
                Starting Weight (lbs or kg)
              </label>
              <input
                type="number"
                step="0.1"
                value={startingWeight}
                onChange={(e) => setStartingWeight(e.target.value)}
                className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-zinc-400 mb-2">
                Current Weight (lbs or kg)
              </label>
              <input
                type="number"
                step="0.1"
                value={currentWeight}
                onChange={(e) => setCurrentWeight(e.target.value)}
                className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          {startingWeight && currentWeight && (
            <div className="mt-4 p-3 bg-zinc-800/50 rounded-lg">
              <p className="text-sm text-zinc-400">
                Change:{' '}
                <span className={parseFloat(currentWeight) - parseFloat(startingWeight) >= 0 ? 'text-red-400' : 'text-emerald-400'}>
                  {parseFloat(currentWeight) - parseFloat(startingWeight) >= 0 ? '+' : ''}
                  {(parseFloat(currentWeight) - parseFloat(startingWeight)).toFixed(1)}
                </span>{' '}
                units
              </p>
            </div>
          )}
        </section>

        {/* Cash Savings */}
        <section className="bg-zinc-900/50 border border-zinc-800 rounded-xl p-6 mb-6">
          <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <DollarSign className="h-5 w-5 text-emerald-400" />
            Cash Savings
          </h2>

          <div>
            <label className="block text-sm font-medium text-zinc-400 mb-2">
              Total Cash Savings ($)
            </label>
            <input
              type="number"
              step="0.01"
              value={cashSavings}
              onChange={(e) => setCashSavings(e.target.value)}
              className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 focus:outline-none focus:border-emerald-500"
            />
          </div>
        </section>

        {/* Financial Goals */}
        <section className="bg-zinc-900/50 border border-zinc-800 rounded-xl p-6 mb-6">
          <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <Target className="h-5 w-5 text-emerald-400" />
            Financial Goals
          </h2>

          <div className="space-y-4">
            {goals.map((goal, index) => (
              <div key={index} className="p-4 bg-zinc-950/50 rounded-lg border border-zinc-800">
                <div className="flex items-start gap-3">
                  <div className="flex-1 space-y-3">
                    <input
                      type="text"
                      placeholder="Goal name (e.g., Emergency Fund)"
                      value={goal.name}
                      onChange={(e) => updateGoal(index, 'name', e.target.value)}
                      className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-emerald-500"
                    />

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      <select
                        value={goal.type}
                        onChange={(e) => updateGoal(index, 'type', e.target.value)}
                        className="bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-emerald-500"
                      >
                        <option value="savings">Savings</option>
                        <option value="depay_debt">Pay Debt</option>
                        <option value="investment">Investment</option>
                        <option value="emergency_fund">Emergency Fund</option>
                      </select>

                      <input
                        type="number"
                        step="0.01"
                        placeholder="Target amount ($)"
                        value={goal.target_amount || ''}
                        onChange={(e) => updateGoal(index, 'target_amount', parseFloat(e.target.value) || 0)}
                        className="bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-emerald-500"
                      />

                      <input
                        type="date"
                        value={goal.deadline || ''}
                        onChange={(e) => updateGoal(index, 'deadline', e.target.value)}
                        className="bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-emerald-500"
                      />
                    </div>
                  </div>

                  <button
                    onClick={() => removeGoal(index)}
                    className="p-2 text-red-400 hover:bg-red-900/20 rounded-lg transition-colors"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}

            <button
              onClick={addGoal}
              className="flex items-center gap-2 text-sm text-emerald-400 hover:text-emerald-300 transition-colors"
            >
              <Plus className="h-4 w-4" />
              Add Goal
            </button>
          </div>
        </section>

        {/* Save Button */}
        <div className="flex justify-end">
          <button
            onClick={handleSave}
            disabled={saving}
            className="bg-emerald-500 hover:bg-emerald-600 disabled:opacity-50 px-6 py-2 rounded-lg font-medium transition-colors flex items-center gap-2"
          >
            {saving && <Loader2 className="h-4 w-4 animate-spin" />}
            Save Changes
          </button>
        </div>

        {/* Info */}
        <p className="mt-6 text-sm text-zinc-500">
          This data is used to calculate your health score and financial metrics on the dashboard.
        </p>
      </main>
    </div>
  );
}
