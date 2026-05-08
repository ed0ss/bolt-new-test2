// 📁 src/hooks/useClients.ts

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../lib/supabase';
import { useAuth } from '../lib/auth';
import type { CustomerCompany } from '../types';

export function useClients() {
  const { tenantId, roleGroup } = useAuth();

  return useQuery<CustomerCompany[]>({
    queryKey: ['clients', tenantId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('customer_companies')
        .select('*')
        .order('name', { ascending: true });
      if (error) throw error;
      return (data ?? []) as CustomerCompany[];
    },
    enabled: roleGroup === 'platform' || roleGroup === 'agency',
    staleTime: 60_000,
  });
}

export function useClient(id: string | null) {
  return useQuery<CustomerCompany | null>({
    queryKey: ['client', id],
    queryFn: async () => {
      if (!id) return null;
      const { data, error } = await supabase
        .from('customer_companies')
        .select('*')
        .eq('id', id)
        .maybeSingle();
      if (error) throw error;
      return data as CustomerCompany | null;
    },
    enabled: !!id,
  });
}

export function useCreateClient() {
  const queryClient = useQueryClient();
  const { tenantId } = useAuth();

  return useMutation({
    mutationFn: async (payload: Omit<CustomerCompany, 'id' | 'created_at' | 'updated_at' | 'tenant_id'>) => {
      if (!tenantId) throw new Error('No tenant context');
      const { data, error } = await supabase
        .from('customer_companies')
        .insert({ ...payload, tenant_id: tenantId })
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['clients'] }),
  });
}

export function useUpdateClient() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, updates }: { id: string; updates: Partial<CustomerCompany> }) => {
      const { data, error } = await supabase
        .from('customer_companies')
        .update(updates)
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['clients'] }),
  });
}
