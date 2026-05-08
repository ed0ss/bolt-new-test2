// 📁 src/hooks/useTickets.ts

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../lib/supabase';
import { useAuth } from '../lib/auth';
import type { Ticket, CreateTicketPayload, TicketStatus, TicketPriority } from '../types';

interface TicketFilters {
  status?: TicketStatus;
  priority?: TicketPriority;
  assigned_agent_id?: string;
  customer_company_id?: string;
  search?: string;
}

export function useTickets(filters: TicketFilters = {}) {
  const { roleGroup, tenantId, customerCompanyId } = useAuth();

  return useQuery<Ticket[]>({
    queryKey: ['tickets', roleGroup, tenantId, customerCompanyId, filters],
    queryFn: async () => {
      let query = supabase
        .from('tickets')
        .select(`
          *,
          customer_company:customer_companies(id, name, logo_url),
          assigned_agent:profiles!tickets_assigned_agent_id_fkey(id, full_name, avatar_url),
          created_by:profiles!tickets_created_by_id_fkey(id, full_name, avatar_url)
        `)
        .order('created_at', { ascending: false });

      if (filters.status) query = query.eq('status', filters.status);
      if (filters.priority) query = query.eq('priority', filters.priority);
      if (filters.assigned_agent_id) query = query.eq('assigned_agent_id', filters.assigned_agent_id);
      if (filters.customer_company_id) query = query.eq('customer_company_id', filters.customer_company_id);
      if (filters.search) {
        query = query.or(`title.ilike.%${filters.search}%,description.ilike.%${filters.search}%`);
      }

      const { data, error } = await query;
      if (error) throw error;
      return (data ?? []) as Ticket[];
    },
    staleTime: 30_000,
  });
}

export function useTicket(id: string | null) {
  return useQuery<Ticket | null>({
    queryKey: ['ticket', id],
    queryFn: async () => {
      if (!id) return null;
      const { data, error } = await supabase
        .from('tickets')
        .select(`
          *,
          customer_company:customer_companies(id, name, logo_url),
          assigned_agent:profiles!tickets_assigned_agent_id_fkey(id, full_name, avatar_url, email),
          created_by:profiles!tickets_created_by_id_fkey(id, full_name, avatar_url, email)
        `)
        .eq('id', id)
        .maybeSingle();
      if (error) throw error;
      return data as Ticket | null;
    },
    enabled: !!id,
  });
}

export function useCreateTicket() {
  const queryClient = useQueryClient();
  const { user, tenantId, customerCompanyId, roleGroup } = useAuth();

  return useMutation({
    mutationFn: async (payload: CreateTicketPayload) => {
      const resolvedTenantId = tenantId;
      const resolvedCompanyId = roleGroup === 'customer' ? customerCompanyId : payload.customer_company_id;

      if (!resolvedTenantId || !resolvedCompanyId || !user) {
        throw new Error('Missing required context for ticket creation');
      }

      const { data, error } = await supabase
        .from('tickets')
        .insert({
          tenant_id: resolvedTenantId,
          customer_company_id: resolvedCompanyId,
          created_by_id: payload.reporter_id ?? user.id,
          title: payload.title,
          description: payload.description,
          priority: payload.priority,
          category: payload.category,
          tags: payload.tags ?? [],
          due_date: payload.due_date ?? null,
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tickets'] });
      queryClient.invalidateQueries({ queryKey: ['ticket-stats'] });
    },
  });
}

export function useUpdateTicket() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, updates }: { id: string; updates: Partial<Ticket> }) => {
      const { data, error } = await supabase
        .from('tickets')
        .update(updates)
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: (_, { id }) => {
      queryClient.invalidateQueries({ queryKey: ['tickets'] });
      queryClient.invalidateQueries({ queryKey: ['ticket', id] });
      queryClient.invalidateQueries({ queryKey: ['ticket-stats'] });
    },
  });
}

export function useTicketStats() {
  const { roleGroup, tenantId, customerCompanyId } = useAuth();

  return useQuery({
    queryKey: ['ticket-stats', roleGroup, tenantId, customerCompanyId],
    queryFn: async () => {
      let query = supabase.from('tickets').select('status, priority');

      const { data, error } = await query;
      if (error) throw error;

      const tickets = data ?? [];
      return {
        total: tickets.length,
        open: tickets.filter(t => ['new', 'open', 'in_progress', 'waiting'].includes(t.status)).length,
        resolved: tickets.filter(t => ['resolved', 'closed'].includes(t.status)).length,
        critical: tickets.filter(t => t.priority === 'critical').length,
      };
    },
    staleTime: 60_000,
  });
}

export function useTicketComments(ticketId: string | null) {
  return useQuery({
    queryKey: ['ticket-comments', ticketId],
    queryFn: async () => {
      if (!ticketId) return [];
      const { data, error } = await supabase
        .from('ticket_comments')
        .select('*, author:profiles(id, full_name, avatar_url, role)')
        .eq('ticket_id', ticketId)
        .order('created_at', { ascending: true });
      if (error) throw error;
      return data ?? [];
    },
    enabled: !!ticketId,
  });
}

export function useAddComment() {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async ({
      ticketId,
      content,
      isInternal = false,
    }: {
      ticketId: string;
      content: string;
      isInternal?: boolean;
    }) => {
      if (!user) throw new Error('Not authenticated');
      const { data, error } = await supabase
        .from('ticket_comments')
        .insert({ ticket_id: ticketId, author_id: user.id, content, is_internal: isInternal })
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: (_, { ticketId }) => {
      queryClient.invalidateQueries({ queryKey: ['ticket-comments', ticketId] });
    },
  });
}
