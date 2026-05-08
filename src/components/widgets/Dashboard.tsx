import React, { useState } from 'react';
import { Ticket, CheckCircle2, AlertTriangle, TrendingUp, Building2, Users, Clock } from 'lucide-react';
import { StatCard, StatGrid } from './StatsCard';
import { WidgetCard } from '../portal/WidgetCard';
import { TicketDetailModal } from './TicketDetailModal';
import { useTicketStats, useTickets } from '../../hooks/useTickets';
import { useAuth } from '../../lib/auth';
import { useClients } from '../../hooks/useClients';
import { useTeam } from '../../hooks/useTeam';
import { useTenants } from '../../hooks/useTenants';
import { usePortalNav } from '../../hooks/usePortalNav';
import { useI18n } from '../../lib/i18n';
import type { Ticket as TicketType, TicketPriority } from '../../types';

const PRIORITY_COLORS: Record<TicketPriority, string> = {
  low: 'text-theme-muted',
  medium: 'text-sky-500',
  high: 'text-amber-500',
  critical: 'text-red-500',
};

const STATUS_COLORS: Record<string, string> = {
  new: 'bg-slate-500',
  open: 'bg-sky-500',
  in_progress: 'bg-amber-500',
  waiting: 'bg-orange-500',
  resolved: 'bg-emerald-500',
  closed: 'bg-slate-600',
};

function RecentTickets({ tickets, onSelect }: { tickets: TicketType[]; onSelect: (id: string) => void }) {
  const { t } = useI18n();
  return (
    <WidgetCard title={t('dash_recent_tickets')} subtitle={t('dash_latest_activity')}>
      <div className="space-y-3">
        {tickets.slice(0, 5).map((ticket) => (
          <div
            key={ticket.id}
            onClick={() => onSelect(ticket.id)}
            className="flex items-center gap-3 p-3 rounded-xl bg-theme-surface-2 hover:bg-theme-surface-3 cursor-pointer transition-colors group"
          >
            <div className={`w-1.5 h-10 rounded-full ${STATUS_COLORS[ticket.status] ?? 'bg-slate-500'}`} />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-theme-primary truncate group-hover:text-sky-500 transition-colors">{ticket.title}</p>
              <p className="text-xs text-theme-muted truncate">{ticket.customer_company?.name ?? t('dash_unknown_client')}</p>
            </div>
            <span className={`text-xs font-medium capitalize ${PRIORITY_COLORS[ticket.priority]}`}>{ticket.priority}</span>
          </div>
        ))}
        {tickets.length === 0 && (
          <p className="text-sm text-theme-muted text-center py-4">{t('dash_no_recent_tickets')}</p>
        )}
      </div>
    </WidgetCard>
  );
}

export function PlatformDashboard() {
  const { t } = useI18n();
  const { data: stats } = useTicketStats();
  const { data: tenants = [] } = useTenants();
  const { data: tickets = [], isLoading } = useTickets();
  const { navigate } = usePortalNav();
  const [selectedTicketId, setSelectedTicketId] = useState<string | null>(null);

  const activeTenants = tenants.filter((t) => t.status === 'active').length;

  return (
    <div className="space-y-6">
      <StatGrid>
        <StatCard label={t('dash_total_tenants')} value={tenants.length} icon={Building2} color="sky" loading={!tenants} />
        <StatCard label={t('dash_active_tenants')} value={activeTenants} icon={CheckCircle2} color="emerald" />
        <StatCard label={t('dash_open_tickets')} value={stats?.open ?? 0} icon={Ticket} color="amber" loading={!stats} />
        <StatCard label={t('dash_critical')} value={stats?.critical ?? 0} icon={AlertTriangle} color="red" loading={!stats} />
      </StatGrid>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <RecentTickets tickets={tickets} onSelect={setSelectedTicketId} />
        </div>
        <WidgetCard title={t('dash_quick_actions')}>
          <div className="space-y-2">
            {[
              { labelKey: 'dash_manage_tenants', view: 'tenants' as const, icon: Building2, color: 'sky' },
              { labelKey: 'dash_view_plans', view: 'plans' as const, icon: TrendingUp, color: 'emerald' },
              { labelKey: 'nav_audit_log', view: 'audit-log' as const, icon: Clock, color: 'amber' },
            ].map((action) => (
              <button
                key={action.view}
                onClick={() => navigate(action.view)}
                className="w-full flex items-center gap-3 p-3 rounded-xl bg-theme-surface-2 hover:bg-theme-surface-3 transition-colors text-left group"
              >
                <div className={`w-8 h-8 bg-${action.color}-500/10 rounded-lg flex items-center justify-center`}>
                  <action.icon size={15} className={`text-${action.color}-500`} />
                </div>
                <span className="text-sm text-theme-secondary group-hover:text-theme-primary transition-colors">{t(action.labelKey as any)}</span>
              </button>
            ))}
          </div>
        </WidgetCard>
      </div>

      <TicketDetailModal
        ticketId={selectedTicketId}
        open={!!selectedTicketId}
        onClose={() => setSelectedTicketId(null)}
      />
    </div>
  );
}

export function AgencyDashboard() {
  const { t } = useI18n();
  const { data: stats } = useTicketStats();
  const { data: clients = [] } = useClients();
  const { data: team = [] } = useTeam();
  const { data: tickets = [] } = useTickets();
  const { navigate } = usePortalNav();
  const [selectedTicketId, setSelectedTicketId] = useState<string | null>(null);

  return (
    <div className="space-y-6">
      <StatGrid>
        <StatCard label={t('dash_total_tickets')} value={stats?.total ?? 0} icon={Ticket} color="sky" loading={!stats} />
        <StatCard label={t('dash_open')} value={stats?.open ?? 0} icon={Clock} color="amber" loading={!stats} />
        <StatCard label={t('dash_resolved')} value={stats?.resolved ?? 0} icon={CheckCircle2} color="emerald" loading={!stats} />
        <StatCard label={t('dash_critical')} value={stats?.critical ?? 0} icon={AlertTriangle} color="red" loading={!stats} />
      </StatGrid>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <RecentTickets tickets={tickets} onSelect={setSelectedTicketId} />
        </div>
        <div className="space-y-4">
          <WidgetCard title={t('dash_overview')}>
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Building2 size={15} className="text-theme-secondary" />
                  <span className="text-sm text-theme-secondary">{t('dash_clients')}</span>
                </div>
                <span className="text-sm font-semibold text-theme-primary">{clients.length}</span>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Users size={15} className="text-theme-secondary" />
                  <span className="text-sm text-theme-secondary">{t('dash_team_members')}</span>
                </div>
                <span className="text-sm font-semibold text-theme-primary">{team.length}</span>
              </div>
            </div>
          </WidgetCard>
          <WidgetCard title={t('dash_quick_actions')}>
            <div className="space-y-2">
              {[
                { labelKey: 'dash_all_tickets', view: 'tickets' as const },
                { labelKey: 'nav_clients', view: 'clients' as const },
                { labelKey: 'nav_team', view: 'team' as const },
              ].map((action) => (
                <button
                  key={action.view}
                  onClick={() => navigate(action.view)}
                  className="w-full text-left px-3 py-2.5 rounded-xl bg-theme-surface-2 hover:bg-theme-surface-3 text-sm text-theme-secondary hover:text-theme-primary transition-colors"
                >
                  {t(action.labelKey as any)}
                </button>
              ))}
            </div>
          </WidgetCard>
        </div>
      </div>

      <TicketDetailModal
        ticketId={selectedTicketId}
        open={!!selectedTicketId}
        onClose={() => setSelectedTicketId(null)}
      />
    </div>
  );
}

export function CustomerDashboard({ onCreateTicket }: { onCreateTicket: () => void }) {
  const { t } = useI18n();
  const { data: stats } = useTicketStats();
  const { data: tickets = [] } = useTickets();
  const { profile } = useAuth();
  const [selectedTicketId, setSelectedTicketId] = useState<string | null>(null);

  return (
    <div className="space-y-6">
      <div className="bg-gradient-to-br from-sky-500/10 to-theme-surface border border-sky-500/20 rounded-2xl p-6">
        <h2 className="text-xl font-bold text-theme-primary mb-1">{t('dash_welcome', { name: profile?.full_name?.split(' ')[0] ?? 'there' })}</h2>
        <p className="text-theme-secondary text-sm mb-4">{t('dash_ticket_status')}</p>
        <button
          onClick={onCreateTicket}
          className="px-4 py-2 bg-sky-600 hover:bg-sky-500 text-white text-sm font-medium rounded-xl transition-colors"
        >
          {t('dash_submit_ticket')}
        </button>
      </div>

      <StatGrid>
        <StatCard label={t('dash_total_tickets')} value={stats?.total ?? 0} icon={Ticket} color="sky" loading={!stats} />
        <StatCard label={t('dash_open')} value={stats?.open ?? 0} icon={Clock} color="amber" loading={!stats} />
        <StatCard label={t('dash_resolved')} value={stats?.resolved ?? 0} icon={CheckCircle2} color="emerald" loading={!stats} />
        <StatCard label={t('dash_critical')} value={stats?.critical ?? 0} icon={AlertTriangle} color="red" loading={!stats} />
      </StatGrid>

      <RecentTickets tickets={tickets} onSelect={setSelectedTicketId} />

      <TicketDetailModal
        ticketId={selectedTicketId}
        open={!!selectedTicketId}
        onClose={() => setSelectedTicketId(null)}
      />
    </div>
  );
}
