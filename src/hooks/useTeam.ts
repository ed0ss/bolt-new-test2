// 📁 src/hooks/useTeam.ts

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../lib/supabase';
import { useAuth } from '../lib/auth';
import type { Profile } from '../types';

export function useTeam() {
  const { tenantId, roleGroup } = useAuth();

  return useQuery<Profile[]>({
    queryKey: ['team', tenantId],
    queryFn: async () => {
      let query = supabase
        .from('profiles')
        .select('*')
        .in('role', ['agency_admin', 'agency_agent'])
        .order('full_name', { ascending: true });

      if (tenantId) {
        query = query.eq('tenant_id', tenantId);
      }

      const { data, error } = await query;
      if (error) throw error;
      return (data ?? []) as Profile[];
    },
    enabled: roleGroup === 'agency' || roleGroup === 'platform',
    staleTime: 60_000,
  });
}

export function useInviteAgent() {
  const queryClient = useQueryClient();
  const { tenantId } = useAuth();

  return useMutation({
    mutationFn: async ({ email, full_name, role }: { email: string; full_name: string; role: 'agency_admin' | 'agency_agent' }) => {
      if (!tenantId) throw new Error('No tenant context');
      const { error } = await supabase.auth.admin.inviteUserByEmail(email, {
        data: { full_name, role, tenant_id: tenantId },
      });
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['team'] }),
  });
}

export function useNotifications() {
  const { user } = useAuth();

  return useQuery({
    queryKey: ['notifications', user?.id],
    queryFn: async () => {
      if (!user) return [];
      const { data, error } = await supabase
        .from('notifications')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(20);
      if (error) throw error;
      return data ?? [];
    },
    enabled: !!user,
    staleTime: 15_000,
    refetchInterval: 30_000,
  });
}

export function useMarkNotificationRead() {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async (notificationId: string) => {
      const { error } = await supabase
        .from('notifications')
        .update({ read: true })
        .eq('id', notificationId);
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['notifications', user?.id] }),
  });
}
