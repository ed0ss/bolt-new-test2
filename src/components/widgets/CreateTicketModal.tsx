import React, { useState } from 'react';
import { User as UserIcon } from 'lucide-react';
import { Modal, ModalButton } from '../portal/Modal';
import { useCreateTicket } from '../../hooks/useTickets';
import { useClients } from '../../hooks/useClients';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../lib/auth';
import { useI18n } from '../../lib/i18n';
import type { TicketPriority, TicketCategory, CreateTicketPayload } from '../../types';

interface CreateTicketModalProps {
  open: boolean;
  onClose: () => void;
  prefilledCompanyId?: string;
}

// ── Company users for reporter picker ────────────────────────────────────────

function useCompanyUsers(companyId: string) {
  return useQuery({
    queryKey: ['company-users-picker', companyId],
    queryFn: async () => {
      if (!companyId) return [];
      const { data, error } = await supabase
        .from('profiles')
        .select('id, full_name, email, role')
        .eq('customer_company_id', companyId)
        .eq('suspended', false)
        .order('full_name');
      if (error) throw error;
      return (data ?? []) as { id: string; full_name: string | null; email: string; role: string }[];
    },
    enabled: !!companyId,
  });
}

// ── Modal ────────────────────────────────────────────────────────────────────

export function CreateTicketModal({ open, onClose, prefilledCompanyId }: CreateTicketModalProps) {
  const { roleGroup, customerCompanyId } = useAuth();
  const { data: clients = [] } = useClients();
  const createTicket = useCreateTicket();
  const { t } = useI18n();

  const isAgency = roleGroup === 'agency';

  const PRIORITIES: { value: TicketPriority; label: string }[] = [
    { value: 'low', label: t('ticket_priority_low') },
    { value: 'medium', label: t('ticket_priority_medium') },
    { value: 'high', label: t('ticket_priority_high') },
    { value: 'critical', label: t('ticket_priority_critical') },
  ];

  const CATEGORIES: { value: TicketCategory; label: string }[] = [
    { value: 'incident', label: t('create_ticket_cat_incident') },
    { value: 'request', label: t('create_ticket_cat_service') },
    { value: 'change', label: t('create_ticket_cat_change') },
    { value: 'problem', label: t('create_ticket_cat_problem') },
    { value: 'question', label: t('create_ticket_cat_question') },
  ];

  const [form, setForm] = useState<CreateTicketPayload>({
    title: '',
    description: '',
    priority: 'medium',
    category: 'request',
    customer_company_id: prefilledCompanyId ?? customerCompanyId ?? '',
    reporter_id: undefined,
    tags: [],
    due_date: undefined,
  });
  const [tagInput, setTagInput] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Load users for the selected company (agency only)
  const { data: companyUsers = [], isFetching: usersLoading } = useCompanyUsers(
    isAgency ? form.customer_company_id : '',
  );

  // When company changes, reset reporter
  const handleCompanyChange = (companyId: string) => {
    setForm((f) => ({ ...f, customer_company_id: companyId, reporter_id: undefined }));
  };

  const validate = () => {
    const e: Record<string, string> = {};
    if (!form.title.trim()) e.title = t('create_ticket_err_title');
    if (!form.description.trim()) e.description = t('create_ticket_err_desc');
    if (isAgency && !form.customer_company_id) e.customer_company_id = t('create_ticket_err_client');
    if (isAgency && form.customer_company_id && !form.reporter_id) e.reporter_id = t('create_ticket_err_reporter');
    return e;
  };

  const handleSubmit = async () => {
    const errs = validate();
    if (Object.keys(errs).length) { setErrors(errs); return; }

    try {
      await createTicket.mutateAsync(form);
      onClose();
      setForm({
        title: '',
        description: '',
        priority: 'medium',
        category: 'request',
        customer_company_id: prefilledCompanyId ?? customerCompanyId ?? '',
        reporter_id: undefined,
        tags: [],
        due_date: undefined,
      });
      setErrors({});
    } catch (err) {
      setErrors({ submit: err instanceof Error ? err.message : t('create_ticket_err_submit') });
    }
  };

  const addTag = () => {
    const tag = tagInput.trim().toLowerCase().replace(/\s+/g, '-');
    if (tag && !form.tags?.includes(tag)) {
      setForm((f) => ({ ...f, tags: [...(f.tags ?? []), tag] }));
    }
    setTagInput('');
  };

  const removeTag = (tag: string) => {
    setForm((f) => ({ ...f, tags: f.tags?.filter((t) => t !== tag) }));
  };

  const inputBase = 'w-full bg-theme-surface-2 border rounded-lg px-3 py-2.5 text-sm text-theme-primary placeholder-[color:var(--text-muted)] outline-none focus:border-sky-500/60 transition-colors';
  const field = (id: keyof typeof form) => ({
    className: `${inputBase} ${errors[id] ? 'border-red-500/60' : 'border-theme'}`,
  });

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={t('create_ticket_title')}
      size="lg"
      footer={
        <>
          <ModalButton variant="secondary" onClick={onClose}>{t('cancel')}</ModalButton>
          <ModalButton onClick={handleSubmit} loading={createTicket.isPending}>{t('create_ticket_submit')}</ModalButton>
        </>
      }
    >
      <div className="space-y-4">
        {errors.submit && (
          <div className="p-3 bg-red-500/10 border border-red-500/30 rounded-lg text-sm text-red-500">
            {errors.submit}
          </div>
        )}

        <div>
          <label className="block text-xs font-medium text-theme-secondary mb-1.5">
            {t('create_ticket_field_title')} <span className="text-red-500">*</span>
          </label>
          <input
            {...field('title')}
            value={form.title}
            onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
            placeholder={t('create_ticket_title_placeholder')}
          />
          {errors.title && <p className="text-xs text-red-500 mt-1">{errors.title}</p>}
        </div>

        {isAgency && (
          <>
            {/* Company picker */}
            <div>
              <label className="block text-xs font-medium text-theme-secondary mb-1.5">
                {t('create_ticket_client')} <span className="text-red-500">*</span>
              </label>
              <select
                {...field('customer_company_id')}
                value={form.customer_company_id}
                onChange={(e) => handleCompanyChange(e.target.value)}
              >
                <option value="">{t('create_ticket_client_placeholder')}</option>
                {clients.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
              {errors.customer_company_id && (
                <p className="text-xs text-red-500 mt-1">{errors.customer_company_id}</p>
              )}
            </div>

            {/* Reporter picker */}
            <div>
              <label className="block text-xs font-medium text-theme-secondary mb-1.5">
                {t('create_ticket_reporter')} <span className="text-red-500">*</span>
              </label>
              {!form.customer_company_id ? (
                <div className={`${inputBase} border-theme flex items-center gap-2 text-theme-muted cursor-not-allowed opacity-60`}>
                  <UserIcon size={14} />
                  <span>{t('create_ticket_reporter_none')}</span>
                </div>
              ) : (
                <select
                  className={`${inputBase} ${errors.reporter_id ? 'border-red-500/60' : 'border-theme'}`}
                  value={form.reporter_id ?? ''}
                  onChange={(e) => setForm((f) => ({ ...f, reporter_id: e.target.value || undefined }))}
                  disabled={usersLoading}
                >
                  <option value="">{t('create_ticket_reporter_placeholder')}</option>
                  {companyUsers.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.full_name ?? u.email}
                      {u.role === 'customer_admin' ? ` (${t('clients_role_admin')})` : ''}
                    </option>
                  ))}
                </select>
              )}
              {errors.reporter_id && (
                <p className="text-xs text-red-500 mt-1">{errors.reporter_id}</p>
              )}
            </div>
          </>
        )}

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-theme-secondary mb-1.5">{t('create_ticket_priority')}</label>
            <select
              {...field('priority')}
              value={form.priority}
              onChange={(e) => setForm((f) => ({ ...f, priority: e.target.value as TicketPriority }))}
            >
              {PRIORITIES.map((p) => <option key={p.value} value={p.value}>{p.label}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-theme-secondary mb-1.5">{t('create_ticket_category')}</label>
            <select
              {...field('category')}
              value={form.category}
              onChange={(e) => setForm((f) => ({ ...f, category: e.target.value as TicketCategory }))}
            >
              {CATEGORIES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-theme-secondary mb-1.5">
            {t('create_ticket_description')} <span className="text-red-500">*</span>
          </label>
          <textarea
            value={form.description}
            onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
            placeholder={t('create_ticket_desc_placeholder')}
            rows={4}
            className={`${inputBase} ${errors.description ? 'border-red-500/60' : 'border-theme'} resize-none`}
          />
          {errors.description && <p className="text-xs text-red-500 mt-1">{errors.description}</p>}
        </div>

        <div>
          <label className="block text-xs font-medium text-theme-secondary mb-1.5">{t('create_ticket_due_date')}</label>
          <input
            type="date"
            className={`${inputBase} border-theme`}
            value={form.due_date ?? ''}
            onChange={(e) => setForm((f) => ({ ...f, due_date: e.target.value || undefined }))}
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-theme-secondary mb-1.5">{t('create_ticket_tags')}</label>
          <div className="flex gap-2">
            <input
              className={`${inputBase} border-theme flex-1`}
              value={tagInput}
              onChange={(e) => setTagInput(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addTag(); } }}
              placeholder={t('create_ticket_tags_placeholder')}
            />
            <button
              type="button"
              onClick={addTag}
              className="px-3 py-2 bg-theme-surface-2 hover:bg-theme-surface-3 border border-theme text-theme-secondary text-sm rounded-lg transition-colors"
            >
              {t('create_ticket_add')}
            </button>
          </div>
          {(form.tags?.length ?? 0) > 0 && (
            <div className="flex flex-wrap gap-1.5 mt-2">
              {form.tags?.map((tag) => (
                <span key={tag} className="flex items-center gap-1 px-2 py-0.5 bg-theme-surface-2 text-theme-secondary text-xs rounded-full border border-theme">
                  {tag}
                  <button onClick={() => removeTag(tag)} className="text-theme-muted hover:text-red-500 transition-colors">×</button>
                </span>
              ))}
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
}
