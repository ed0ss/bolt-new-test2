import React, { useState } from 'react';
import { Modal, ModalButton } from '../portal/Modal';
import { useTicket, useUpdateTicket, useTicketComments, useAddComment } from '../../hooks/useTickets';
import { useTeam } from '../../hooks/useTeam';
import { useAuth } from '../../lib/auth';
import { useI18n } from '../../lib/i18n';
import { Tag, MessageSquare, Lock, Send, Hash } from 'lucide-react';
import type { TicketStatus, TicketPriority, TicketCategory } from '../../types';

const STATUS_OPTIONS: TicketStatus[] = ['new', 'open', 'in_progress', 'waiting', 'resolved', 'closed'];
const PRIORITY_OPTIONS: TicketPriority[] = ['low', 'medium', 'high', 'critical'];

const statusColors: Record<TicketStatus, string> = {
  new:         'bg-slate-500/20 text-slate-400',
  open:        'bg-sky-500/20 text-sky-500',
  in_progress: 'bg-amber-500/20 text-amber-500',
  waiting:     'bg-orange-500/20 text-orange-500',
  resolved:    'bg-emerald-500/20 text-emerald-500',
  closed:      'bg-slate-500/10 text-theme-muted',
};

const priorityColors: Record<TicketPriority, string> = {
  low:      'text-theme-muted',
  medium:   'text-sky-500',
  high:     'text-amber-500',
  critical: 'text-red-500',
};

interface TicketDetailModalProps {
  ticketId: string | null;
  open: boolean;
  onClose: () => void;
}

const selectClass = 'w-full bg-theme-surface-2 border border-theme rounded-lg px-2.5 py-2 text-sm text-theme-primary outline-none focus:border-sky-500/60 transition-colors';

export function TicketDetailModal({ ticketId, open, onClose }: TicketDetailModalProps) {
  const { data: ticket, isLoading } = useTicket(ticketId);
  const { data: comments = [], isLoading: commentsLoading } = useTicketComments(ticketId);
  const { data: team = [] } = useTeam();
  const updateTicket = useUpdateTicket();
  const addComment = useAddComment();
  const { roleGroup } = useAuth();
  const { t } = useI18n();

  const [commentText, setCommentText] = useState('');
  const [isInternal, setIsInternal] = useState(false);

  // ── Translation helpers ───────────────────────────────────────────────────

  const statusLabel = (s: TicketStatus) => t(`ticket_status_${s}` as any);

  const priorityLabel = (p: TicketPriority) => t(`ticket_priority_${p}` as any);

  const categoryLabel = (c: TicketCategory) => t(`ticket_cat_${c}` as any);

  // ── Handlers ─────────────────────────────────────────────────────────────

  const handleStatusChange = (status: TicketStatus) => {
    if (!ticketId) return;
    updateTicket.mutate({
      id: ticketId,
      updates: {
        status,
        resolved_at: status === 'resolved' ? new Date().toISOString() : undefined,
      },
    });
  };

  const handlePriorityChange = (priority: TicketPriority) => {
    if (!ticketId) return;
    updateTicket.mutate({ id: ticketId, updates: { priority } });
  };

  const handleAssign = (agentId: string) => {
    if (!ticketId) return;
    updateTicket.mutate({ id: ticketId, updates: { assigned_agent_id: agentId || null } });
  };

  const handleAddComment = async () => {
    if (!commentText.trim() || !ticketId) return;
    await addComment.mutateAsync({ ticketId, content: commentText.trim(), isInternal });
    setCommentText('');
  };

  const formatDate = (d: string) => new Date(d).toLocaleString();

  // Modal title shows ticket number if available
  const modalTitle = ticket
    ? ticket.ticket_number
      ? `${t('ticket_detail_number')}${ticket.ticket_number} — ${ticket.title}`
      : ticket.title
    : t('ticket_detail_desc');

  return (
    <Modal open={open} onClose={onClose} title={modalTitle} size="xl">
      {isLoading ? (
        <div className="flex items-center justify-center h-48">
          <div className="w-8 h-8 border-2 border-sky-500 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : !ticket ? (
        <p className="text-theme-secondary text-center py-8">{t('ticket_not_found')}</p>
      ) : (
        <div className="flex gap-6">
          {/* Main content */}
          <div className="flex-1 min-w-0 space-y-5">
            <div className="flex items-center gap-3 flex-wrap">
              <span className={`text-xs font-medium px-2.5 py-1 rounded-full ${statusColors[ticket.status]}`}>
                {statusLabel(ticket.status)}
              </span>
              <span className={`text-xs font-medium ${priorityColors[ticket.priority]}`}>
                {priorityLabel(ticket.priority)}
              </span>
              {ticket.ticket_number && (
                <span className="flex items-center gap-1 text-xs text-theme-muted bg-theme-surface-2 border border-theme rounded-lg px-2 py-0.5">
                  <Hash size={11} />
                  {ticket.ticket_number}
                </span>
              )}
            </div>

            <div>
              <h4 className="text-xs font-medium text-theme-secondary mb-2">{t('ticket_detail_desc')}</h4>
              <p className="text-sm text-theme-primary leading-relaxed whitespace-pre-wrap bg-theme-surface-2 rounded-xl p-4">
                {ticket.description || t('ticket_detail_no_desc')}
              </p>
            </div>

            {(ticket.tags?.length ?? 0) > 0 && (
              <div>
                <h4 className="text-xs font-medium text-theme-secondary mb-2 flex items-center gap-1.5">
                  <Tag size={12} /> {t('ticket_detail_tags')}
                </h4>
                <div className="flex flex-wrap gap-1.5">
                  {ticket.tags.map((tag) => (
                    <span key={tag} className="text-xs bg-theme-surface-2 text-theme-secondary px-2 py-0.5 rounded-full border border-theme">{tag}</span>
                  ))}
                </div>
              </div>
            )}

            {/* Comments */}
            <div>
              <h4 className="text-xs font-medium text-theme-secondary mb-3 flex items-center gap-1.5">
                <MessageSquare size={12} /> {t('ticket_detail_comments', { n: comments.length })}
              </h4>
              <div className="space-y-3 max-h-64 overflow-y-auto mb-4">
                {commentsLoading ? (
                  <div className="h-20 bg-theme-surface-2 rounded-xl animate-pulse" />
                ) : comments.length === 0 ? (
                  <p className="text-xs text-theme-muted text-center py-4">{t('ticket_detail_no_comments')}</p>
                ) : (
                  comments.map((comment) => (
                    <div
                      key={comment.id}
                      className={`rounded-xl p-3 ${comment.is_internal ? 'bg-amber-500/5 border border-amber-500/20' : 'bg-theme-surface-2'}`}
                    >
                      <div className="flex items-center gap-2 mb-1.5">
                        <div className="w-6 h-6 bg-sky-700 rounded-full flex items-center justify-center text-white text-xs font-bold">
                          {comment.author?.full_name?.[0] ?? '?'}
                        </div>
                        <span className="text-xs font-medium text-theme-primary">{comment.author?.full_name ?? '—'}</span>
                        {comment.is_internal && (
                          <span className="flex items-center gap-1 text-xs text-amber-500">
                            <Lock size={10} /> {t('ticket_detail_internal_badge')}
                          </span>
                        )}
                        <span className="ml-auto text-xs text-theme-muted">{formatDate(comment.created_at)}</span>
                      </div>
                      <p className="text-sm text-theme-primary leading-relaxed">{comment.content}</p>
                    </div>
                  ))
                )}
              </div>

              <div className="space-y-2">
                <textarea
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  placeholder={t('ticket_detail_comment_placeholder')}
                  rows={3}
                  className="w-full bg-theme-surface-2 border border-theme rounded-xl px-3 py-2.5 text-sm text-theme-primary placeholder-[color:var(--text-muted)] outline-none focus:border-sky-500/60 transition-colors resize-none"
                />
                <div className="flex items-center justify-between">
                  {(roleGroup === 'agency' || roleGroup === 'platform') && (
                    <label className="flex items-center gap-2 cursor-pointer">
                      <div
                        onClick={() => setIsInternal(!isInternal)}
                        className={`w-8 h-4 rounded-full transition-colors relative ${isInternal ? 'bg-amber-500' : 'bg-theme-surface-3'}`}
                      >
                        <div className={`absolute top-0.5 w-3 h-3 bg-white rounded-full transition-transform shadow-sm ${isInternal ? 'left-4' : 'left-0.5'}`} />
                      </div>
                      <span className="text-xs text-theme-secondary">{t('ticket_detail_internal')}</span>
                    </label>
                  )}
                  <ModalButton
                    onClick={handleAddComment}
                    disabled={!commentText.trim()}
                    loading={addComment.isPending}
                  >
                    <Send size={14} /> {t('ticket_detail_send')}
                  </ModalButton>
                </div>
              </div>
            </div>
          </div>

          {/* Sidebar */}
          <div className="w-52 flex-shrink-0 space-y-4">
            <div>
              <label className="block text-xs font-medium text-theme-muted mb-1.5">{t('ticket_detail_status')}</label>
              {roleGroup !== 'customer' ? (
                <select value={ticket.status} onChange={(e) => handleStatusChange(e.target.value as TicketStatus)} className={selectClass}>
                  {STATUS_OPTIONS.map((s) => (
                    <option key={s} value={s}>{statusLabel(s)}</option>
                  ))}
                </select>
              ) : (
                <span className={`inline-block text-xs px-2.5 py-1 rounded-full ${statusColors[ticket.status]}`}>
                  {statusLabel(ticket.status)}
                </span>
              )}
            </div>

            {roleGroup !== 'customer' && (
              <>
                <div>
                  <label className="block text-xs font-medium text-theme-muted mb-1.5">{t('ticket_detail_priority')}</label>
                  <select value={ticket.priority} onChange={(e) => handlePriorityChange(e.target.value as TicketPriority)} className={selectClass}>
                    {PRIORITY_OPTIONS.map((p) => (
                      <option key={p} value={p}>{priorityLabel(p)}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-theme-muted mb-1.5">{t('ticket_detail_agent')}</label>
                  <select value={ticket.assigned_agent_id ?? ''} onChange={(e) => handleAssign(e.target.value)} className={selectClass}>
                    <option value="">{t('ticket_detail_unassigned')}</option>
                    {team.map((agent) => (
                      <option key={agent.id} value={agent.id}>{agent.full_name}</option>
                    ))}
                  </select>
                </div>
              </>
            )}

            <div className="space-y-2.5 pt-2 border-t border-theme">
              {ticket.ticket_number && (
                <div>
                  <p className="text-xs text-theme-muted">{t('ticket_detail_number')}</p>
                  <p className="text-sm font-semibold text-sky-500 mt-0.5">#{ticket.ticket_number}</p>
                </div>
              )}
              {ticket.customer_company && (
                <div>
                  <p className="text-xs text-theme-muted">{t('ticket_detail_client')}</p>
                  <p className="text-sm text-theme-primary mt-0.5">{ticket.customer_company.name}</p>
                </div>
              )}
              <div>
                <p className="text-xs text-theme-muted">{t('ticket_detail_category')}</p>
                <p className="text-sm text-theme-primary mt-0.5">{categoryLabel(ticket.category)}</p>
              </div>
              <div>
                <p className="text-xs text-theme-muted">{t('ticket_detail_created')}</p>
                <p className="text-xs text-theme-secondary mt-0.5">{formatDate(ticket.created_at)}</p>
              </div>
              {ticket.created_by && (
                <div>
                  <p className="text-xs text-theme-muted">{t('ticket_detail_reporter')}</p>
                  <p className="text-sm text-theme-primary mt-0.5">{ticket.created_by.full_name ?? ticket.created_by.email}</p>
                </div>
              )}
              {ticket.due_date && (
                <div>
                  <p className="text-xs text-theme-muted">{t('ticket_detail_due')}</p>
                  <p className="text-xs text-theme-secondary mt-0.5">{new Date(ticket.due_date).toLocaleDateString()}</p>
                </div>
              )}
              {ticket.resolved_at && (
                <div>
                  <p className="text-xs text-theme-muted">{t('ticket_detail_resolved')}</p>
                  <p className="text-xs text-emerald-500 mt-0.5">{formatDate(ticket.resolved_at)}</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </Modal>
  );
}
