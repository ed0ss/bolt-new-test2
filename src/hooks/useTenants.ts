// 📁 src/hooks/useTenants.ts

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../lib/supabase';
import { useAuth } from '../lib/auth';
import type { Tenant, Plan } from '../types';

export function useTenants() {
  const { roleGroup } = useAuth();

  return useQuery<Tenant[]>({
    queryKey: ['tenants'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('tenants')
        .select('*, plan:plans(*)')
        .order('created_at', { ascending: false });
      if (error) throw error;
      return (data ?? []) as Tenant[];
    },
    enabled: roleGroup === 'platform',
    staleTime: 60_000,
  });
}

export function useCreateTenant() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: Pick<Tenant, 'name' | 'slug' | 'plan_id' | 'status'>) => {
      const { data, error } = await supabase
        .from('tenants')
        .insert(payload)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['tenants'] }),
  });
}

export function useUpdateTenant() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, updates }: { id: string; updates: Partial<Tenant> }) => {
      const { data, error } = await supabase
        .from('tenants')
        .update(updates)
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['tenants'] }),
  });
}

export function usePlans() {
  return useQuery<Plan[]>({
    queryKey: ['plans'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('plans')
        .select('*')
        .order('price_monthly', { ascending: true });
      if (error) throw error;
      return (data ?? []) as Plan[];
    },
    staleTime: 300_000,
  });
}
