import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  ShieldCheck, Plus, Pencil, Ban, RotateCcw, Trash2,
  ChevronDown, X, Check, AlertTriangle,
} from 'lucide-react';
import { supabase, callRegisterFn } from '../../lib/supabase';
import { useAuth } from '../../lib/auth';
import { useI18n } from '../../lib/i18n';
import type { Profile, UserRole } from '../../types';

// ── Types ────────────────────────────────────────────────────────────────────

type SaasRole = 'platform_admin' | 'platform_staff';

interface SaasMember extends Profile {
  role: UserRole;
}

// ── Hooks ────────────────────────────────────────────────────────────────────

function useSaasTeam() {
  return useQuery<SaasMember[]>({
    queryKey: ['saas-team'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .in('role', ['platform_admin', 'platform_staff'])
        .order('created_at', { ascending: true });
      if (error) throw error;
      return (data ?? []) as SaasMember[];
    },
    staleTime: 30_000,
  });
}

function useEdgeFn() {
  const call = async (method: string, body: Record<string, unknown>) => {
    const json = await callRegisterFn(method as 'POST' | 'PATCH' | 'DELETE', body);
    if (json.error) throw new Error(json.error);
    return json;
  };
  return { call };
}

// ── Shared UI ────────────────────────────────────────────────────────────────

const inputCls = 'w-full bg-[color:var(--bg-surface-2)] border border-[color:var(--border)] rounded-xl px-3 py-2.5 text-sm text-[color:var(--text-primary)] placeholder-[color:var(--text-muted)] outline-none focus:border-sky-500/60 transition-colors';

const labelCls = 'block text-xs font-medium text-[color:var(--text-secondary)] mb-1.5';

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className={labelCls}>{label}</label>
      {children}
    </div>
  );
}

function Err({ msg }: { msg: string }) {
  return (
    <div className="flex items-center gap-2 text-red-500 text-sm bg-red-500/10 border border-red-500/20 rounded-xl px-3 py-2">
      <AlertTriangle size={14} className="flex-shrink-0" />
      <span>{msg}</span>
    </div>
  );
}

function RoleBadge({ role }: { role: UserRole }) {
  const { t } = useI18n();
  const isAdmin = role === 'platform_admin';
  return (
    <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-medium ${
      isAdmin
        ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
        : 'bg-sky-500/15 text-sky-600 dark:text-sky-400'
    }`}>
      <ShieldCheck size={11} />
      {isAdmin ? t('saas_team_role_admin') : t('saas_team_role_staff')}
    </span>
  );
}

function StatusBadge({ suspended }: { suspended: boolean }) {
  const { t } = useI18n();
  return (
    <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-medium ${
      suspended
        ? 'bg-red-500/15 text-red-500 dark:text-red-400'
        : 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
    }`}>
      <span className={`w-1.5 h-1.5 rounded-full ${suspended ? 'bg-red-500' : 'bg-emerald-500'}`} />
      {suspended ? t('saas_team_status_suspended') : t('saas_team_status_active')}
    </span>
  );
}

// ── Confirm Dialog ───────────────────────────────────────────────────────────

interface ConfirmProps {
  title: string;
  desc: string;
  danger?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
  loading?: boolean;
}

function ConfirmDialog({ title, desc, danger, onConfirm, onCancel, loading }: ConfirmProps) {
  const { t } = useI18n();
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onCancel} />
      <div className="relative bg-[color:var(--bg-surface)] border border-[color:var(--border)] rounded-2xl p-6 w-full max-w-sm shadow-xl">
        <div className={`w-12 h-12 rounded-2xl flex items-center justify-center mb-4 ${danger ? 'bg-red-500/15' : 'bg-sky-500/15'}`}>
          {danger ? <Trash2 size={20} className="text-red-500" /> : <AlertTriangle size={20} className="text-sky-500" />}
        </div>
        <h3 className="text-base font-semibold text-[color:var(--text-primary)] mb-2">{title}</h3>
        <p className="text-sm text-[color:var(--text-secondary)] mb-6">{desc}</p>
        <div className="flex gap-3">
          <button
            onClick={onCancel}
            className="flex-1 px-4 py-2.5 bg-[color:var(--bg-surface-2)] border border-[color:var(--border)] rounded-xl text-sm text-[color:var(--text-secondary)] hover:text-[color:var(--text-primary)] transition-colors"
          >
            {t('saas_team_confirm_no')}
          </button>
          <button
            onClick={onConfirm}
            disabled={loading}
            className={`flex-1 px-4 py-2.5 rounded-xl text-sm font-medium text-white transition-colors disabled:opacity-60 ${
              danger ? 'bg-red-600 hover:bg-red-700' : 'bg-sky-600 hover:bg-sky-700'
            }`}
          >
            {loading ? '...' : t('saas_team_confirm_yes')}
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Add Staff Modal ──────────────────────────────────────────────────────────

interface AddModalProps {
  onClose: () => void;
  tenantId: string | null;
}

function AddStaffModal({ onClose, tenantId }: AddModalProps) {
  const { t } = useI18n();
  const queryClient = useQueryClient();
  const { call } = useEdgeFn();

  const [form, setForm] = useState({
    full_name: '',
    email: '',
    role: 'platform_staff' as SaasRole,
    password: '',
    confirm: '',
  });
  const [err, setErr] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr('');
    if (!form.full_name.trim() || !form.email.trim() || !form.password) {
      setErr(t('saas_team_err_required'));
      return;
    }
    if (form.password.length < 6) {
      setErr(t('saas_team_err_short'));
      return;
    }
    if (form.password !== form.confirm) {
      setErr(t('saas_team_add_mismatch'));
      return;
    }
    setLoading(true);
    try {
      await call('POST', {
        email: form.email.trim(),
        password: form.password,
        full_name: form.full_name.trim(),
        role: form.role,
        tenant_id: tenantId,
      });
      queryClient.invalidateQueries({ queryKey: ['saas-team'] });
      setSuccess(true);
      setTimeout(onClose, 1200);
    } catch (e: any) {
      setErr(e.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-[color:var(--bg-surface)] border border-[color:var(--border)] rounded-2xl w-full max-w-md shadow-xl">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[color:var(--border)]">
          <h2 className="text-base font-semibold text-[color:var(--text-primary)]">{t('saas_team_add_title')}</h2>
          <button onClick={onClose} className="p-1.5 rounded-lg text-[color:var(--text-muted)] hover:text-[color:var(--text-primary)] hover:bg-[color:var(--bg-surface-2)] transition-colors">
            <X size={16} />
          </button>
        </div>

        <form onSubmit={submit} className="p-6 space-y-4">
          {success ? (
            <div className="flex items-center gap-2 text-emerald-500 text-sm bg-emerald-500/10 border border-emerald-500/20 rounded-xl px-3 py-2.5">
              <Check size={15} />
              {t('saas_team_add_success')}
            </div>
          ) : (
            <>
              {err && <Err msg={err} />}
              <Field label={t('saas_team_add_name')}>
                <input className={inputCls} placeholder={t('saas_team_add_name_placeholder')} value={form.full_name} onChange={set('full_name')} />
              </Field>
              <Field label={t('saas_team_add_email')}>
                <input className={inputCls} type="email" placeholder={t('saas_team_add_email_placeholder')} value={form.email} onChange={set('email')} />
              </Field>
              <Field label={t('saas_team_add_role')}>
                <select className={inputCls} value={form.role} onChange={set('role')}>
                  <option value="platform_staff">{t('saas_team_role_staff')}</option>
                  <option value="platform_admin">{t('saas_team_role_admin')}</option>
                </select>
              </Field>
              <Field label={t('saas_team_add_password')}>
                <input className={inputCls} type="password" placeholder={t('saas_team_add_password_placeholder')} value={form.password} onChange={set('password')} />
              </Field>
              <Field label={t('saas_team_add_confirm')}>
                <input className={inputCls} type="password" placeholder={t('saas_team_add_confirm_placeholder')} value={form.confirm} onChange={set('confirm')} />
              </Field>
              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 bg-sky-600 hover:bg-sky-700 disabled:opacity-60 text-white text-sm font-medium rounded-xl transition-colors"
              >
                {loading ? '...' : t('saas_team_add_submit')}
              </button>
            </>
          )}
        </form>
      </div>
    </div>
  );
}

// ── Edit Staff Modal ─────────────────────────────────────────────────────────

interface EditModalProps {
  member: SaasMember;
  currentUserId: string;
  onClose: () => void;
}

function EditStaffModal({ member, currentUserId, onClose }: EditModalProps) {
  const { t } = useI18n();
  const queryClient = useQueryClient();
  const { call } = useEdgeFn();

  const [form, setForm] = useState({
    full_name: member.full_name ?? '',
    role: member.role as SaasRole,
    password: '',
  });
  const [err, setErr] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr('');
    if (!form.full_name.trim()) {
      setErr(t('saas_team_err_required'));
      return;
    }
    if (form.password && form.password.length < 6) {
      setErr(t('saas_team_err_short'));
      return;
    }
    setLoading(true);
    try {
      const payload: Record<string, unknown> = {
        user_id: member.id,
        full_name: form.full_name.trim(),
        role: form.role,
      };
      if (form.password) payload.password = form.password;
      await call('PATCH', payload);
      queryClient.invalidateQueries({ queryKey: ['saas-team'] });
      setSuccess(true);
      setTimeout(onClose, 1000);
    } catch (e: any) {
      setErr(e.message);
    } finally {
      setLoading(false);
    }
  };

  const isSelf = member.id === currentUserId;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-[color:var(--bg-surface)] border border-[color:var(--border)] rounded-2xl w-full max-w-md shadow-xl">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[color:var(--border)]">
          <h2 className="text-base font-semibold text-[color:var(--text-primary)]">{t('saas_team_edit_title')}</h2>
          <button onClick={onClose} className="p-1.5 rounded-lg text-[color:var(--text-muted)] hover:text-[color:var(--text-primary)] hover:bg-[color:var(--bg-surface-2)] transition-colors">
            <X size={16} />
          </button>
        </div>

        <form onSubmit={submit} className="p-6 space-y-4">
          {success ? (
            <div className="flex items-center gap-2 text-emerald-500 text-sm bg-emerald-500/10 border border-emerald-500/20 rounded-xl px-3 py-2.5">
              <Check size={15} />
              {t('saas_team_edit_success')}
            </div>
          ) : (
            <>
              {err && <Err msg={err} />}
              <div>
                <label className={labelCls}>{t('account_email')}</label>
                <input className={`${inputCls} opacity-60 cursor-not-allowed`} value={member.email} disabled />
              </div>
              <Field label={t('saas_team_edit_name')}>
                <input className={inputCls} value={form.full_name} onChange={set('full_name')} />
              </Field>
              <Field label={t('saas_team_edit_role')}>
                <select className={inputCls} value={form.role} onChange={set('role')} disabled={isSelf}>
                  <option value="platform_staff">{t('saas_team_role_staff')}</option>
                  <option value="platform_admin">{t('saas_team_role_admin')}</option>
                </select>
              </Field>
              <div>
                <label className={labelCls}>
                  {t('saas_team_edit_password')} <span className="text-[color:var(--text-muted)]">{t('saas_team_edit_password_note')}</span>
                </label>
                <input className={inputCls} type="password" placeholder={t('saas_team_edit_password_placeholder')} value={form.password} onChange={set('password')} />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 bg-sky-600 hover:bg-sky-700 disabled:opacity-60 text-white text-sm font-medium rounded-xl transition-colors"
              >
                {loading ? '...' : t('saas_team_edit_save')}
              </button>
            </>
          )}
        </form>
      </div>
    </div>
  );
}

// ── Action Menu ──────────────────────────────────────────────────────────────

interface MenuProps {
  member: SaasMember;
  currentUserId: string;
  onEdit: () => void;
  onSuspend: () => void;
  onRestore: () => void;
  onDismiss: () => void;
}

function ActionMenu({ member, currentUserId, onEdit, onSuspend, onRestore, onDismiss }: MenuProps) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const isSelf = member.id === currentUserId;

  const handle = (fn: () => void) => () => { setOpen(false); fn(); };

  return (
    <div className="relative flex items-center gap-1">
      <button
        onClick={onEdit}
        className="p-1.5 rounded-lg text-[color:var(--text-muted)] hover:text-sky-500 hover:bg-sky-500/10 transition-colors"
        title={t('saas_team_action_edit')}
      >
        <Pencil size={15} />
      </button>
      {!isSelf && (
        <button
          onClick={() => setOpen((v) => !v)}
          className="p-1.5 rounded-lg text-[color:var(--text-muted)] hover:text-[color:var(--text-primary)] hover:bg-[color:var(--bg-surface-2)] transition-colors"
        >
          <ChevronDown size={15} />
        </button>
      )}
      {open && (
        <>
          <div className="fixed inset-0 z-10" onClick={() => setOpen(false)} />
          <div className="absolute right-0 top-full mt-1 z-20 w-44 bg-[color:var(--bg-surface)] border border-[color:var(--border)] rounded-xl shadow-xl overflow-hidden">
            {!isSelf && (
              <>
                {member.suspended ? (
                  <button
                    onClick={handle(onRestore)}
                    className="w-full flex items-center gap-2 px-3 py-2.5 text-sm text-emerald-600 dark:text-emerald-400 hover:bg-[color:var(--bg-surface-2)] transition-colors"
                  >
                    <RotateCcw size={14} /> {t('saas_team_action_restore')}
                  </button>
                ) : (
                  <button
                    onClick={handle(onSuspend)}
                    className="w-full flex items-center gap-2 px-3 py-2.5 text-sm text-amber-600 dark:text-amber-400 hover:bg-[color:var(--bg-surface-2)] transition-colors"
                  >
                    <Ban size={14} /> {t('saas_team_action_suspend')}
                  </button>
                )}
                <div className="border-t border-[color:var(--border)]" />
                <button
                  onClick={handle(onDismiss)}
                  className="w-full flex items-center gap-2 px-3 py-2.5 text-sm text-red-500 hover:bg-red-500/10 transition-colors"
                >
                  <Trash2 size={14} /> {t('saas_team_action_dismiss')}
                </button>
              </>
            )}
          </div>
        </>
      )}
    </div>
  );
}

// ── Main Component ────────────────────────────────────────────────────────────

type ConfirmAction = { type: 'suspend' | 'restore' | 'dismiss'; member: SaasMember };

export function SaasTeamManager() {
  const { t } = useI18n();
  const { user, profile } = useAuth();
  const queryClient = useQueryClient();
  const { call } = useEdgeFn();

  const { data: members = [], isLoading } = useSaasTeam();

  const [addOpen, setAddOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<SaasMember | null>(null);
  const [confirm, setConfirm] = useState<ConfirmAction | null>(null);
  const [confirmLoading, setConfirmLoading] = useState(false);

  const executeConfirm = async () => {
    if (!confirm) return;
    setConfirmLoading(true);
    try {
      if (confirm.type === 'dismiss') {
        await call('DELETE', { user_id: confirm.member.id });
      } else {
        await call('PATCH', { user_id: confirm.member.id, suspended: confirm.type === 'suspend' });
      }
      queryClient.invalidateQueries({ queryKey: ['saas-team'] });
      setConfirm(null);
    } catch {
      // keep dialog open on error
    } finally {
      setConfirmLoading(false);
    }
  };

  const confirmTitle = confirm
    ? confirm.type === 'suspend' ? t('saas_team_confirm_suspend_title')
    : confirm.type === 'restore' ? t('saas_team_confirm_restore_title')
    : t('saas_team_confirm_dismiss_title')
    : '';

  const confirmDesc = confirm
    ? confirm.type === 'suspend'
      ? t('saas_team_confirm_suspend_desc', { name: confirm.member.full_name ?? confirm.member.email })
    : confirm.type === 'restore'
      ? t('saas_team_confirm_restore_desc', { name: confirm.member.full_name ?? confirm.member.email })
    : t('saas_team_confirm_dismiss_desc', { name: confirm.member.full_name ?? confirm.member.email })
    : '';

  const formatDate = (d: string) => new Date(d).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[color:var(--text-primary)]">{t('saas_team_title')}</h2>
          <p className="text-sm text-[color:var(--text-secondary)] mt-0.5">{t('saas_team_subtitle')}</p>
        </div>
        <button
          onClick={() => setAddOpen(true)}
          className="flex items-center gap-2 px-4 py-2.5 bg-sky-600 hover:bg-sky-700 text-white text-sm font-medium rounded-xl transition-colors flex-shrink-0"
        >
          <Plus size={15} />
          {t('saas_team_add')}
        </button>
      </div>

      {/* Table */}
      <div className="bg-[color:var(--bg-surface)] border border-[color:var(--border)] rounded-2xl overflow-hidden">
        {/* Column headers */}
        <div className="hidden md:grid grid-cols-[minmax(0,2fr)_140px_120px_120px_100px] gap-4 px-5 py-3 border-b border-[color:var(--border)] bg-[color:var(--bg-surface-2)]">
          {[t('saas_team_col_member'), t('saas_team_col_role'), t('saas_team_col_status'), t('saas_team_col_joined'), t('saas_team_col_actions')].map((h) => (
            <span key={h} className="text-xs font-semibold uppercase tracking-wide text-[color:var(--text-muted)]">{h}</span>
          ))}
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center h-40 text-[color:var(--text-muted)] text-sm">{t('loading')}</div>
        ) : members.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-48 gap-3">
            <div className="w-12 h-12 bg-[color:var(--bg-surface-2)] rounded-2xl flex items-center justify-center">
              <ShieldCheck size={22} className="text-[color:var(--text-muted)]" />
            </div>
            <div className="text-center">
              <p className="text-sm font-medium text-[color:var(--text-primary)]">{t('saas_team_empty')}</p>
              <p className="text-xs text-[color:var(--text-muted)] mt-0.5">{t('saas_team_empty_desc')}</p>
            </div>
          </div>
        ) : (
          <div className="divide-y divide-[color:var(--border)]">
            {members.map((m) => {
              const isSelf = m.id === user?.id;
              return (
                <div key={m.id} className="grid grid-cols-1 md:grid-cols-[minmax(0,2fr)_140px_120px_120px_100px] gap-2 md:gap-4 items-center px-5 py-3.5 hover:bg-[color:var(--bg-surface-2)] transition-colors">
                  {/* Member info */}
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 bg-sky-700 rounded-full flex items-center justify-center text-white text-xs font-bold flex-shrink-0">
                      {(m.full_name ?? m.email).slice(0, 2).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[color:var(--text-primary)] truncate">
                        {m.full_name ?? '—'}
                        {isSelf && (
                          <span className="ml-2 text-xs text-[color:var(--text-muted)] font-normal">({t('label_you')})</span>
                        )}
                      </p>
                      <p className="text-xs text-[color:var(--text-muted)] truncate">{m.email}</p>
                    </div>
                  </div>

                  <div><RoleBadge role={m.role} /></div>
                  <div><StatusBadge suspended={m.suspended} /></div>
                  <div className="text-xs text-[color:var(--text-muted)]">{formatDate(m.created_at)}</div>

                  <div className="flex justify-start md:justify-end">
                    <ActionMenu
                      member={m}
                      currentUserId={user?.id ?? ''}
                      onEdit={() => setEditTarget(m)}
                      onSuspend={() => setConfirm({ type: 'suspend', member: m })}
                      onRestore={() => setConfirm({ type: 'restore', member: m })}
                      onDismiss={() => setConfirm({ type: 'dismiss', member: m })}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {members.length > 0 && (
          <div className="px-5 py-3 border-t border-[color:var(--border)] bg-[color:var(--bg-surface-2)]">
            <span className="text-xs text-[color:var(--text-muted)]">
              {t('saas_team_count', { n: members.length })}
            </span>
          </div>
        )}
      </div>

      {/* Modals */}
      {addOpen && (
        <AddStaffModal tenantId={profile?.tenant_id ?? null} onClose={() => setAddOpen(false)} />
      )}
      {editTarget && (
        <EditStaffModal member={editTarget} currentUserId={user?.id ?? ''} onClose={() => setEditTarget(null)} />
      )}
      {confirm && (
        <ConfirmDialog
          title={confirmTitle}
          desc={confirmDesc}
          danger={confirm.type === 'dismiss'}
          onConfirm={executeConfirm}
          onCancel={() => setConfirm(null)}
          loading={confirmLoading}
        />
      )}
    </div>
  );
}
