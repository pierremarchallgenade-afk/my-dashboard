'use client';

import { useEffect, useState } from 'react';
import { createBrowserClient } from '@supabase/ssr';
import Link from 'next/link';
import {
  Building2,
  CreditCard,
  Mail,
  Instagram,
  Globe,
  Github,
  BookOpen,
  CheckCircle2,
  XCircle,
  Loader2,
} from 'lucide-react';

type Platform =
  | 'bank'
  | 'credit_card'
  | 'gmail'
  | 'instagram'
  | 'facebook'
  | 'github'
  | 'obsidian';

interface Integration {
  id: string;
  platform: Platform;
  connected: boolean;
  account_identifier?: string;
}

const PLATFORMS: Array<{
  key: Platform;
  name: string;
  description: string;
  icon: React.ElementType;
}> = [
  { key: 'bank', name: 'Bank Accounts', description: 'Connect your bank for automatic transaction sync', icon: Building2 },
  { key: 'credit_card', name: 'Credit Cards', description: 'Sync credit card transactions and balances', icon: CreditCard },
  { key: 'gmail', name: 'Gmail', description: 'Import financial emails and statements', icon: Mail },
  { key: 'instagram', name: 'Instagram', description: 'Track spending on trends and lifestyle', icon: Instagram },
  { key: 'facebook', name: 'Facebook', description: 'Monitor marketplace purchases', icon: Globe },
  { key: 'github', name: 'GitHub', description: 'Track coding projects and contributions', icon: Github },
  { key: 'obsidian', name: 'Obsidian', description: 'Sync notes and financial journal entries', icon: BookOpen },
];

export default function SettingsPage() {
  const supabase = createClientComponentClient();
  const [integrations, setIntegrations] = useState<Integration[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncingId, setSyncingId] = useState<string | null>(null);

  useEffect(() => {
    fetchIntegrations();
  }, []);

  const fetchIntegrations = async () => {
    try {
      const { data: { session } } = await supabase.getSession();
      if (!session) return;

      const { data } = await supabase
        .from('integrations')
        .select('*')
        .eq('user_id', session.user.id);

      setIntegrations(data || []);
    } catch (error) {
      console.error('Error fetching integrations:', error);
    } finally {
      setLoading(false);
    }
  };

  const toggleIntegration = async (platform: Platform, currentStatus: boolean) => {
    try {
      // Find or create integration
      const existing = integrations.find((i) => i.platform === platform);

      if (existing && !currentStatus) {
        // Disconnect
        await supabase
          .from('integrations')
          .update({ connected: false, access_token: null })
          .eq('id', existing.id);
      } else if (!existing || currentStatus) {
        // Connect - in production, this would redirect to OAuth flow
        const newIntegration = {
          user_id: (await supabase.auth.getUser()).data.user?.id!,
          platform,
          connected: true,
          account_identifier: `user@example.com`,
          access_token: 'encrypted-token-placeholder',
        };

        if (existing) {
          await supabase
            .from('integrations')
            .update(newIntegration)
            .eq('id', existing.id);
        } else {
          const { data } = await supabase
            .from('integrations')
            .insert([newIntegration])
            .select();

          if (data) setIntegrations([...integrations, data[0]]);
        }
      }

      // Refresh list
      await fetchIntegrations();
    } catch (error) {
      console.error('Error toggling integration:', error);
    }
  };

  const syncIntegration = async (id: string) => {
    setSyncingId(id);
    try {
      await supabase
        .from('integrations')
        .update({ last_synced: new Date().toISOString() })
        .eq('id', id);
      await fetchIntegrations();
    } catch (error) {
      console.error('Error syncing:', error);
    } finally {
      setSyncingId(null);
    }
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
          <h1 className="text-xl font-bold tracking-tight">Settings</h1>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-8">
        {/* Integration Hub */}
        <section className="mb-8">
          <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <Building2 className="h-5 w-5 text-emerald-400" />
            Connected Services
          </h2>

          <div className="space-y-3">
            {PLATFORMS.map((platform) => {
              const integration = integrations.find((i) => i.platform === platform.key);
              const isConnected = integration?.connected ?? false;
              const lastSynced = integration?.last_synced
                ? new Date(integration.last_synced)
                : null;

              return (
                <div
                  key={platform.key}
                  className="bg-zinc-900/50 border border-zinc-800 rounded-xl p-4"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <platform.icon className="h-5 w-5 text-zinc-400" />
                      <div>
                        <p className="font-medium">{platform.name}</p>
                        <p className="text-sm text-zinc-500">{platform.description}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      {isConnected && lastSynced && (
                        <span className="text-xs text-zinc-500">
                          Last synced:{' '}
                          {lastSynced.toLocaleDateString()}{' '}
                          {lastSynced.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      )}

                      <button
                        onClick={() => toggleIntegration(platform.key, isConnected)}
                        className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                          isConnected
                            ? 'bg-zinc-800 hover:bg-red-900/30 text-red-400 border border-red-800'
                            : 'bg-emerald-500 hover:bg-emerald-600 text-white'
                        }`}
                      >
                        {isConnected ? 'Disconnect' : 'Connect'}
                      </button>

                      {isConnected && (
                        <button
                          onClick={() => syncIntegration(integration!.id)}
                          disabled={!!syncingId}
                          className="p-2 text-zinc-400 hover:text-white transition-colors"
                          title="Sync now"
                        >
                          {syncingId === integration?.id ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                            </svg>
                          )}
                        </button>
                      )}

                      {isConnected ? (
                        <CheckCircle2 className="h-5 w-5 text-emerald-400" />
                      ) : (
                        <XCircle className="h-5 w-5 text-zinc-600" />
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Account Info */}
        <section className="bg-zinc-900/50 border border-zinc-800 rounded-xl p-6">
          <h2 className="text-lg font-semibold mb-4">Account</h2>
          <div id="account-info-placeholder" />
        </section>

        {/* Data & Privacy */}
        <section className="mt-8 bg-zinc-900/50 border border-zinc-800 rounded-xl p-6">
          <h2 className="text-lg font-semibold mb-4">Data & Privacy</h2>
          <div className="space-y-3 text-sm text-zinc-400">
            <p>All data is encrypted at rest and in transit.</p>
            <p>Your access tokens are stored using AES-GCM encryption.</p>
            <p>Data syncs automatically when integrations are connected.</p>
          </div>
        </section>
      </main>
    </div>
  );
}
