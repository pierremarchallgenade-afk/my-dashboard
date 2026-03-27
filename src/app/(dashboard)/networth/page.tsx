'use client';

import { useEffect, useState } from 'react';
import { createBrowserClient } from '@supabase/ssr';
import Link from 'next/link';
import {
  TrendingUp,
  DollarSign,
  Trash2,
  Plus,
  Loader2,
} from 'lucide-react';
import { useDashboardStore } from '@/lib/store';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip as RechartsTooltip, Legend } from 'recharts';

interface Asset {
  id: string;
  user_id: string;
  name: string;
  amount: number;
  type: string;
}

const ASSET_COLORS = {
  cash: '#10b981',
  investment: '#3b82f6',
  real_estate: '#8b5cf6',
  vehicle: '#f59e0b',
  other: '#6b7280',
};

const LIABILITY_COLORS = {
  credit_card: '#ef4444',
  student_loan: '#f97316',
  car_loan: '#eab308',
  mortgage: '#ec4899',
  personal_loan: '#6366f1',
  medical: '#a855f7',
  other: '#6b7280',
};

export default function NetWorthPage() {
  const supabase = createClientComponentClient();
  const [loading, setLoading] = useState(true);
  const [assets, setAssets] = useState<Asset[]>([]);
  const [debts, setDebts] = useState<any[]>([]);
  const [isAddingAsset, setIsAddingAsset] = useState(false);
  const [newAsset, setNewAsset] = useState({
    name: '',
    amount: '',
    type: 'cash' as string,
  });

  const { assets: storeAssets, debts: storeDebts, deleteAsset } = useDashboardStore();

  useEffect(() => {
    fetchData();
  }, []);

  // Sync with stores when they update
  useEffect(() => {
    if (storeAssets.length > 0) setAssets(storeAssets);
    if (storeDebts.length > 0) setDebts(storeDebts);
  }, [storeAssets, storeDebts]);

  const fetchData = async () => {
    try {
      const { data: { session } } = await supabase.getSession();
      if (!session) return;

      const [assetsRes, debtsRes] = await Promise.all([
        supabase.from('assets').select('*').eq('user_id', session.user.id),
        supabase.from('debts').select('*').eq('user_id', session.user.id),
      ]);

      if (assetsRes.data) setAssets(assetsRes.data);
      if (debtsRes.data) setDebts(debtsRes.data);
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleAddAsset = async () => {
    try {
      const { data: { session } } = await supabase.getSession();
      if (!session) return;

      const asset = {
        user_id: session.user.id,
        name: newAsset.name,
        amount: parseFloat(newAsset.amount),
        type: newAsset.type as any,
      };

      const { data } = await supabase.from('assets').insert([asset]).select();
      if (data) setAssets([...assets, data[0]]);

      setIsAddingAsset(false);
      setNewAsset({ name: '', amount: '', type: 'cash' });
    } catch (error) {
      console.error('Error adding asset:', error);
    }
  };

  const handleDeleteAsset = async (id: string) => {
    try {
      await supabase.from('assets').delete().eq('id', id);
      setAssets(assets.filter((a) => a.id !== id));
      deleteAsset(id);
    } catch (error) {
      console.error('Error deleting asset:', error);
    }
  };

  const totalAssets = assets.reduce((sum, a) => sum + a.amount, 0);
  const totalDebts = debts.reduce((sum, d) => sum + d.amount, 0);
  const netWorth = totalAssets - totalDebts;

  // Prepare chart data for pie chart (assets only)
  const assetChartData = assets.map((a) => ({
    name: a.name,
    value: a.amount,
    color: ASSET_COLORS[a.type as keyof typeof ASSET_COLORS] || '#6b7280',
  }));

  // Prepare chart data for doughnut (assets vs liabilities)
  const comparisonData = [
    { name: 'Assets', value: totalAssets, color: '#10b981' },
    { name: 'Liabilities', value: totalDebts, color: '#ef4444' },
  ];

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
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
          <h1 className="text-xl font-bold tracking-tight">Net Worth</h1>

          <button
            onClick={() => setIsAddingAsset(true)}
            className="bg-emerald-500 hover:bg-emerald-600 px-4 py-2 rounded-lg text-sm font-medium transition-colors flex items-center gap-2"
          >
            <Plus className="h-4 w-4" />
            Add Asset
          </button>
        </div>

        {/* Summary Cards */}
        <div className="max-w-7xl mx-auto px-4 py-6 grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-zinc-900/50 border border-zinc-800 rounded-xl p-6">
            <p className="text-sm text-zinc-400 mb-2 flex items-center gap-2">
              <TrendingUp className="h-4 w-4" />
              Net Worth
            </p>
            <p className={`text-3xl font-bold tracking-tight ${netWorth >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
              ${netWorth.toLocaleString(undefined, { minimumFractionDigits: 2 })}
            </p>
          </div>

          <div className="bg-zinc-900/50 border border-zinc-800 rounded-xl p-6">
            <p className="text-sm text-zinc-400 mb-2 flex items-center gap-2">
              <DollarSign className="h-4 w-4 text-emerald-400" />
              Total Assets
            </p>
            <p className="text-3xl font-bold tracking-tight text-emerald-400">
              ${totalAssets.toLocaleString(undefined, { minimumFractionDigits: 2 })}
            </p>
          </div>

          <div className="bg-zinc-900/50 border border-zinc-800 rounded-xl p-6">
            <p className="text-sm text-zinc-400 mb-2 flex items-center gap-2">
              <DollarSign className="h-4 w-4 text-red-400" />
              Total Liabilities
            </p>
            <p className="text-3xl font-bold tracking-tight text-red-400">
              ${totalDebts.toLocaleString(undefined, { minimumFractionDigits: 2 })}
            </p>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-8">
        {/* Add Asset Form */}
        {isAddingAsset && (
          <div className="bg-zinc-900/50 border border-zinc-800 rounded-xl p-6 mb-6">
            <h3 className="text-lg font-semibold mb-4">Add New Asset</h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
              <input
                type="text"
                placeholder="Asset name (e.g., Savings Account)"
                value={newAsset.name}
                onChange={(e) => setNewAsset({ ...newAsset, name: e.target.value })}
                className="bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 focus:outline-none focus:border-emerald-500"
              />

              <input
                type="number"
                step="0.01"
                placeholder="Value ($)"
                value={newAsset.amount}
                onChange={(e) => setNewAsset({ ...newAsset, amount: e.target.value })}
                className="bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 focus:outline-none focus:border-emerald-500"
              />

              <select
                value={newAsset.type}
                onChange={(e) => setNewAsset({ ...newAsset, type: e.target.value })}
                className="bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 focus:outline-none focus:border-emerald-500 md:col-span-2"
              >
                <option value="cash">Cash / Bank Account</option>
                <option value="investment">Investment (Stocks, Crypto, etc.)</option>
                <option value="real_estate">Real Estate</option>
                <option value="vehicle">Vehicle</option>
                <option value="other">Other</option>
              </select>
            </div>

            <div className="flex gap-2 justify-end">
              <button
                onClick={() => setIsAddingAsset(false)}
                className="px-4 py-2 text-zinc-400 hover:text-white transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleAddAsset}
                className="bg-emerald-500 hover:bg-emerald-600 px-4 py-2 rounded-lg font-medium transition-colors"
              >
                Add Asset
              </button>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Assets List */}
          <div className="lg:col-span-2 space-y-4">
            {assets.length === 0 ? (
              <div className="bg-zinc-900/50 border border-zinc-800 rounded-xl p-12 text-center">
                <DollarSign className="h-12 w-12 text-zinc-600 mx-auto mb-4" />
                <p className="text-zinc-400 mb-4">No assets tracked yet</p>
                <button
                  onClick={() => setIsAddingAsset(true)}
                  className="bg-emerald-500 hover:bg-emerald-600 px-6 py-2 rounded-lg font-medium transition-colors"
                >
                  Add Your First Asset
                </button>
              </div>
            ) : (
              <>
                <h3 className="text-sm font-medium text-zinc-400 mb-3">Assets</h3>
                {assets.map((asset) => (
                  <div key={asset.id} className="bg-zinc-900/50 border border-zinc-800 rounded-xl p-6">
                    <div className="flex items-start justify-between mb-2">
                      <div>
                        <h4 className="font-semibold">{asset.name}</h4>
                        <p className="text-sm text-zinc-500 capitalize">{asset.type.replace('_', ' ')}</p>
                      </div>
                      <button
                        onClick={() => handleDeleteAsset(asset.id)}
                        className="p-2 text-red-400 hover:bg-red-900/20 rounded-lg transition-colors"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                    <p className="text-xl font-bold text-emerald-400">
                      ${asset.amount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </p>
                  </div>
                ))}

                {/* Liabilities List */}
                {debts.length > 0 && (
                  <>
                    <h3 className="text-sm font-medium text-zinc-400 mb-3 mt-8">Liabilities</h3>
                    {debts.map((debt) => (
                      <div key={debt.id} className="bg-zinc-900/50 border border-zinc-800 rounded-xl p-6">
                        <div className="flex items-start justify-between mb-2">
                          <div>
                            <h4 className="font-semibold">{debt.name}</h4>
                            <p className="text-sm text-zinc-500 capitalize">{debt.category.replace('_', ' ')}</p>
                          </div>
                        </div>
                        <p className="text-xl font-bold text-red-400">
                          ${debt.amount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </p>
                      </div>
                    ))}
                  </>
                )}
              </>
            )}
          </div>

          {/* Charts */}
          <div className="space-y-6">
            {/* Assets vs Liabilities */}
            <div className="bg-zinc-900/50 border border-zinc-800 rounded-xl p-6">
              <h3 className="text-sm font-medium text-zinc-400 mb-4">Assets vs Liabilities</h3>

              {totalAssets > 0 || totalDebts > 0 ? (
                <>
                  <ResponsiveContainer width="100%" height={200}>
                    <PieChart>
                      <Pie
                        data={comparisonData}
                        cx="50%"
                        cy="50%"
                        innerRadius={50}
                        outerRadius={70}
                        paddingAngle={4}
                        dataKey="value"
                      >
                        {comparisonData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <RechartsTooltip
                        contentStyle={{ backgroundColor: '#18181b', border: '1px solid #27272a' }}
                        labelStyle={{ color: '#a1a1aa' }}
                        formatter={(value: number) => [`$${value.toLocaleString()}`, undefined]}
                      />
                    </PieChart>
                  </ResponsiveContainer>

                  <div className="mt-4 space-y-2">
                    {comparisonData.map((entry, index) => (
                      <div key={index} className="flex items-center justify-between text-sm">
                        <div className="flex items-center gap-2">
                          <div className="w-3 h-3 rounded-full" style={{ backgroundColor: entry.color }} />
                          <span className="text-zinc-400">{entry.name}</span>
                        </div>
                        <span className="font-medium">${entry.value.toLocaleString()}</span>
                      </div>
                    ))}
                  </div>

                  {/* Debt-to-Asset Ratio */}
                  {totalAssets > 0 && (
                    <div className="mt-4 p-3 bg-zinc-800/50 rounded-lg">
                      <p className="text-xs text-zinc-400 mb-1">Debt-to-Asset Ratio</p>
                      <p className={`font-semibold ${totalDebts / totalAssets > 0.5 ? 'text-yellow-400' : 'text-emerald-400'}`}>
                        {((totalDebts / totalAssets) * 100).toFixed(1)}%
                      </p>
                    </div>
                  )}
                </>
              ) : (
                <p className="text-sm text-zinc-500 text-center py-8">No data yet</p>
              )}
            </div>

            {/* Asset Breakdown */}
            {assetChartData.length > 1 && (
              <div className="bg-zinc-900/50 border border-zinc-800 rounded-xl p-6">
                <h3 className="text-sm font-medium text-zinc-400 mb-4">Asset Breakdown</h3>

                <ResponsiveContainer width="100%" height={200}>
                  <PieChart>
                    <Pie
                      data={assetChartData}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={80}
                      paddingAngle={2}
                      dataKey="value"
                    >
                      {assetChartData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <RechartsTooltip
                      contentStyle={{ backgroundColor: '#18181b', border: '1px solid #27272a' }}
                      labelStyle={{ color: '#a1a1aa' }}
                      formatter={(value: number) => [`$${value.toLocaleString()}`, undefined]}
                    />
                  </PieChart>
                </ResponsiveContainer>

                <div className="mt-4 space-y-2">
                  {assetChartData.map((entry, index) => (
                    <div key={index} className="flex items-center justify-between text-sm">
                      <div className="flex items-center gap-2">
                        <div className="w-3 h-3 rounded-full" style={{ backgroundColor: entry.color }} />
                        <span className="text-zinc-400">{entry.name}</span>
                      </div>
                      <span className="font-medium">${entry.value.toLocaleString()}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Tips */}
            <div className="bg-zinc-900/50 border border-zinc-800 rounded-xl p-6">
              <h4 className="text-sm font-medium mb-3 flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-emerald-400" />
                Net Worth Tips
              </h4>
              <ul className="space-y-1 text-xs text-zinc-400">
                <li>• Increase assets: Save more, invest wisely</li>
                <li>• Reduce liabilities: Pay down high-interest debt first</li>
                <li>• Track regularly: Update monthly for accurate picture</li>
              </ul>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
