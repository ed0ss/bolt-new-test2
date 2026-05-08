import React, { useState } from 'react';
import {
  Building2, Plus, Search, Mail, Phone, Globe,
  CheckCircle, XCircle, Users, UserPlus, ChevronRight, ArrowLeft,
  ShieldCheck, User as UserIcon, Eye, EyeOff, Pencil,
  Ban, RotateCcw, Trash2, ChevronDown, AlertTriangle, X, Check,
} from 'lucide-react';
import { WidgetCard, EmptyState } from '../portal/WidgetCard';
import { Modal, ModalButton } from '../portal/Modal';
import { useClients, useCreateClient, useUpdateClient } from '../../hooks/useClients';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase, callRegisterFn } from '../../lib/supabase';
import { useAuth } from '../../lib/auth';
import { useI18n } from '../../lib/i18n';
import type { CustomerCompany } from '../../types';

const inputClass = 'w-full bg-theme-surface-2 border border-theme rounded-lg px-3 py-2.5 text-sm text-theme-primary placeholder-[color:var(--text-muted)] outline-none focus:border-sky-500/60 transition-colors';

// ── Types ─────────────────────────────────────────────────────────────────────

interface ClientUser {
  id: string;
  full_name: string | null;
  email: string;
  role: string;
  suspended: boolean;
  created_at: string;
}

// ── Edge function helper ──────────────────────────────────────────────────────

function useEdgeFn() {
  const call = async (method: string, body: Record<string, unknown>) => {
    const json = await callRegisterFn(method as 'POST' | 'PATCH' | 'DELETE', body);
    if (json.error) throw new Error(json.error);
    return json;
  };
  return { call };
}

// ── Client users query ────────────────────────────────────────────────────────

function useClientUsers(companyId: string | null) {
  return useQuery<ClientUser[]>({
    queryKey: ['client-users', companyId],
    queryFn: async () => {
      if (!companyId) return [];
      const { data, error } = await supabase
        .from('profiles')
        .select('id, full_name, email, role, suspended, created_at')
        .eq('customer_company_id', companyId)
        .order('full_name');
      if (error) throw error;
      return (data ?? []) as ClientUser[];
    },
    enabled: !!companyId,
  });
}

// ── Shared small components ───────────────────────────────────────────────────

function RoleBadge({ role }: { role: string }) {
  const { t } = useI18n();
  const isAdmin = role === 'customer_admin';
  return (
    <span className={`flex items-center gap-1 text-xs px-2 py-0.5 rounded-lg ${
      isAdmin ? 'bg-sky-500/10 text-sky-500' : 'bg-theme-surface-2 text-theme-secondary'
    }`}>
      {isAdmin ? <ShieldCheck size={11} /> : <UserIcon size={11} />}
      {isAdmin ? t('clients_role_admin') : t('clients_role_employee')}
    </span>
  );
}

function StatusDot({ suspended }: { suspended: boolean }) {
  const { t } = useI18n();
  return (
    <span className={`inline-flex items-center gap-1.5 text-xs ${suspended ? 'text-red-500' : 'text-emerald-500'}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${suspended ? 'bg-red-500' : 'bg-emerald-500'}`} />
      {suspended ? t('clients_user_suspended') : t('clients_user_active')}
    </span>
  );
}

// ── Confirm Dialog ────────────────────────────────────────────────────────────

function ConfirmDialog({
  title, desc, danger, onConfirm, onCancel, loading,
}: {
  title: string; desc: string; danger?: boolean;
  onConfirm: () => void; onCancel: () => void; loading?: boolean;
}) {
  const { t } = useI18n();
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onCancel} />
      <div className="relative bg-theme-surface border border-theme rounded-2xl p-6 w-full max-w-sm shadow-xl">
        <div className={`w-12 h-12 rounded-2xl flex items-center justify-center mb-4 ${danger ? 'bg-red-500/15' : 'bg-amber-500/15'}`}>
          {danger ? <Trash2 size={20} className="text-red-500" /> : <AlertTriangle size={20} className="text-amber-500" />}
        </div>
        <h3 className="text-base font-semibold text-theme-primary mb-2">{title}</h3>
        <p className="text-sm text-theme-secondary mb-6">{desc}</p>
        <div className="flex gap-3">
          <button onClick={onCancel} className="flex-1 px-4 py-2.5 bg-theme-surface-2 border border-theme rounded-xl text-sm text-theme-secondary hover:text-theme-primary transition-colors">
            {t('clients_confirm_no')}
          </button>
          <button
            onClick={onConfirm}
            disabled={loading}
            className={`flex-1 px-4 py-2.5 rounded-xl text-sm font-medium text-white transition-colors disabled:opacity-60 ${danger ? 'bg-red-600 hover:bg-red-700' : 'bg-amber-600 hover:bg-amber-700'}`}
          >
            {loading ? '...' : t('clients_confirm_yes')}
          </button>
        </div>
      </div>
    </div>
  );
}

// ── User action menu ──────────────────────────────────────────────────────────

function UserActionMenu({
  user,
  onEdit, onSuspend, onRestore, onDismiss,
}: {
  user: ClientUser;
  onEdit: () => void; onSuspend: () => void; onRestore: () => void; onDismiss: () => void;
}) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const handle = (fn: () => void) => () => { setOpen(false); fn(); };

  return (
    <div className="relative flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
      <button
        onClick={onEdit}
        className="p-1.5 rounded-lg text-theme-muted hover:text-sky-500 hover:bg-sky-500/10 transition-colors"
        title={t('edit')}
      >
        <Pencil size={14} />
      </button>
      <button
        onClick={() => setOpen((v) => !v)}
        className="p-1.5 rounded-lg text-theme-muted hover:text-theme-primary hover:bg-theme-surface-2 transition-colors"
      >
        <ChevronDown size={14} />
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-10" onClick={() => setOpen(false)} />
          <div className="absolute right-0 top-full mt-1 z-20 w-48 bg-theme-surface border border-theme rounded-xl shadow-xl overflow-hidden">
            {user.suspended ? (
              <button
                onClick={handle(onRestore)}
                className="w-full flex items-center gap-2 px-3 py-2.5 text-sm text-emerald-500 hover:bg-theme-surface-2 transition-colors"
              >
                <RotateCcw size={14} /> {t('clients_action_restore')}
              </button>
            ) : (
              <button
                onClick={handle(onSuspend)}
                className="w-full flex items-center gap-2 px-3 py-2.5 text-sm text-amber-500 hover:bg-theme-surface-2 transition-colors"
              >
                <Ban size={14} /> {t('clients_action_suspend')}
              </button>
            )}
            <div className="border-t border-theme" />
            <button
              onClick={handle(onDismiss)}
              className="w-full flex items-center gap-2 px-3 py-2.5 text-sm text-red-500 hover:bg-red-500/10 transition-colors"
            >
              <Trash2 size={14} /> {t('clients_action_delete')}
            </button>
          </div>
        </>
      )}
    </div>
  );
}

// ── Edit user modal ───────────────────────────────────────────────────────────

function EditUserModal({
  user, company, tenantId, onClose,
}: {
  user: ClientUser; company: CustomerCompany; tenantId: string | null; onClose: () => void;
}) {
  const { t } = useI18n();
  const qc = useQueryClient();
  const { call } = useEdgeFn();
  const [form, setForm] = useState({ full_name: user.full_name ?? '', role: user.role, password: '' });
  const [err, setErr] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr('');
    if (!form.full_name.trim()) { setErr(t('team_err_name_required')); return; }
    if (form.password && form.password.length < 6) { setErr(t('team_err_password_short')); return; }
    setLoading(true);
    try {
      const payload: Record<string, unknown> = { user_id: user.id, full_name: form.full_name.trim(), role: form.role };
      if (form.password) payload.password = form.password;
      await call('PATCH', payload);
      qc.invalidateQueries({ queryKey: ['client-users', company.id] });
      setSuccess(true);
      setTimeout(onClose, 1000);
    } catch (e: any) {
      setErr(e.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-theme-surface border border-theme rounded-2xl w-full max-w-md shadow-xl">
        <div className="flex items-center justify-between px-6 py-4 border-b border-theme">
          <h2 className="text-base font-semibold text-theme-primary">{t('clients_edit_user_title')}</h2>
          <button onClick={onClose} className="p-1.5 rounded-lg text-theme-muted hover:text-theme-primary hover:bg-theme-surface-2 transition-colors">
            <X size={16} />
          </button>
        </div>
        <form onSubmit={submit} className="p-6 space-y-4">
          {success ? (
            <div className="flex items-center gap-2 text-emerald-500 text-sm bg-emerald-500/10 border border-emerald-500/20 rounded-xl px-3 py-2.5">
              <Check size={15} /> {t('clients_edit_user_success')}
            </div>
          ) : (
            <>
              {err && (
                <div className="flex items-center gap-2 text-red-500 text-sm bg-red-500/10 border border-red-500/20 rounded-xl px-3 py-2">
                  <AlertTriangle size={14} />{err}
                </div>
              )}
              <div>
                <label className="block text-xs font-medium text-theme-secondary mb-1.5">{t('auth_email')}</label>
                <input className={`${inputClass} opacity-60 cursor-not-allowed`} value={user.email} disabled />
              </div>
              <div>
                <label className="block text-xs font-medium text-theme-secondary mb-1.5">{t('auth_full_name')}</label>
                <input className={inputClass} value={form.full_name} onChange={(e) => setForm((f) => ({ ...f, full_name: e.target.value }))} />
              </div>
              <div>
                <label className="block text-xs font-medium text-theme-secondary mb-1.5">{t('clients_role_label')}</label>
                <select className={inputClass} value={form.role} onChange={(e) => setForm((f) => ({ ...f, role: e.target.value }))}>
                  <option value="customer_user">{t('clients_edit_user_role_employee')}</option>
                  <option value="customer_admin">{t('clients_edit_user_role_admin')}</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-theme-secondary mb-1.5">
                  {t('clients_edit_user_new_password')} <span className="text-theme-muted font-normal">{t('clients_edit_user_password_hint')}</span>
                </label>
                <input className={inputClass} type="password" placeholder={t('clients_edit_user_password_placeholder')} value={form.password} onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))} />
              </div>
              <button type="submit" disabled={loading} className="w-full py-2.5 bg-sky-600 hover:bg-sky-700 disabled:opacity-60 text-white text-sm font-medium rounded-xl transition-colors">
                {loading ? '...' : t('clients_edit_user_save')}
              </button>
            </>
          )}
        </form>
      </div>
    </div>
  );
}

// ── Invite customer user modal ────────────────────────────────────────────────

function InviteUserModal({
  open, onClose, company, tenantId,
}: {
  open: boolean; onClose: () => void; company: CustomerCompany; tenantId: string | null;
}) {
  const { t } = useI18n();
  const qc = useQueryClient();
  const emptyForm = { full_name: '', email: '', role: 'customer_user', password: '', confirm_password: '', showPassword: false };
  const [form, setForm] = useState(emptyForm);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMode, setSuccessMode] = useState<'invited' | 'created' | null>(null);

  const isInviteMode = !form.password && !form.confirm_password;

  const handleSubmit = async () => {
    if (!form.email.trim() || !form.full_name.trim()) { setError(t('clients_err_name_email')); return; }
    if (!tenantId) { setError(t('clients_err_no_tenant')); return; }
    if (!isInviteMode) {
      if (form.password.length < 6) { setError(t('clients_err_password_short')); return; }
      if (form.password !== form.confirm_password) { setError(t('clients_invite_mismatch')); return; }
    }
    setLoading(true);
    setError('');
    try {
      const json = await callRegisterFn('POST', {
        email: form.email.trim(),
        password: isInviteMode ? undefined : form.password,
        full_name: form.full_name.trim(),
        role: form.role,
        tenant_id: tenantId,
        customer_company_id: company.id,
        invite: isInviteMode,
      });
      if (json.error) throw new Error(json.error);
      qc.invalidateQueries({ queryKey: ['client-users', company.id] });
      setSuccessMode(isInviteMode ? 'invited' : 'created');
      setTimeout(() => { setSuccessMode(null); setForm(emptyForm); onClose(); }, 2200);
    } catch (e) {
      setError(e instanceof Error ? e.message : t('clients_err_generic'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={() => { setForm(emptyForm); setError(''); onClose(); }}
      title={t('clients_invite_title', { company: company.name })}
      footer={
        !successMode ? (
          <>
            <ModalButton variant="secondary" onClick={() => { setForm(emptyForm); setError(''); onClose(); }}>{t('cancel')}</ModalButton>
            <ModalButton onClick={handleSubmit} loading={loading}>
              {isInviteMode ? t('clients_invite_send') : t('clients_invite_create')}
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
              <p className="text-emerald-400 font-medium">{t('clients_invite_success_invited')}</p>
              <p className="text-xs text-theme-secondary">{t('clients_invite_success_email', { email: form.email })}</p>
            </>
          ) : (
            <p className="text-emerald-400 font-medium">{t('clients_invite_success_created')}</p>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {error && <div className="p-3 bg-red-500/10 border border-red-500/30 rounded-lg text-sm text-red-500">{error}</div>}
          <div>
            <label className="block text-xs font-medium text-theme-secondary mb-1.5">{t('clients_invite_name')} *</label>
            <input className={inputClass} value={form.full_name} onChange={(e) => setForm((f) => ({ ...f, full_name: e.target.value }))} placeholder={t('auth_full_name_placeholder')} />
          </div>
          <div>
            <label className="block text-xs font-medium text-theme-secondary mb-1.5">{t('clients_invite_email')} *</label>
            <input className={inputClass} type="email" value={form.email} onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))} placeholder={t('auth_email_placeholder')} />
          </div>
          <div>
            <label className="block text-xs font-medium text-theme-secondary mb-1.5">{t('clients_invite_role')}</label>
            <select className={inputClass} value={form.role} onChange={(e) => setForm((f) => ({ ...f, role: e.target.value }))}>
              <option value="customer_user">{t('clients_invite_role_employee')}</option>
              <option value="customer_admin">{t('clients_invite_role_admin')}</option>
            </select>
          </div>
          <div className="border-t border-theme pt-4 space-y-3">
            <p className="text-xs text-theme-muted">{t('clients_password_hint')}</p>
            <div>
              <label className="block text-xs font-medium text-theme-secondary mb-1.5">
                {t('clients_invite_password')} <span className="text-theme-muted font-normal">{t('clients_invite_password_optional')}</span>
              </label>
              <div className="relative">
                <input className={inputClass} type={form.showPassword ? 'text' : 'password'} value={form.password} onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))} placeholder={t('clients_invite_password_placeholder')} />
                <button type="button" onClick={() => setForm((f) => ({ ...f, showPassword: !f.showPassword }))} className="absolute right-3 top-1/2 -translate-y-1/2 text-theme-muted hover:text-theme-secondary text-xs transition-colors">
                  {form.showPassword ? <EyeOff size={14} /> : <Eye size={14} />}
                </button>
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-theme-secondary mb-1.5">
                {t('clients_invite_confirm')} <span className="text-theme-muted font-normal">{t('clients_invite_password_optional')}</span>
              </label>
              <input
                className={`${inputClass} ${form.confirm_password && form.confirm_password !== form.password ? 'border-red-500/50' : ''}`}
                type={form.showPassword ? 'text' : 'password'}
                value={form.confirm_password}
                onChange={(e) => setForm((f) => ({ ...f, confirm_password: e.target.value }))}
                placeholder={t('clients_invite_confirm_placeholder')}
              />
              {form.confirm_password && form.confirm_password !== form.password && (
                <p className="text-xs text-red-400 mt-1">{t('clients_invite_mismatch')}</p>
              )}
            </div>
          </div>
          {isInviteMode && (
            <div className="flex items-start gap-2.5 p-3 bg-sky-500/8 border border-sky-500/20 rounded-lg">
              <Mail size={14} className="text-sky-400 flex-shrink-0 mt-0.5" />
              <p className="text-xs text-sky-400">{t('clients_invite_email_info')}</p>
            </div>
          )}
        </div>
      )}
    </Modal>
  );
}

// ── Client detail view ────────────────────────────────────────────────────────

type ConfirmAction = { type: 'suspend' | 'restore' | 'dismiss'; user: ClientUser };

function ClientDetail({ client, onBack, onEdit }: { client: CustomerCompany; onBack: () => void; onEdit: () => void }) {
  const { t } = useI18n();
  const { tenantId } = useAuth();
  const qc = useQueryClient();
  const { call } = useEdgeFn();
  const { data: users = [], isLoading } = useClientUsers(client.id);

  const [inviteOpen, setInviteOpen] = useState(false);
  const [editUser, setEditUser] = useState<ClientUser | null>(null);
  const [confirm, setConfirm] = useState<ConfirmAction | null>(null);
  const [confirmLoading, setConfirmLoading] = useState(false);

  const executeConfirm = async () => {
    if (!confirm) return;
    setConfirmLoading(true);
    try {
      if (confirm.type === 'dismiss') {
        await call('DELETE', { user_id: confirm.user.id });
      } else {
        await call('PATCH', { user_id: confirm.user.id, suspended: confirm.type === 'suspend' });
      }
      qc.invalidateQueries({ queryKey: ['client-users', client.id] });
      setConfirm(null);
    } catch {
      // keep dialog open on error
    } finally {
      setConfirmLoading(false);
    }
  };

  const name = confirm ? (confirm.user.full_name ?? confirm.user.email) : '';
  const confirmTitle = confirm
    ? confirm.type === 'suspend' ? t('clients_confirm_suspend_title')
    : confirm.type === 'restore' ? t('clients_confirm_restore_title')
    : t('clients_confirm_delete_title')
    : '';
  const confirmDesc = confirm
    ? confirm.type === 'suspend' ? t('clients_confirm_suspend_desc', { name })
    : confirm.type === 'restore' ? t('clients_confirm_restore_desc', { name })
    : t('clients_confirm_delete_desc', { name })
    : '';

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <button onClick={onBack} className="flex items-center gap-1.5 text-sm text-theme-secondary hover:text-theme-primary transition-colors">
          <ArrowLeft size={15} /> {t('clients_back')}
        </button>
        <button onClick={onEdit} className="text-sm text-sky-500 hover:text-sky-400 transition-colors">
          {t('clients_edit_link')}
        </button>
      </div>

      <div className="bg-theme-surface border border-theme rounded-2xl p-5 space-y-3">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 bg-theme-surface-2 rounded-xl flex items-center justify-center flex-shrink-0">
            <Building2 size={22} className="text-theme-secondary" />
          </div>
          <div>
            <h3 className="text-base font-semibold text-theme-primary">{client.name}</h3>
            <span className={`flex items-center gap-1 text-xs ${client.status === 'active' ? 'text-emerald-500' : 'text-theme-muted'}`}>
              {client.status === 'active' ? <CheckCircle size={11} /> : <XCircle size={11} />}
              {client.status === 'active' ? t('status_active') : t('status_inactive')}
            </span>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2 text-xs text-theme-secondary">
          {client.domain && <span className="flex items-center gap-1.5"><Globe size={12} />{client.domain}</span>}
          {client.contact_email && <span className="flex items-center gap-1.5"><Mail size={12} />{client.contact_email}</span>}
          {client.contact_phone && <span className="flex items-center gap-1.5"><Phone size={12} />{client.contact_phone}</span>}
        </div>
      </div>

      <div className="bg-theme-surface border border-theme rounded-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3 border-b border-theme">
          <div className="flex items-center gap-2 text-sm font-medium text-theme-primary">
            <Users size={15} />
            {t('clients_users_label')}
            {!isLoading && <span className="text-xs text-theme-muted font-normal">({users.length})</span>}
          </div>
          <button
            onClick={() => setInviteOpen(true)}
            className="flex items-center gap-1.5 px-2.5 py-1.5 bg-sky-600 hover:bg-sky-500 text-white text-xs font-medium rounded-lg transition-colors"
          >
            <UserPlus size={13} /> {t('clients_invite_user_btn')}
          </button>
        </div>

        {isLoading ? (
          <div className="p-6 text-center">
            <div className="w-5 h-5 border-2 border-sky-500 border-t-transparent rounded-full animate-spin mx-auto" />
          </div>
        ) : users.length === 0 ? (
          <div className="p-6 text-center text-sm text-theme-muted">{t('clients_no_users_yet')}</div>
        ) : (
          <div className="divide-y divide-theme">
            {users.map((u) => (
              <div key={u.id} className="flex items-center gap-3 px-5 py-3 hover:bg-theme-surface-2 transition-colors">
                <div className="w-8 h-8 bg-sky-500/10 rounded-full flex items-center justify-center text-sky-500 font-bold text-sm flex-shrink-0">
                  {u.full_name?.[0]?.toUpperCase() ?? '?'}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-theme-primary truncate">{u.full_name ?? '—'}</p>
                  <p className="text-xs text-theme-secondary truncate">{u.email}</p>
                </div>
                <div className="hidden sm:block"><StatusDot suspended={u.suspended} /></div>
                <RoleBadge role={u.role} />
                <UserActionMenu
                  user={u}
                  onEdit={() => setEditUser(u)}
                  onSuspend={() => setConfirm({ type: 'suspend', user: u })}
                  onRestore={() => setConfirm({ type: 'restore', user: u })}
                  onDismiss={() => setConfirm({ type: 'dismiss', user: u })}
                />
              </div>
            ))}
          </div>
        )}
      </div>

      <InviteUserModal open={inviteOpen} onClose={() => setInviteOpen(false)} company={client} tenantId={tenantId} />

      {editUser && (
        <EditUserModal user={editUser} company={client} tenantId={tenantId} onClose={() => setEditUser(null)} />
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

// ── Main ClientDirectory ──────────────────────────────────────────────────────

export function ClientDirectory() {
  const { t } = useI18n();
  const { data: clients = [], isLoading, error, refetch } = useClients();
  const createClient = useCreateClient();
  const updateClient = useUpdateClient();
  const [search, setSearch] = useState('');
  const [createOpen, setCreateOpen] = useState(false);
  const [selectedClient, setSelectedClient] = useState<CustomerCompany | null>(null);
  const [editClient, setEditClient] = useState<CustomerCompany | null>(null);

  const filtered = clients.filter(
    (c) => c.name.toLowerCase().includes(search.toLowerCase()) || c.domain?.toLowerCase().includes(search.toLowerCase()),
  );

  if (selectedClient) {
    return (
      <ClientDetail
        client={selectedClient}
        onBack={() => setSelectedClient(null)}
        onEdit={() => { setEditClient(selectedClient); setSelectedClient(null); }}
      />
    );
  }

  return (
    <>
      <WidgetCard
        title={t('clients_title')}
        subtitle={t('clients_count', { n: clients.length })}
        loading={isLoading}
        error={error?.message}
        onRetry={() => refetch()}
        headerActions={
          <div className="flex items-center gap-2">
            <div className="relative">
              <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-500" />
              <input
                className="bg-theme-surface-2 border border-theme rounded-lg pl-7 pr-3 py-1.5 text-sm text-theme-primary placeholder-[color:var(--text-muted)] outline-none focus:border-sky-500/60 w-44 transition-colors"
                placeholder={t('clients_search')}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <button
              onClick={() => setCreateOpen(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-sky-600 hover:bg-sky-500 text-white text-sm font-medium rounded-lg transition-colors"
            >
              <Plus size={14} /> {t('clients_add')}
            </button>
          </div>
        }
        noPadding
      >
        {filtered.length === 0 ? (
          <EmptyState
            icon={Building2}
            title={t('clients_empty')}
            description={t('clients_empty_desc')}
            action={
              <button onClick={() => setCreateOpen(true)} className="px-4 py-2 bg-sky-600 hover:bg-sky-500 text-white text-sm font-medium rounded-lg transition-colors">
                {t('clients_add')}
              </button>
            }
          />
        ) : (
          <div className="divide-y divide-theme">
            {filtered.map((client) => (
              <div
                key={client.id}
                className="flex items-center gap-4 px-5 py-4 hover:bg-theme-surface-2 transition-colors cursor-pointer"
                onClick={() => setSelectedClient(client)}
              >
                <div className="w-10 h-10 bg-theme-surface-2 rounded-xl flex items-center justify-center flex-shrink-0">
                  <Building2 size={18} className="text-theme-secondary" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-medium text-theme-primary">{client.name}</p>
                    <span className={`flex items-center gap-1 text-xs ${client.status === 'active' ? 'text-emerald-500' : 'text-theme-muted'}`}>
                      {client.status === 'active' ? <CheckCircle size={11} /> : <XCircle size={11} />}
                      {client.status === 'active' ? t('status_active') : t('status_inactive')}
                    </span>
                  </div>
                  <div className="flex items-center gap-4 mt-0.5">
                    {client.domain && <span className="flex items-center gap-1 text-xs text-theme-secondary"><Globe size={11} />{client.domain}</span>}
                    {client.contact_email && <span className="flex items-center gap-1 text-xs text-theme-secondary"><Mail size={11} />{client.contact_email}</span>}
                  </div>
                </div>
                <ChevronRight size={16} className="text-theme-muted flex-shrink-0" />
              </div>
            ))}
          </div>
        )}
      </WidgetCard>

      <ClientFormModal
        open={createOpen || !!editClient}
        onClose={() => { setCreateOpen(false); setEditClient(null); }}
        existing={editClient}
        onSubmit={async (data) => {
          if (editClient) {
            await updateClient.mutateAsync({ id: editClient.id, updates: data });
          } else {
            await createClient.mutateAsync(data as any);
          }
          setCreateOpen(false);
          setEditClient(null);
        }}
        loading={createClient.isPending || updateClient.isPending}
      />
    </>
  );
}

// ── Client form modal ─────────────────────────────────────────────────────────

function ClientFormModal({
  open, onClose, existing, onSubmit, loading,
}: {
  open: boolean; onClose: () => void; existing: CustomerCompany | null;
  onSubmit: (data: Partial<CustomerCompany>) => Promise<void>; loading: boolean;
}) {
  const { t } = useI18n();
  const [form, setForm] = useState({
    name: existing?.name ?? '',
    domain: existing?.domain ?? '',
    contact_email: existing?.contact_email ?? '',
    contact_phone: existing?.contact_phone ?? '',
    status: existing?.status ?? 'active',
  });
  const [error, setError] = useState('');

  React.useEffect(() => {
    if (open && existing) {
      setForm({ name: existing.name, domain: existing.domain ?? '', contact_email: existing.contact_email ?? '', contact_phone: existing.contact_phone ?? '', status: existing.status });
    } else if (!open) {
      setForm({ name: '', domain: '', contact_email: '', contact_phone: '', status: 'active' });
      setError('');
    }
  }, [open, existing]);

  const handleSubmit = async () => {
    if (!form.name.trim()) { setError(t('clients_err_company_required')); return; }
    try {
      await onSubmit({ name: form.name, domain: form.domain || null, contact_email: form.contact_email || null, contact_phone: form.contact_phone || null, status: form.status as 'active' | 'inactive' });
    } catch (e) {
      setError(e instanceof Error ? e.message : t('clients_err_generic'));
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={existing ? t('clients_edit_title_edit') : t('clients_edit_title_add')}
      footer={
        <>
          <ModalButton variant="secondary" onClick={onClose}>{t('cancel')}</ModalButton>
          <ModalButton onClick={handleSubmit} loading={loading}>
            {existing ? t('clients_edit_save') : t('clients_add')}
          </ModalButton>
        </>
      }
    >
      <div className="space-y-4">
        {error && <div className="p-3 bg-red-500/10 border border-red-500/30 rounded-lg text-sm text-red-500">{error}</div>}
        <div>
          <label className="block text-xs font-medium text-theme-secondary mb-1.5">{t('clients_edit_company_name')} *</label>
          <input className={inputClass} value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} placeholder={t('clients_edit_company_placeholder')} />
        </div>
        <div>
          <label className="block text-xs font-medium text-theme-secondary mb-1.5">{t('clients_edit_domain')}</label>
          <input className={inputClass} value={form.domain} onChange={(e) => setForm((f) => ({ ...f, domain: e.target.value }))} placeholder={t('clients_edit_domain_placeholder')} />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-theme-secondary mb-1.5">{t('clients_edit_contact_email')}</label>
            <input className={inputClass} type="email" value={form.contact_email} onChange={(e) => setForm((f) => ({ ...f, contact_email: e.target.value }))} placeholder={t('clients_edit_contact_email_placeholder')} />
          </div>
          <div>
            <label className="block text-xs font-medium text-theme-secondary mb-1.5">{t('clients_edit_contact_phone')}</label>
            <input className={inputClass} value={form.contact_phone} onChange={(e) => setForm((f) => ({ ...f, contact_phone: e.target.value }))} placeholder={t('clients_edit_contact_phone_placeholder')} />
          </div>
        </div>
        <div>
          <label className="block text-xs font-medium text-theme-secondary mb-1.5">{t('clients_edit_status')}</label>
          <select className={inputClass} value={form.status} onChange={(e) => setForm((f) => ({ ...f, status: e.target.value }))}>
            <option value="active">{t('clients_status_active')}</option>
            <option value="inactive">{t('clients_status_inactive')}</option>
          </select>
        </div>
      </div>
    </Modal>
  );
}
