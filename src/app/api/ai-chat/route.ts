import { NextResponse } from 'next/server';
import { createServerClient } from '@supabase/ssr';
import type { Database } from '@/lib/database.types';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { message, context } = body;

    if (!message) {
      return NextResponse.json(
        { error: 'Message required' },
        { status: 400 }
      );
    }

    const supabase = createRouteHandlerClient<Database>({ req });
    const { data: { session } } = await supabase.getSession();

    if (!session) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    // Fetch dashboard context from database
    let dashboardContext = '';

    try {
      const [debtsResult, assetsResult, habitsResult, manualEntryResult] =
        await Promise.all([
          supabase
            .from('debts')
            .select('*')
            .eq('user_id', session.user.id),
          supabase
            .from('assets')
            .select('*')
            .eq('user_id', session.user.id),
          supabase
            .from('habits')
            .select('*')
            .eq('user_id', session.user.id)
            .order('date', { ascending: false })
            .limit(30),
          supabase
            .from('manual_entries')
            .select('*')
            .eq('user_id', session.user.id)
            .single(),
        ]);

      const debts = debtsResult?.data || [];
      const assets = assetsResult?.data || [];
      const habits = habitsResult?.data || [];
      const manualEntry = manualEntryResult;

      // Build context summary
      const totalDebt = debts.reduce((sum, d) => sum + (d.amount || 0), 0);
      const totalAssets = assets.reduce((sum, a) => sum + (a.amount || 0), 0);
      const netWorth = totalAssets - totalDebt;

      // Recent habits summary
      let recentHabitsSummary = '';
      if (habits.length > 0) {
        const today = new Date().toISOString().split('T')[0];
        const todayHabit = habits.find((h) => h.date === today);
        const yesterday = new Date();
        yesterday.setDate(yesterday.getDate() - 1);
        const yesterdayStr = yesterday.toISOString().split('T')[0];
        const yesterdayHabit = habits.find((h) => h.date === yesterdayStr);

        if (todayHabit) {
          recentHabitsSummary += `Today: ${todayHabit.workouts ? 'Worked out' : 'No workout'}, ${todayHabit.water_intake}ml water, ${todayHabit.sleep_hours || 'N/A'}h sleep. `;
        }
        if (yesterdayHabit) {
          recentHabitsSummary += `Yesterday: ${yesterdayHabit.workouts ? 'Worked out' : 'No workout'}, ${yesterdayHabit.water_intake}ml water, ${yesterdayHabit.sleep_hours || 'N/A'}h sleep. `;
        }

        // Calculate streaks
        const workouts = habits.filter((h) => h.workouts).length;
        recentHabitsSummary += `Total workouts tracked: ${workouts}. `;
      }

      dashboardContext = `
User Dashboard Context:
- Net Worth: $${netWorth.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
- Total Assets: $${totalAssets.toLocaleString()}
- Total Debt: $${totalDebt.toLocaleString()}
- Recent Habits: ${recentHabitsSummary || 'No recent data'}
      `.trim();

      // Add manual entry context if available
      if (manualEntry) {
        const weightInfo = [];
        if (manualEntry.starting_weight)
          weightInfo.push(`Starting weight: ${manualEntry.starting_weight}`);
        if (manualEntry.current_weight)
          weightInfo.push(`Current weight: ${manualEntry.current_weight}`);
        if (weightInfo.length > 0) {
          dashboardContext += `\nWeight Tracking: ${weightInfo.join(', ')}`;
        }

        const cashSavings = manualEntry.cash_savings || 0;
        if (cashSavings > 0) {
          dashboardContext += `\nCash Savings: $${cashSavings.toLocaleString()}`;
        }
      }
    } catch (dbError) {
      console.error('Error fetching dashboard context:', dbError);
      // Continue with minimal context if DB fetch fails
      dashboardContext = 'Dashboard data available but could not be fetched.';
    }

    // Build system prompt for AI
    const systemPrompt = `You are a personal finance and health assistant.
Analyze the user's dashboard data to provide insights. Be concise, actionable, and encouraging.
Use specific numbers from their data when relevant.

${dashboardContext}

Answer the user's question based on this context. If they ask about something not in the context, say you don't have that information yet.`;

    // Call OpenRouter API with DeepSeek R1
    const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${process.env.OPENROUTER_API_KEY}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': 'https://your-dashboard.vercel.app',
        'X-Title': 'Finance & Health Dashboard',
      },
      body: JSON.stringify({
        model: 'deepseek/deepseek-r1-distill-llama-70b',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: message },
        ],
        stream: true,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('OpenRouter API error:', errorText);
      throw new Error(`OpenRouter API error: ${response.status}`);
    }

    // Create readable stream for streaming response
    const stream = new ReadableStream({
      async start(controller) {
        const reader = response.body?.getReader();
        if (!reader) throw new Error('No reader');

        try {
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;

            const chunk = new TextDecoder().decode(value);
            // Parse SSE chunks
            const lines = chunk.split('\n');
            for (const line of lines) {
              if (line.startsWith('data: ')) {
                const data = JSON.parse(line.slice(6));
                const content = data.choices?.[0]?.delta?.content || '';
                if (content) {
                  controller.enqueue(new TextEncoder().encode(content));
                }
                if (data.choices?.[0]?.finish_reason === 'stop') {
                  controller.close();
                  break;
                }
              }
            }
          }
        } catch (error) {
          controller.error(error);
        }
      },
    });

    return new NextResponse(stream, {
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
      },
    });
  } catch (error) {
    console.error('AI chat error:', error);
    return NextResponse.json(
      { error: 'Failed to get AI response' },
      { status: 500 }
    );
  }
}
