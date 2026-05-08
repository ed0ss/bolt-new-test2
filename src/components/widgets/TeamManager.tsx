import React, { useState } from 'react';
import {
  Users, Plus, Mail, ShieldCheck, UserCog, ArrowUpRight, Lock,
  Pencil, MoreVertical, PauseCircle, PlayCircle, Trash2, KeyRound,
  AlertTriangle, CheckCircle,
} from 'lucide-react';
import { WidgetCard, EmptyState } from '../portal/WidgetCard';
import { Modal, ModalButton } from '../portal/Modal';
import { useTeam } from '../../hooks/useTeam';
import { useAuth } from '../../lib/auth';
import { usePlans } from '../../hooks/useTenants';
import { supabase, callRegisterFn } from '../../lib/supabase';
import { useI18n } from '../../lib/i18n';
import type { Plan, Profile } from '../../types';

const callRegister = callRegisterFn;

const inputClass =
  'w-full bg-theme-surface-2 border border-theme rounded-lg px-3 py-2.5 text-sm text-theme-primary placeholder-[color:var(--text-muted)] outline-none focus:border-sky-500/60 transition-colors';

// ── Member row action menu ─────────────────────────────────────────────────────

interface MemberMenuProps {
  member: Profile;
  currentUserId: string | undefined;
  onEdit: () => void;
  onSuspend: () => void;
  onRestore: () => void;
  onDismiss: () => void;
}

function MemberMenu({ member, currentUserId, onEdit, onSuspend, onRestore, onDismiss }: MemberMenuProps) {
  const [open, setOpen] = useState(false);
  const { t } = useI18n();
  const isSelf = member.id === currentUserId;

  return (
    <div className="relative">
      <button
        onClick={(e) => { e.stopPropagation(); setOpen((v) => !v); }}
        className="p-1.5 hover:bg-theme-surface-2 rounded-lg text-theme-muted hover:text-theme-secondary transition-all"
        title="Actions"
      >
        <MoreVertical size={15} />
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-10" onClick={() => setOpen(false)} />
          <div className="absolute right-0 top-8 z-20 w-48 bg-theme-surface border border-theme rounded-xl shadow-xl overflow-hidden py-1">
            <button
              onClick={() => { setOpen(false); onEdit(); }}
              className="flex items-center gap-2.5 w-full px-3 py-2 text-sm text-theme-secondary hover:bg-theme-surface-2 hover:text-theme-primary transition-colors"
            >
              <Pencil size={14} /> {t('edit')}
            </button>

            {!isSelf && !member.suspended && (
              <button
                onClick={() => { setOpen(false); onSuspend(); }}
                className="flex items-center gap-2.5 w-full px-3 py-2 text-sm text-amber-500 hover:bg-amber-500/8 transition-colors"
              >
                <PauseCircle size={14} /> {t('team_action_suspend')}
              </button>
            )}

            {!isSelf && member.suspended && (
              <button
                onClick={() => { setOpen(false); onRestore(); }}
                className="flex items-center gap-2.5 w-full px-3 py-2 text-sm text-emerald-500 hover:bg-emerald-500/8 transition-colors"
              >
                <PlayCircle size={14} /> {t('team_action_restore')}
              </button>
            )}

            {!isSelf && (
              <>
                <div className="my-1 border-t border-theme" />
                <button
                  onClick={() => { setOpen(false); onDismiss(); }}
                  className="flex items-center gap-2.5 w-full px-3 py-2 text-sm text-red-500 hover:bg-red-500/8 transition-colors"
                >
                  <Trash2 size={14} /> {t('team_action_dismiss')}
                </button>
              </>
            )}
          </div>
        </>
      )}
    </div>
  );
}

// ── Confirm dialog ─────────────────────────────────────────────────────────────

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  variant: 'danger' | 'warning' | 'success';
  loading: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

function ConfirmDialog({ open, title, description, confirmLabel, variant, loading, onConfirm, onCancel }: ConfirmDialogProps) {
  const { t } = useI18n();

  const iconBg = variant === 'danger' ? 'bg-red-500/10' : variant === 'warning' ? 'bg-amber-500/10' : 'bg-emerald-500/10';
  const iconColor = variant === 'danger' ? 'text-red-400' : variant === 'warning' ? 'text-amber-400' : 'text-emerald-400';
  const btnClass = variant === 'danger'
    ? 'bg-red-600 hover:bg-red-500'
    : variant === 'warning'
    ? 'bg-amber-600 hover:bg-amber-500'
    : 'bg-emerald-600 hover:bg-emerald-500';

  const Icon = variant === 'danger' ? Trash2 : variant === 'warning' ? PauseCircle : PlayCircle;

  return (
    <Modal open={open} onClose={onCancel} title="">
      <div className="py-2 text-center space-y-4">
        <div className={`mx-auto w-12 h-12 ${iconBg} rounded-2xl flex items-center justify-center`}>
          <Icon size={22} className={iconColor} />
        </div>
        <div>
          <h3 className="text-base font-semibold text-theme-primary mb-1">{title}</h3>
          <p className="text-sm text-theme-secondary leading-relaxed">{description}</p>
        </div>
        <div className="flex gap-3 pt-2">
          <button
            onClick={onCancel}
            className="flex-1 py-2.5 rounded-xl border border-theme text-sm text-theme-secondary hover:text-theme-primary hover:bg-theme-surface-2 transition-colors"
          >
            {t('team_confirm_no')}
          </button>
          <button
            onClick={onConfirm}
            disabled={loading}
            className={`flex-1 py-2.5 rounded-xl text-sm text-white font-medium transition-colors ${btnClass} disabled:opacity-60`}
          >
            {loading ? '...' : confirmLabel}
          </button>
        </div>
      </div>
    </Modal>
  );
}

// ── Main component ─────────────────────────────────────────────────────────────

export function TeamManager() {
  const { data: team = [], isLoading, error, refetch } = useTeam();
  const { tenantId, user } = useAuth();
  const { data: plans = [] } = usePlans();
  const { t } = useI18n();

  const [inviteOpen, setInviteOpen] = useState(false);
  const [limitOpen, setLimitOpen] = useState(false);
  const [editMember, setEditMember] = useState<Profile | null>(null);

  const [confirmAction, setConfirmAction] = useState<{
    type: 'suspend' | 'restore' | 'dismiss';
    member: Profile;
  } | null>(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [actionResult, setActionResult] = useState<{ type: string; name: string } | null>(null);

  const roleLabels: Record<string, string> = {
    agency_admin: t('role_admin'),
    agency_agent: t('role_agency_agent'),
  };

  const handleInviteClick = async () => {
    if (!tenantId) { setInviteOpen(true); return; }

    const { data: tenant } = await supabase
      .from('tenants')
      .select('plan_id, plans(max_agents, name)')
      .eq('id', tenantId)
      .maybeSingle();

    const maxAgents = (tenant as any)?.plans?.max_agents ?? -1;
    const activeCount = team.filter((m) => !m.suspended).length;
    if (maxAgents !== -1 && activeCount >= maxAgents) {
      setLimitOpen(true);
    } else {
      setInviteOpen(true);
    }
  };

  const handleConfirmAction = async () => {
    if (!confirmAction) return;
    setActionLoading(true);
    try {
      const { member, type } = confirmAction;
      let result: { ok?: boolean; error?: string };

      if (type === 'dismiss') {
        result = await callRegister('DELETE', { user_id: member.id });
      } else {
        result = await callRegister('PATCH', { user_id: member.id, suspended: type === 'suspend' });
      }

      if (result.error) throw new Error(result.error);

      const name = member.full_name ?? member.email;
      setActionResult({ type, name });
      setTimeout(() => { setActionResult(null); setConfirmAction(null); refetch(); }, 1800);
    } catch (e) {
      console.error(e);
    } finally {
      setActionLoading(false);
    }
  };

  const confirmConfig = confirmAction ? (() => {
    const { type, member } = confirmAction;
    const name = member.full_name ?? member.email;
    if (type === 'dismiss') return {
      title: t('team_confirm_dismiss_title'),
      description: t('team_confirm_dismiss_desc', { name }),
      confirmLabel: t('team_action_dismiss'),
      variant: 'danger' as const,
    };
    if (type === 'suspend') return {
      title: t('team_confirm_suspend_title'),
      description: t('team_confirm_suspend_desc', { name }),
      confirmLabel: t('team_action_suspend'),
      variant: 'warning' as const,
    };
    return {
      title: t('team_confirm_restore_title'),
      description: t('team_confirm_restore_desc', { name }),
      confirmLabel: t('team_action_restore'),
      variant: 'success' as const,
    };
  })() : null;

  return (
    <>
      <WidgetCard
        title={t('team_title')}
        subtitle={t('team_count', { n: team.length })}
        loading={isLoading}
        error={error?.message}
        onRetry={() => refetch()}
        headerActions={
          <button
            onClick={handleInviteClick}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-sky-600 hover:bg-sky-500 text-white text-sm font-medium rounded-lg transition-colors"
          >
            <Plus size={14} /> {t('team_invite')}
          </button>
        }
        noPadding
      >
        {team.length === 0 ? (
          <EmptyState
            icon={Users}
            title={t('team_empty')}
            description={t('team_empty_desc')}
          />
        ) : (
          <div className="divide-y divide-theme">
            {team.map((member) => (
              <div key={member.id} className={`flex items-center gap-4 px-5 py-4 transition-colors ${member.suspended ? 'opacity-60' : ''}`}>
                <div className={`w-10 h-10 rounded-full flex items-center justify-center text-white font-bold text-sm flex-shrink-0 ${member.suspended ? 'bg-theme-surface-2 text-theme-muted' : 'bg-sky-700'}`}>
                  {member.suspended
                    ? <PauseCircle size={18} className="text-theme-muted" />
                    : member.full_name?.[0]?.toUpperCase() ?? '?'}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-medium text-theme-primary truncate">{member.full_name}</p>
                    {member.suspended && (
                      <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-amber-500/15 text-amber-500 uppercase tracking-wide">
                        {t('team_status_suspended')}
                      </span>
                    )}
                    {member.id === user?.id && (
                      <span className="px-1.5 py-0.5 rounded text-[10px] font-medium bg-sky-500/10 text-sky-400 uppercase tracking-wide">{t('label_you')}</span>
                    )}
                  </div>
                  <p className="text-xs text-theme-secondary truncate">{member.email}</p>
                </div>
                <div className={`flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-medium ${
                  member.role === 'agency_admin' ? 'bg-sky-500/10 text-sky-500' : 'bg-theme-surface-2 text-theme-secondary'
                }`}>
                  {member.role === 'agency_admin' ? <ShieldCheck size={12} /> : <UserCog size={12} />}
                  {roleLabels[member.role] ?? member.role}
                </div>
                <MemberMenu
                  member={member}
                  currentUserId={user?.id}
                  onEdit={() => setEditMember(member)}
                  onSuspend={() => setConfirmAction({ type: 'suspend', member })}
                  onRestore={() => setConfirmAction({ type: 'restore', member })}
                  onDismiss={() => setConfirmAction({ type: 'dismiss', member })}
                />
              </div>
            ))}
          </div>
        )}
      </WidgetCard>

      <InviteModal
        open={inviteOpen}
        onClose={() => { setInviteOpen(false); refetch(); }}
        tenantId={tenantId}
      />

      <EditModal
        member={editMember}
        onClose={() => { setEditMember(null); refetch(); }}
      />

      <PlanLimitModal
        open={limitOpen}
        onClose={() => setLimitOpen(false)}
        plans={plans}
      />

      {confirmConfig && confirmAction && (
        <ConfirmDialog
          open={true}
          title={actionResult ? (
            actionResult.type === 'dismiss' ? t('team_dismiss_success')
            : actionResult.type === 'suspend' ? t('team_suspend_success')
            : t('team_restore_success')
          ) : confirmConfig.title}
          description={actionResult ? '' : confirmConfig.description}
          confirmLabel={confirmConfig.confirmLabel}
          variant={confirmConfig.variant}
          loading={actionLoading}
          onConfirm={handleConfirmAction}
          onCancel={() => !actionLoading && setConfirmAction(null)}
        />
      )}
    </>
  );
}

// ── Invite Modal ───────────────────────────────────────────────────────────────

function InviteModal({ open, onClose, tenantId }: { open: boolean; onClose: () => void; tenantId: string | null }) {
  const emptyForm = { email: '', full_name: '', role: 'agency_agent', password: '', confirm_password: '', showPassword: false };
  const [form, setForm] = useState(emptyForm);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMode, setSuccessMode] = useState<'invited' | 'created' | null>(null);
  const { t } = useI18n();

  const reset = () => setForm(emptyForm);
  const isInviteMode = !form.password && !form.confirm_password;

  const handleSubmit = async () => {
    if (!form.email || !form.full_name) { setError(t('team_err_name_email')); return; }
    if (!tenantId) { setError(t('team_err_no_tenant')); return; }

    if (!isInviteMode) {
      if (form.password.length < 6) { setError(t('team_err_password_short')); return; }
      if (form.password !== form.confirm_password) { setError(t('team_err_mismatch')); return; }
    }

    setLoading(true);
    setError('');
    try {
      const body: Record<string, unknown> = {
        email: form.email,
        full_name: form.full_name,
        role: form.role,
        tenant_id: tenantId,
        invite: isInviteMode,
      };
      if (!isInviteMode) body.password = form.password;

      const result = await callRegister('POST', body);
      if (result.error) throw new Error(result.error);
      setSuccessMode(isInviteMode ? 'invited' : 'created');
      setTimeout(() => { setSuccessMode(null); reset(); onClose(); }, 2200);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to create member');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={() => { reset(); onClose(); }}
      title={t('team_invite_title')}
      footer={
        !successMode ? (
          <>
            <ModalButton variant="secondary" onClick={() => { reset(); onClose(); }}>{t('cancel')}</ModalButton>
            <ModalButton onClick={handleSubmit} loading={loading}>
              {isInviteMode ? t('team_invite_send') : t('team_invite_create')}
            </ModalButton>
          </>
        ) : undefined
      }
    >
      {successMode ? (
        <div className="py-6 text-center space-y-3">
          <div className="w-12 h-12 bg-emerald-500/10 rounded-full flex items-center justify-center mx-auto">
            <Mail size={22} className="text-emerald-400" />
          </div>
          {successMode === 'invited' ? (
            <>
              <p className="text-emerald-400 font-medium">{t('team_invite_success_invited')}</p>
              <p className="text-xs text-theme-secondary">{t('team_invite_success_email', { email: form.email })}</p>
            </>
          ) : (
            <p className="text-emerald-400 font-medium">{t('team_invite_success_created')}</p>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {error && <div className="p-3 bg-red-500/10 border border-red-500/30 rounded-lg text-sm text-red-500">{error}</div>}
          <div>
            <label className="block text-xs font-medium text-theme-secondary mb-1.5">{t('team_invite_name')} *</label>
            <input className={inputClass} value={form.full_name} onChange={(e) => setForm((f) => ({ ...f, full_name: e.target.value }))} placeholder={t('team_invite_name_placeholder')} />
          </div>
          <div>
            <label className="block text-xs font-medium text-theme-secondary mb-1.5">{t('team_invite_email')} *</label>
            <input className={inputClass} type="email" value={form.email} onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))} placeholder={t('team_invite_email_placeholder')} />
          </div>
          <div>
            <label className="block text-xs font-medium text-theme-secondary mb-1.5">{t('team_invite_role')}</label>
            <select className={inputClass} value={form.role} onChange={(e) => setForm((f) => ({ ...f, role: e.target.value }))}>
              <option value="agency_agent">{t('role_agency_agent')}</option>
              <option value="agency_admin">{t('role_admin')}</option>
            </select>
          </div>

          <div className="border-t border-theme pt-4 space-y-3">
            <p className="text-xs text-theme-muted">{t('team_invite_password_hint')}</p>
            <div>
              <label className="block text-xs font-medium text-theme-secondary mb-1.5">
                {t('team_invite_password')} <span className="text-theme-muted font-normal">{t('team_invite_password_optional')}</span>
              </label>
              <div className="relative">
                <input
                  className={inputClass}
                  type={form.showPassword ? 'text' : 'password'}
                  value={form.password}
                  onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
                  placeholder={t('team_invite_password_placeholder')}
                />
                <button
                  type="button"
                  onClick={() => setForm((f) => ({ ...f, showPassword: !f.showPassword }))}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-theme-muted hover:text-theme-secondary text-xs transition-colors"
                >
                  {form.showPassword ? t('hide_password') : t('show_password')}
                </button>
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-theme-secondary mb-1.5">
                {t('team_invite_confirm')} <span className="text-theme-muted font-normal">{t('team_invite_confirm_optional')}</span>
              </label>
              <input
                className={`${inputClass} ${form.confirm_password && form.confirm_password !== form.password ? 'border-red-500/50' : ''}`}
                type={form.showPassword ? 'text' : 'password'}
                value={form.confirm_password}
                onChange={(e) => setForm((f) => ({ ...f, confirm_password: e.target.value }))}
                placeholder={t('team_invite_confirm_placeholder')}
              />
              {form.confirm_password && form.confirm_password !== form.password && (
                <p className="text-xs text-red-400 mt-1">{t('team_invite_mismatch')}</p>
              )}
            </div>
          </div>

          {isInviteMode && (
            <div className="flex items-start gap-2.5 p-3 bg-sky-500/8 border border-sky-500/20 rounded-lg">
              <Mail size={14} className="text-sky-400 flex-shrink-0 mt-0.5" />
              <p className="text-xs text-sky-400">{t('team_invite_email_hint')}</p>
            </div>
          )}
        </div>
      )}
    </Modal>
  );
}

// ── Edit Modal ─────────────────────────────────────────────────────────────────

function EditModal({ member, onClose }: { member: Profile | null; onClose: () => void }) {
  const [form, setForm] = useState({ full_name: '', role: '', password: '', showPassword: false });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const { t } = useI18n();

  React.useEffect(() => {
    if (member) {
      setForm({ full_name: member.full_name ?? '', role: member.role, password: '', showPassword: false });
      setError('');
      setSuccess(false);
    }
  }, [member]);

  const handleSave = async () => {
    if (!form.full_name.trim()) { setError(t('team_err_name_required')); return; }
    if (form.password && form.password.length < 6) { setError(t('team_err_password_short')); return; }
    setLoading(true);
    setError('');
    try {
      const body: Record<string, unknown> = {
        user_id: member!.id,
        full_name: form.full_name,
        role: form.role,
      };
      if (form.password) body.password = form.password;

      const result = await callRegister('PATCH', body);
      if (result.error) throw new Error(result.error);
      setSuccess(true);
      setTimeout(() => { setSuccess(false); onClose(); }, 1500);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to update member');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      open={!!member}
      onClose={onClose}
      title={t('team_edit_title')}
      footer={
        !success ? (
          <>
            <ModalButton variant="secondary" onClick={onClose}>{t('cancel')}</ModalButton>
            <ModalButton onClick={handleSave} loading={loading}>{t('team_edit_save')}</ModalButton>
          </>
        ) : undefined
      }
    >
      {success ? (
        <div className="py-6 text-center">
          <div className="w-12 h-12 bg-emerald-500/10 rounded-full flex items-center justify-center mx-auto mb-3">
            <CheckCircle size={22} className="text-emerald-400" />
          </div>
          <p className="text-emerald-400 font-medium">{t('team_edit_success')}</p>
        </div>
      ) : (
        <div className="space-y-4">
          {error && <div className="p-3 bg-red-500/10 border border-red-500/30 rounded-lg text-sm text-red-500">{error}</div>}
          <div>
            <label className="block text-xs font-medium text-theme-secondary mb-1.5">{t('team_edit_email')}</label>
            <input className={inputClass + ' opacity-50 cursor-not-allowed'} value={member?.email ?? ''} disabled />
          </div>
          <div>
            <label className="block text-xs font-medium text-theme-secondary mb-1.5">{t('team_edit_name')} *</label>
            <input className={inputClass} value={form.full_name} onChange={(e) => setForm((f) => ({ ...f, full_name: e.target.value }))} placeholder={t('team_invite_name_placeholder')} />
          </div>
          <div>
            <label className="block text-xs font-medium text-theme-secondary mb-1.5">{t('team_edit_role')}</label>
            <select className={inputClass} value={form.role} onChange={(e) => setForm((f) => ({ ...f, role: e.target.value }))}>
              <option value="agency_agent">{t('role_agency_agent')}</option>
              <option value="agency_admin">{t('role_admin')}</option>
            </select>
          </div>

          <div className="border-t border-theme pt-4">
            <label className="block text-xs font-medium text-theme-secondary mb-1.5">
              <span className="flex items-center gap-1.5"><KeyRound size={12} /> {t('team_edit_password')}</span>
              <span className="text-theme-muted font-normal ml-1">{t('team_edit_password_note')}</span>
            </label>
            <div className="relative">
              <input
                className={inputClass}
                type={form.showPassword ? 'text' : 'password'}
                value={form.password}
                onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
                placeholder={t('team_edit_password_placeholder')}
              />
              <button
                type="button"
                onClick={() => setForm((f) => ({ ...f, showPassword: !f.showPassword }))}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-theme-muted hover:text-theme-secondary text-xs transition-colors"
              >
                {form.showPassword ? 'Hide' : 'Show'}
              </button>
            </div>
          </div>
        </div>
      )}
    </Modal>
  );
}

// ── Plan Limit Modal ───────────────────────────────────────────────────────────

function PlanLimitModal({ open, onClose, plans }: { open: boolean; onClose: () => void; plans: Plan[] }) {
  const nextPlan = plans.find((p) => p.max_agents > 1 || p.max_agents === -1);
  const { t } = useI18n();

  return (
    <Modal
      open={open}
      onClose={onClose}
      title=""
      footer={<ModalButton variant="secondary" onClick={onClose}>{t('close')}</ModalButton>}
    >
      <div className="py-2 text-center space-y-5">
        <div className="mx-auto w-14 h-14 bg-amber-500/10 rounded-2xl flex items-center justify-center">
          <Lock size={28} className="text-amber-400" />
        </div>
        <div>
          <h3 className="text-lg font-bold text-theme-primary mb-1">{t('team_limit_title')}</h3>
          <p className="text-sm text-theme-secondary leading-relaxed">{t('team_limit_desc')}</p>
        </div>
        {nextPlan && (
          <div className="bg-theme-surface-2 border border-theme rounded-xl p-4 text-left space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-theme-primary">{nextPlan.name}</span>
              <span className="text-sm font-bold text-sky-500">
                ${nextPlan.price_monthly}<span className="text-theme-muted font-normal text-xs">{t('per_month')}</span>
              </span>
            </div>
            <ul className="space-y-1.5">
              <li className="flex items-center gap-2 text-xs text-theme-secondary">
                <span className="w-4 h-4 rounded-full bg-sky-500/20 text-sky-500 flex items-center justify-center text-[10px]">✓</span>
                {nextPlan.max_agents === -1 ? t('team_limit_agents_unlimited') : t('team_limit_agents', { n: nextPlan.max_agents })}
              </li>
              <li className="flex items-center gap-2 text-xs text-theme-secondary">
                <span className="w-4 h-4 rounded-full bg-sky-500/20 text-sky-500 flex items-center justify-center text-[10px]">✓</span>
                {nextPlan.max_customers === -1 ? t('team_limit_clients_unlimited') : t('team_limit_clients', { n: nextPlan.max_customers })}
              </li>
              <li className="flex items-center gap-2 text-xs text-theme-secondary">
                <span className="w-4 h-4 rounded-full bg-sky-500/20 text-sky-500 flex items-center justify-center text-[10px]">✓</span>
                {nextPlan.max_tickets_month === -1 ? t('team_limit_tickets_unlimited') : t('team_limit_tickets', { n: nextPlan.max_tickets_month })}
              </li>
            </ul>
          </div>
        )}
        <button
          className="w-full flex items-center justify-center gap-2 py-3 bg-sky-600 hover:bg-sky-500 text-white font-semibold rounded-xl transition-colors text-sm"
          onClick={onClose}
        >
          <ArrowUpRight size={16} />
          {t('team_limit_upgrade')}
        </button>
      </div>
    </Modal>
  );
}
