// 📁 src/lib/db-init.ts

import { SupabaseClient } from '@supabase/supabase-js';

async function execSQL(supabase: SupabaseClient, sql: string): Promise<void> {
  const { error } = await supabase.rpc('exec_sql', { sql });
  if (error && !error.message.includes('already exists') && !error.message.includes('duplicate')) {
    console.warn('[db-init] SQL warning:', error.message);
  }
}

export async function ensureSchema(supabase: SupabaseClient): Promise<{ success: boolean; error?: string }> {
  try {
    // Seed default plans if empty — safe idempotent operation
    const { data: existingPlans, error: plansErr } = await supabase
      .from('plans')
      .select('id')
      .limit(1);

    if (plansErr) {
      // Tables not ready yet — skip silently
      console.warn('[db-init] Plans table not ready:', plansErr.message);
      return { success: true };
    }

    if (!existingPlans || existingPlans.length === 0) {
      await supabase.from('plans').insert([
        {
          name: 'Free',
          description: 'Get started at no cost',
          price_monthly: 0,
          max_agents: 1,
          max_customers: 3,
          max_tickets_month: 30,
          features: { branding: false, api_access: false, priority_support: false },
        },
        {
          name: 'Starter',
          description: 'Perfect for small teams',
          price_monthly: 29,
          max_agents: 3,
          max_customers: 10,
          max_tickets_month: 200,
          features: { branding: false, api_access: false, priority_support: false },
        },
        {
          name: 'Professional',
          description: 'For growing agencies',
          price_monthly: 79,
          max_agents: 10,
          max_customers: 50,
          max_tickets_month: 1000,
          features: { branding: true, api_access: false, priority_support: true },
        },
        {
          name: 'Enterprise',
          description: 'Unlimited scale',
          price_monthly: 199,
          max_agents: -1,
          max_customers: -1,
          max_tickets_month: -1,
          features: { branding: true, api_access: true, priority_support: true },
        },
      ]);
    }

    return { success: true };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.warn('[db-init] Non-critical error:', msg);
    // Always return success — schema is managed via migrations
    return { success: true };
  }
}
