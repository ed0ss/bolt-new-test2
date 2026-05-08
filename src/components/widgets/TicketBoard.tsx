import React, { useState } from 'react';
import { useTickets } from '../../hooks/useTickets';
import { WidgetCard, EmptyState } from '../portal/WidgetCard';
import { TicketDetailModal } from './TicketDetailModal';
import { Ticket, List, LayoutGrid, Clock, RefreshCw } from 'lucide-react';
import { useI18n } from '../../lib/i18n';
import type { Ticket as TicketType, TicketStatus, TicketPriority } from '../../types';

const PRIORITY_COLORS: Record<TicketPriority, string> = {
  low:      'text-theme-muted',
  medium:   'text-sky-500',
  high:     'text-amber-500',
  critical: 'text-red-500',
};

const PRIORITY_BG: Record<TicketPriority, string> = {
  low:      'bg-theme-surface-3',
  medium:   'bg-sky-500/10',
  high:     'bg-amber-500/10',
  critical: 'bg-red-500/10',
};

function TicketCard({ ticket, onClick }: { ticket: TicketType; onClick: () => void }) {
  const { t } = useI18n();
  const priorityColor = PRIORITY_COLORS[ticket.priority];
  const daysAgo = Math.floor((Date.now() - new Date(ticket.created_at).getTime()) / 86400000);

  const dateLabel = daysAgo === 0 ? t('ticket_today') : daysAgo === 1 ? t('ticket_yesterday') : t('ticket_days_ago', { n: daysAgo });
  const priorityLabel = t(`ticket_priority_${ticket.priority}` as any);

  return (
    <div
      onClick={onClick}
      className="bg-theme-surface border border-theme hover:border-theme-strong rounded-xl p-3.5 cursor-pointer transition-all duration-150 hover:shadow-md group"
    >
      <div className="flex items-start justify-between gap-2 mb-2">
        <p className="text-sm font-medium text-theme-primary leading-snug line-clamp-2 group-hover:text-sky-500 transition-colors">
          {ticket.title}
        </p>
        <span className={`flex-shrink-0 text-xs px-1.5 py-0.5 rounded-md ${PRIORITY_BG[ticket.priority]} ${priorityColor} font-medium`}>
          {priorityLabel}
        </span>
      </div>

      {ticket.customer_company && (
        <p className="text-xs text-theme-muted mb-2 truncate">{ticket.customer_company.name}</p>
      )}

      <div className="flex items-center justify-between mt-3">
        <div className="flex items-center gap-1.5 text-xs text-theme-muted">
          {ticket.ticket_number && (
            <span className="text-sky-500/70 font-medium">#{ticket.ticket_number}</span>
          )}
          <Clock size={11} />
          <span>{dateLabel}</span>
        </div>
        {ticket.assigned_agent ? (
          <div className="w-5 h-5 bg-sky-700 rounded-full flex items-center justify-center text-white text-[10px] font-bold">
            {ticket.assigned_agent.full_name?.[0] ?? '?'}
          </div>
        ) : (
          <span className="text-xs text-theme-muted">{t('ticket_detail_unassigned')}</span>
        )}
      </div>
    </div>
  );
}

const selectClass = 'bg-theme-surface-2 border border-theme rounded-lg px-2.5 py-1.5 text-sm text-theme-secondary outline-none focus:border-sky-500/60 transition-colors';

export function TicketBoard({ myTicketsOnly = false }: { myTicketsOnly?: boolean }) {
  const { t } = useI18n();
  const [view, setView] = useState<'kanban' | 'list'>('kanban');
  const [filterStatus, setFilterStatus] = useState<TicketStatus | ''>('');
  const [filterPriority, setFilterPriority] = useState<TicketPriority | ''>('');
  const [search, setSearch] = useState('');
  const [selectedTicketId, setSelectedTicketId] = useState<string | null>(null);

  const STATUS_COLUMNS: { key: TicketStatus; label: string; dotColor: string; borderClass: string }[] = [
    { key: 'new',         label: t('ticket_status_new'),         dotColor: 'bg-slate-400',    borderClass: 'border-slate-400/40' },
    { key: 'open',        label: t('ticket_status_open'),        dotColor: 'bg-sky-500',      borderClass: 'border-sky-500/40' },
    { key: 'in_progress', label: t('ticket_status_in_progress'), dotColor: 'bg-amber-500',    borderClass: 'border-amber-500/40' },
    { key: 'waiting',     label: t('ticket_status_waiting'),     dotColor: 'bg-orange-500',   borderClass: 'border-orange-500/40' },
    { key: 'resolved',    label: t('ticket_status_resolved'),    dotColor: 'bg-emerald-500',  borderClass: 'border-emerald-500/40' },
    { key: 'closed',      label: t('ticket_status_closed'),      dotColor: 'bg-slate-500',    borderClass: 'border-theme' },
  ];

  const { data: tickets = [], isLoading, error, refetch } = useTickets({
    status: filterStatus || undefined,
    priority: filterPriority || undefined,
    search: search || undefined,
  });

  const displayTickets = tickets;

  const header = (
    <div className="flex items-center gap-2 flex-wrap">
      <div className="flex items-center gap-1 bg-theme-surface-2 rounded-lg p-1">
        <button
          onClick={() => setView('kanban')}
          className={`p-1.5 rounded-md transition-colors ${view === 'kanban' ? 'bg-theme-surface-3 text-theme-primary' : 'text-theme-muted hover:text-theme-primary'}`}
        >
          <LayoutGrid size={14} />
        </button>
        <button
          onClick={() => setView('list')}
          className={`p-1.5 rounded-md transition-colors ${view === 'list' ? 'bg-theme-surface-3 text-theme-primary' : 'text-theme-muted hover:text-theme-primary'}`}
        >
          <List size={14} />
        </button>
      </div>

      <input
        className="bg-theme-surface-2 border border-theme rounded-lg px-3 py-1.5 text-sm text-theme-primary placeholder-[color:var(--text-muted)] outline-none focus:border-sky-500/60 w-44 transition-colors"
        placeholder={t('ticket_search')}
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />

      <select className={selectClass} value={filterStatus} onChange={(e) => setFilterStatus(e.target.value as TicketStatus | '')}>
        <option value="">{t('ticket_all_statuses')}</option>
        {STATUS_COLUMNS.map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}
      </select>

      <select className={selectClass} value={filterPriority} onChange={(e) => setFilterPriority(e.target.value as TicketPriority | '')}>
        <option value="">{t('ticket_all_priorities')}</option>
        <option value="critical">{t('ticket_priority_critical')}</option>
        <option value="high">{t('ticket_priority_high')}</option>
        <option value="medium">{t('ticket_priority_medium')}</option>
        <option value="low">{t('ticket_priority_low')}</option>
      </select>

      <button onClick={() => refetch()} className="p-1.5 text-theme-muted hover:text-theme-primary transition-colors">
        <RefreshCw size={14} />
      </button>
    </div>
  );

  if (view === 'kanban') {
    const activeCols = filterStatus
      ? STATUS_COLUMNS.filter((c) => c.key === filterStatus)
      : STATUS_COLUMNS;

    return (
      <>
        <WidgetCard
          title={myTicketsOnly ? t('ticket_my_tickets') : t('ticket_board_title')}
          subtitle={t('ticket_count', { n: displayTickets.length })}
          loading={isLoading}
          error={error?.message}
          onRetry={() => refetch()}
          headerActions={header}
          noPadding
        >
          <div className="flex gap-4 overflow-x-auto p-5 pb-6 min-h-[400px]">
            {activeCols.map((col) => {
              const colTickets = displayTickets.filter((t) => t.status === col.key);
              return (
                <div key={col.key} className="flex-shrink-0 w-64">
                  <div className={`flex items-center gap-2 mb-3 pb-2 border-b ${col.borderClass}`}>
                    <span className={`w-2 h-2 rounded-full ${col.dotColor}`} />
                    <span className="text-xs font-semibold text-theme-secondary uppercase tracking-wide">{col.label}</span>
                    <span className="ml-auto text-xs text-theme-muted bg-theme-surface-2 rounded-full px-1.5 py-0.5">{colTickets.length}</span>
                  </div>
                  <div className="space-y-2.5">
                    {colTickets.map((ticket) => (
                      <TicketCard key={ticket.id} ticket={ticket} onClick={() => setSelectedTicketId(ticket.id)} />
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </WidgetCard>

        <TicketDetailModal
          ticketId={selectedTicketId}
          open={!!selectedTicketId}
          onClose={() => setSelectedTicketId(null)}
        />
      </>
    );
  }

  // List view
  return (
    <>
      <WidgetCard
        title={myTicketsOnly ? t('ticket_my_tickets') : t('ticket_board_title')}
        subtitle={t('ticket_count', { n: displayTickets.length })}
        loading={isLoading}
        error={error?.message}
        onRetry={() => refetch()}
        headerActions={header}
        noPadding
      >
        {displayTickets.length === 0 ? (
          <EmptyState
            icon={Ticket}
            title={t('ticket_no_found')}
            description={t('ticket_no_found_desc')}
          />
        ) : (
          <div className="divide-y divide-theme">
            <div className="grid grid-cols-[40px_1fr_120px_100px_100px_100px] gap-4 px-5 py-2.5 text-xs font-medium text-theme-muted uppercase tracking-wide border-b border-theme">
              <span>#</span>
              <span>{t('ticket_col_title')}</span>
              <span>{t('ticket_col_client')}</span>
              <span>{t('ticket_col_priority')}</span>
              <span>{t('ticket_col_status')}</span>
              <span>{t('ticket_col_created')}</span>
            </div>
            {displayTickets.map((ticket) => {
              const col = STATUS_COLUMNS.find((c) => c.key === ticket.status);
              const daysAgo = Math.floor((Date.now() - new Date(ticket.created_at).getTime()) / 86400000);
              const dateLabel = daysAgo === 0 ? t('ticket_today') : t('ticket_days_ago', { n: daysAgo });
              const priorityLabel = t(`ticket_priority_${ticket.priority}` as any);
              const statusLbl = t(`ticket_status_${ticket.status}` as any);
              return (
                <div
                  key={ticket.id}
                  onClick={() => setSelectedTicketId(ticket.id)}
                  className="grid grid-cols-[40px_1fr_120px_100px_100px_100px] gap-4 px-5 py-3.5 hover:bg-theme-surface-2 cursor-pointer transition-colors items-center"
                >
                  <span className="text-xs font-medium text-sky-500/80">
                    {ticket.ticket_number ? `#${ticket.ticket_number}` : '—'}
                  </span>
                  <div>
                    <p className="text-sm text-theme-primary truncate hover:text-sky-500 transition-colors">{ticket.title}</p>
                    {ticket.tags?.length > 0 && (
                      <div className="flex gap-1 mt-1">
                        {ticket.tags.slice(0, 3).map((tag) => (
                          <span key={tag} className="text-xs bg-theme-surface-2 text-theme-secondary px-1.5 rounded">{tag}</span>
                        ))}
                      </div>
                    )}
                  </div>
                  <span className="text-xs text-theme-secondary truncate">{ticket.customer_company?.name ?? '—'}</span>
                  <span className={`text-xs font-medium ${PRIORITY_COLORS[ticket.priority]}`}>{priorityLabel}</span>
                  <div className="flex items-center gap-1.5">
                    <span className={`w-1.5 h-1.5 rounded-full ${col?.dotColor}`} />
                    <span className="text-xs text-theme-secondary">{statusLbl}</span>
                  </div>
                  <span className="text-xs text-theme-muted">{dateLabel}</span>
                </div>
              );
            })}
          </div>
        )}
      </WidgetCard>

      <TicketDetailModal
        ticketId={selectedTicketId}
        open={!!selectedTicketId}
        onClose={() => setSelectedTicketId(null)}
      />
    </>
  );
}
