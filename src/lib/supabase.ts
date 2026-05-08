// 📁 src/lib/supabase.ts

import { createClient } from '@supabase/supabase-js';
import type { UserRole, RoleGroup, UserMeta } from '../types';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase environment variables');
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
  realtime: {
    params: { eventsPerSecond: 10 },
  },
});

export function getRoleGroup(role: UserRole): RoleGroup {
  if (role.startsWith('platform')) return 'platform';
  if (role.startsWith('agency')) return 'agency';
  return 'customer';
}

export async function getCurrentUserMeta(): Promise<UserMeta | null> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  const meta = user.user_metadata as UserMeta;
  return {
    role: meta?.role ?? 'customer_user',
    tenant_id: meta?.tenant_id ?? null,
    customer_company_id: meta?.customer_company_id ?? null,
    full_name: meta?.full_name,
    avatar_url: meta?.avatar_url,
  };
}

export async function getProfile(userId: string) {
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .maybeSingle();

  if (error) throw error;
  return data;
}

export async function updateProfile(userId: string, updates: Partial<{ full_name: string; avatar_url: string }>) {
  const { data, error } = await supabase
    .from('profiles')
    .update({ ...updates, updated_at: new Date().toISOString() })
    .eq('id', userId)
    .select()
    .single();

  if (error) throw error;
  return data;
}

export function getAvatarUrl(path: string | null): string {
  if (!path) return `https://ui-avatars.com/api/?background=0ea5e9&color=fff&size=128&name=U`;
  if (path.startsWith('http')) return path;
  const { data } = supabase.storage.from('avatars').getPublicUrl(path);
  return data.publicUrl;
}

const REGISTER_URL = `${supabaseUrl}/functions/v1/register`;

export async function callRegisterFn(
  method: 'POST' | 'PATCH' | 'DELETE',
  body: Record<string, unknown>
): Promise<{ ok?: boolean; error?: string; user_id?: string; tenant_id?: string; invited?: boolean }> {
  const { data: { session } } = await supabase.auth.getSession();
  const token = session?.access_token ?? import.meta.env.VITE_SUPABASE_ANON_KEY;

  const res = await fetch(REGISTER_URL, {
    method,
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`,
    },
    body: JSON.stringify(body),
  });
  return res.json();
}

export default supabase;
