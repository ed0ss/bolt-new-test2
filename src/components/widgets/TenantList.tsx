import React, { useState } from 'react';
import { Building2, Plus, CheckCircle, Clock, AlertTriangle } from 'lucide-react';
import { WidgetCard, EmptyState } from '../portal/WidgetCard';
import { Modal, ModalButton } from '../portal/Modal';
import { useTenants, useCreateTenant, usePlans } from '../../hooks/useTenants';
import { useI18n } from '../../lib/i18n';
import type { Tenant } from '../../types';

const statusIcon = (s: string) => {
  if (s === 'active') return <CheckCircle size={12} className="text-emerald-500" />;
  if (s === 'trial') return <Clock size={12} className="text-amber-500" />;
  return <AlertTriangle size={12} className="text-red-500" />;
};

const statusColor: Record<string, string> = {
  active:    'text-emerald-500 bg-emerald-500/10',
  trial:     'text-amber-500 bg-amber-500/10',
  suspended: 'text-red-500 bg-red-500/10',
};

export function TenantList() {
  const { t } = useI18n();
  const { data: tenants = [], isLoading, error, refetch } = useTenants();
  const { data: plans = [] } = usePlans();
  const createTenant = useCreateTenant();
  const [createOpen, setCreateOpen] = useState(false);

  const planMap = Object.fromEntries(plans.map((p) => [p.id, p.name]));

  const statusLabel = (s: string) => {
    if (s === 'active') return t('tenants_status_active');
    if (s === 'trial') return t('tenants_status_trial');
    return t('tenants_status_suspended');
  };

  return (
    <>
      <WidgetCard
        title={t('tenants_title')}
        subtitle={t('tenants_subtitle', { n: tenants.length })}
        loading={isLoading}
        error={error?.message}
        onRetry={() => refetch()}
        headerActions={
          <button
            onClick={() => setCreateOpen(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-sky-600 hover:bg-sky-500 text-white text-sm font-medium rounded-lg transition-colors"
          >
            <Plus size={14} /> {t('tenants_new')}
          </button>
        }
        noPadding
      >
        {tenants.length === 0 ? (
          <EmptyState icon={Building2} title={t('tenants_empty')} description={t('tenants_empty_desc')} />
        ) : (
          <div className="divide-y divide-theme">
            <div className="grid grid-cols-[1fr_120px_120px_100px] gap-4 px-5 py-2.5 text-xs font-medium text-theme-muted uppercase tracking-wide">
              <span>{t('tenants_col_org')}</span>
              <span>{t('tenants_col_plan')}</span>
              <span>{t('tenants_col_created')}</span>
              <span>{t('tenants_col_status')}</span>
            </div>
            {tenants.map((tenant) => (
              <div
                key={tenant.id}
                className="grid grid-cols-[1fr_120px_120px_100px] gap-4 px-5 py-3.5 hover:bg-theme-surface-2 transition-colors items-center"
              >
                <div>
                  <p className="text-sm font-medium text-theme-primary">{tenant.name}</p>
                  <p className="text-xs text-theme-muted">{tenant.slug}</p>
                </div>
                <span className="text-xs text-theme-secondary">
                  {tenant.plan_id ? planMap[tenant.plan_id] ?? '—' : t('tenants_no_plan')}
                </span>
                <span className="text-xs text-theme-muted">{new Date(tenant.created_at).toLocaleDateString()}</span>
                <div className="flex items-center gap-1.5">
                  <span className={`flex items-center gap-1.5 text-xs px-2 py-1 rounded-lg ${statusColor[tenant.status] ?? 'text-theme-secondary bg-theme-surface-2'}`}>
                    {statusIcon(tenant.status)}
                    {statusLabel(tenant.status)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </WidgetCard>

      <TenantFormModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        plans={plans}
        onSubmit={async (data) => {
          await createTenant.mutateAsync(data);
          setCreateOpen(false);
        }}
        loading={createTenant.isPending}
      />
    </>
  );
}

function TenantFormModal({
  open, onClose, plans, onSubmit, loading,
}: {
  open: boolean;
  onClose: () => void;
  plans: { id: string; name: string }[];
  onSubmit: (data: Pick<Tenant, 'name' | 'slug' | 'plan_id' | 'status'>) => Promise<void>;
  loading: boolean;
}) {
  const { t } = useI18n();
  const [form, setForm] = useState({ name: '', slug: '', plan_id: '', status: 'trial' });
  const [error, setError] = useState('');

  const toSlug = (s: string) => s.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');

  const handleSubmit = async () => {
    if (!form.name.trim() || !form.slug.trim()) { setError(t('tenants_err_required')); return; }
    try {
      await onSubmit({ name: form.name, slug: form.slug, plan_id: form.plan_id || null, status: form.status as Tenant['status'] });
      setForm({ name: '', slug: '', plan_id: '', status: 'trial' });
      setError('');
    } catch (e) {
      setError(e instanceof Error ? e.message : t('tenants_err_failed'));
    }
  };

  const inputClass = 'w-full bg-theme-surface-2 border border-theme rounded-lg px-3 py-2.5 text-sm text-theme-primary placeholder-[color:var(--text-muted)] outline-none focus:border-sky-500/60 transition-colors';

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={t('tenants_create_title')}
      footer={
        <>
          <ModalButton variant="secondary" onClick={onClose}>{t('cancel')}</ModalButton>
          <ModalButton onClick={handleSubmit} loading={loading}>{t('tenants_create_submit')}</ModalButton>
        </>
      }
    >
      <div className="space-y-4">
        {error && <div className="p-3 bg-red-500/10 border border-red-500/30 rounded-lg text-sm text-red-500">{error}</div>}
        <div>
          <label className="block text-xs font-medium text-theme-secondary mb-1.5">{t('tenants_form_name')} *</label>
          <input
            className={inputClass}
            value={form.name}
            onChange={(e) => setForm((f) => ({ ...f, name: e.target.value, slug: toSlug(e.target.value) }))}
            placeholder={t('tenants_form_name_placeholder')}
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-theme-secondary mb-1.5">{t('tenants_form_slug')} *</label>
          <input
            className={inputClass}
            value={form.slug}
            onChange={(e) => setForm((f) => ({ ...f, slug: toSlug(e.target.value) }))}
            placeholder={t('tenants_form_slug_placeholder')}
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-theme-secondary mb-1.5">{t('tenants_form_plan')}</label>
          <select className={inputClass} value={form.plan_id} onChange={(e) => setForm((f) => ({ ...f, plan_id: e.target.value }))}>
            <option value="">{t('tenants_no_plan')}</option>
            {plans.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium text-theme-secondary mb-1.5">{t('tenants_form_status')}</label>
          <select className={inputClass} value={form.status} onChange={(e) => setForm((f) => ({ ...f, status: e.target.value }))}>
            <option value="trial">{t('tenants_status_trial')}</option>
            <option value="active">{t('tenants_status_active')}</option>
            <option value="suspended">{t('tenants_status_suspended')}</option>
          </select>
        </div>
      </div>
    </Modal>
  );
}
