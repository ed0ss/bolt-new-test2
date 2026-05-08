// 📁 src/pages/Portal.tsx

import React, { useState, useEffect, useCallback } from 'react';
import { Sidebar } from '../components/portal/Sidebar';
import { Header } from '../components/portal/Header';
import { CommandPalette } from '../components/portal/CommandPalette';
import { CreateTicketModal } from '../components/widgets/CreateTicketModal';
import { ProtectedPortal, useAuth } from '../lib/auth';
import { usePortalNav } from '../hooks/usePortalNav';
import { useI18n } from '../lib/i18n';

// Widgets
import { PlatformDashboard, AgencyDashboard, CustomerDashboard } from '../components/widgets/Dashboard';
import { SaasAnalytics } from '../components/widgets/SaasAnalytics';
import { TicketBoard } from '../components/widgets/TicketBoard';
import { ClientDirectory } from '../components/widgets/ClientDirectory';
import { TeamManager } from '../components/widgets/TeamManager';
import { TenantList } from '../components/widgets/TenantList';
import { PlanManager } from '../components/widgets/PlanManager';
import { SystemHealth } from '../components/widgets/SystemHealth';
import { AuditLog } from '../components/widgets/AuditLog';
import { SubscriptionStatus } from '../components/widgets/SubscriptionStatus';
import { PortalBranding } from '../components/widgets/PortalBranding';
import { CompanyProfile } from '../components/widgets/CompanyProfile';
import { ContactDirectory } from '../components/widgets/ContactDirectory';
import { SaasTeamManager } from '../components/widgets/SaasTeamManager';

import type { PortalView } from '../types';

const inputClass = 'w-full bg-theme-surface-2 border border-theme rounded-lg px-3 py-2.5 text-sm text-theme-primary placeholder-[color:var(--text-muted)] outline-none focus:border-sky-500/60 transition-colors';

function BillingOverview() {
  const { t } = useI18n();
  return (
    <div className="bg-theme-surface border border-theme rounded-2xl p-8 text-center">
      <p className="text-theme-secondary">{t('billing_coming_soon')}</p>
    </div>
  );
}

function SettingsView() {
  const { profile } = useAuth();
  const { t } = useI18n();
  const [form, setForm] = useState({ full_name: profile?.full_name ?? '' });
  const [saved, setSaved] = useState(false);

  const roleLabels: Record<string, string> = {
    platform_admin: t('role_platform_admin'),
    platform_staff: t('role_platform_staff'),
    agency_admin: t('role_agency_admin'),
    agency_agent: t('role_agency_agent'),
    customer_admin: t('role_customer_admin'),
    customer_user: t('role_customer_user'),
  };

  return (
    <div className="max-w-xl">
      <div className="bg-theme-surface border border-theme rounded-2xl p-6 space-y-4">
        <h3 className="text-base font-semibold text-theme-primary">{t('account_settings')}</h3>
        <div>
          <label className="block text-xs font-medium text-theme-secondary mb-1.5">{t('account_display_name')}</label>
          <input
            className={inputClass}
            value={form.full_name}
            onChange={(e) => setForm({ full_name: e.target.value })}
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-theme-secondary mb-1.5">{t('account_email')}</label>
          <input
            className={`${inputClass} opacity-60 cursor-not-allowed`}
            value={profile?.email ?? ''}
            disabled
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-theme-secondary mb-1.5">{t('account_role')}</label>
          <input
            className={`${inputClass} opacity-60 cursor-not-allowed capitalize`}
            value={roleLabels[profile?.role ?? ''] ?? profile?.role ?? ''}
            disabled
          />
        </div>
        {saved && <p className="text-sm text-emerald-500">{t('saved')}</p>}
      </div>
    </div>
  );
}

const ADMIN_ONLY_VIEWS: PortalView[] = ['branding', 'subscription'];

function AccessDenied() {
  const { navigate } = usePortalNav();
  const { t } = useI18n();
  return (
    <div className="flex flex-col items-center justify-center h-64 gap-4">
      <div className="w-14 h-14 bg-red-500/10 rounded-2xl flex items-center justify-center">
        <span className="text-2xl text-red-400">⊘</span>
      </div>
      <div className="text-center">
        <p className="text-base font-semibold text-theme-primary mb-1">{t('access_denied')}</p>
        <p className="text-sm text-theme-secondary">{t('access_denied_desc')}</p>
      </div>
      <button
        onClick={() => navigate('dashboard')}
        className="px-4 py-2 bg-theme-surface-2 border border-theme rounded-xl text-sm text-theme-secondary hover:text-theme-primary transition-colors"
      >
        {t('back_to_dashboard')}
      </button>
    </div>
  );
}

function PortalContent({ onCreateTicket }: { onCreateTicket: () => void }) {
  const { currentView } = usePortalNav();
  const { roleGroup, profile } = useAuth();

  const renderView = (view: PortalView) => {
    // Block agency_agent from admin-only views even via direct URL
    if (ADMIN_ONLY_VIEWS.includes(view) && profile?.role === 'agency_agent') {
      return <AccessDenied />;
    }
    // Dashboard
    if (view === 'dashboard') {
      if (roleGroup === 'platform') return <PlatformDashboard />;
      if (roleGroup === 'agency') return <AgencyDashboard />;
      return <CustomerDashboard onCreateTicket={onCreateTicket} />;
    }

    // Platform analytics
    if (view === 'saas-analytics') return <SaasAnalytics />;

    // Platform widgets
    if (view === 'tenants') return <TenantList />;
    if (view === 'plans') return <PlanManager />;
    if (view === 'system-health') return <SystemHealth />;
    if (view === 'billing') return <BillingOverview />;
    if (view === 'audit-log') return <AuditLog />;
    if (view === 'saas-team') return <SaasTeamManager />;

    // Agency widgets
    if (view === 'tickets') return <TicketBoard />;
    if (view === 'my-tickets') return <TicketBoard myTicketsOnly />;
    if (view === 'clients') return <ClientDirectory />;
    if (view === 'team') return <TeamManager />;
    if (view === 'branding') return <PortalBranding />;
    if (view === 'subscription') return <SubscriptionStatus />;

    // Customer widgets
    if (view === 'company-tickets') return <TicketBoard />;
    if (view === 'ticket-history') return <TicketBoard />;
    if (view === 'contacts') return <ContactDirectory />;
    if (view === 'company-profile') return <CompanyProfile />;

    // Settings
    if (view === 'settings') return <SettingsView />;

    return (
      <div className="bg-theme-surface border border-theme rounded-2xl p-8 text-center">
        <p className="text-theme-secondary">View "{view}" not found</p>
      </div>
    );
  };

  const showCreateTicket = roleGroup === 'agency' || roleGroup === 'customer';

  return (
    <main className="flex-1 overflow-y-auto">
      <Header onCreateTicket={showCreateTicket ? onCreateTicket : undefined} />
      <div className="p-6">{renderView(currentView)}</div>
    </main>
  );
}

export function Portal() {
  const [cmdOpen, setCmdOpen] = useState(false);
  const [createTicketOpen, setCreateTicketOpen] = useState(false);

  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
      e.preventDefault();
      setCmdOpen((v) => !v);
    }
  }, []);

  useEffect(() => {
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

  return (
    <ProtectedPortal>
      <div className="flex h-screen bg-theme-base overflow-hidden">
        <Sidebar onSearch={() => setCmdOpen(true)} />
        <PortalContent onCreateTicket={() => setCreateTicketOpen(true)} />
      </div>

      <CommandPalette open={cmdOpen} onClose={() => setCmdOpen(false)} />
      <CreateTicketModal open={createTicketOpen} onClose={() => setCreateTicketOpen(false)} />
    </ProtectedPortal>
  );
}
