import React, { useState } from 'react';
import {
  LayoutDashboard, Ticket, Building2, Users, Settings, LogOut, ChevronRight,
  Server, CreditCard, ScrollText, Palette, Star, FileText, BookUser, History,
  Package, Search, Menu, X, BarChart2, ShieldCheck,
} from 'lucide-react';
import { useAuth } from '../../lib/auth';
import { usePortalNav } from '../../hooks/usePortalNav';
import { useI18n } from '../../lib/i18n';
import type { PortalView, RoleGroup } from '../../types';

interface NavItem {
  view: PortalView;
  labelKey: string;
  Icon: React.ElementType;
  roles: RoleGroup[];
  exactRoles?: string[];
  badge?: number;
}

const NAV_ITEMS: NavItem[] = [
  { view: 'dashboard',       labelKey: 'nav_dashboard',       Icon: LayoutDashboard, roles: ['platform', 'agency', 'customer'] },
  { view: 'saas-analytics',  labelKey: 'nav_analytics',       Icon: BarChart2,        roles: ['platform'] },
  { view: 'tenants',         labelKey: 'nav_tenants',          Icon: Building2,        roles: ['platform'] },
  { view: 'plans',           labelKey: 'nav_plans',            Icon: Package,          roles: ['platform'] },
  { view: 'system-health',   labelKey: 'nav_system_health',    Icon: Server,           roles: ['platform'] },
  { view: 'billing',         labelKey: 'nav_billing',          Icon: CreditCard,       roles: ['platform'] },
  { view: 'audit-log',       labelKey: 'nav_audit_log',        Icon: ScrollText,       roles: ['platform'] },
  { view: 'saas-team',       labelKey: 'nav_saas_team',        Icon: ShieldCheck,      roles: ['platform'], exactRoles: ['platform_admin'] },
  { view: 'tickets',         labelKey: 'nav_tickets',          Icon: Ticket,           roles: ['agency'] },
  { view: 'my-tickets',      labelKey: 'nav_my_tickets',       Icon: Star,             roles: ['agency'] },
  { view: 'clients',         labelKey: 'nav_clients',          Icon: Building2,        roles: ['agency'] },
  { view: 'team',            labelKey: 'nav_team',             Icon: Users,            roles: ['agency'] },
  { view: 'branding',        labelKey: 'nav_branding',         Icon: Palette,          roles: ['agency'], exactRoles: ['agency_admin'] },
  { view: 'subscription',    labelKey: 'nav_subscription',     Icon: CreditCard,       roles: ['agency'], exactRoles: ['agency_admin'] },
  { view: 'company-tickets', labelKey: 'nav_tickets',          Icon: Ticket,           roles: ['customer'] },
  { view: 'contacts',        labelKey: 'nav_contacts',         Icon: BookUser,         roles: ['customer'] },
  { view: 'ticket-history',  labelKey: 'nav_history',          Icon: History,          roles: ['customer'] },
  { view: 'company-profile', labelKey: 'nav_company_profile',  Icon: FileText,         roles: ['customer'] },
];

interface SidebarProps {
  onSearch: () => void;
}

export function Sidebar({ onSearch }: SidebarProps) {
  const { profile, roleGroup, signOut } = useAuth();
  const { currentView, navigate } = usePortalNav();
  const { t } = useI18n();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const visibleItems = NAV_ITEMS.filter((item) => {
    if (!roleGroup || !item.roles.includes(roleGroup)) return false;
    if (item.exactRoles && profile?.role && !item.exactRoles.includes(profile.role)) return false;
    return true;
  });

  const initials = profile?.full_name
    ? profile.full_name.split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase()
    : 'U';

  const roleLabel = t(
    profile?.role === 'platform_admin' ? 'role_platform_admin' :
    profile?.role === 'platform_staff' ? 'role_platform_staff' :
    profile?.role === 'agency_admin'   ? 'role_agency_admin' :
    profile?.role === 'agency_agent'   ? 'role_agency_agent' :
    profile?.role === 'customer_admin' ? 'role_customer_admin' :
    profile?.role === 'customer_user'  ? 'role_customer_user' :
    'nav_dashboard'
  );

  const sidebarBody = (
    <div className={`flex flex-col h-full transition-all duration-300 ${collapsed ? 'w-16' : 'w-64'}`}>
      {collapsed ? (
        <div className="flex flex-col items-center py-3 border-b border-theme gap-2">
          <div className="w-8 h-8 bg-sky-600 rounded-xl flex items-center justify-center flex-shrink-0">
            <Ticket size={16} className="text-white" />
          </div>
          <button
            onClick={() => setCollapsed(false)}
            className="w-8 h-8 flex items-center justify-center rounded-lg text-theme-muted hover:text-theme-primary hover:bg-theme-surface-2 transition-colors hidden lg:flex"
            title={t('sidebar_expand')}
          >
            <ChevronRight size={16} />
          </button>
        </div>
      ) : (
        <div className="flex items-center gap-3 px-4 py-5 border-b border-theme">
          <div className="w-8 h-8 bg-sky-600 rounded-xl flex items-center justify-center flex-shrink-0">
            <Ticket size={16} className="text-white" />
          </div>
          <span className="font-bold text-theme-primary text-sm tracking-wide">{t('brand')}</span>
          <button
            onClick={() => setCollapsed(true)}
            className="ml-auto p-1 text-theme-muted hover:text-theme-secondary transition-colors hidden lg:block"
            title={t('sidebar_collapse')}
          >
            <ChevronRight size={16} className="rotate-180" />
          </button>
        </div>
      )}

      <div className="px-3 py-3 border-b border-theme">
        <button
          onClick={onSearch}
          className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl bg-theme-surface-2 hover:bg-theme-surface-3 text-theme-secondary hover:text-theme-primary transition-colors text-sm ${collapsed ? 'justify-center' : ''}`}
        >
          <Search size={15} />
          {!collapsed && (
            <>
              <span className="flex-1 text-left">{t('search')}</span>
              <kbd className="text-xs bg-theme-surface-3 text-theme-muted px-1.5 py-0.5 rounded border border-theme">⌘K</kbd>
            </>
          )}
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-0.5">
        {visibleItems.map((item) => {
          const active = currentView === item.view;
          const Icon = item.Icon;
          const label = t(item.labelKey as any);
          return (
            <button
              key={item.view}
              onClick={() => { navigate(item.view); setMobileOpen(false); }}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-150 ${
                active
                  ? 'bg-sky-500/15 text-sky-600 dark:text-sky-400 border border-sky-500/20'
                  : 'text-theme-secondary hover:text-theme-primary hover:bg-theme-surface-2'
              } ${collapsed ? 'justify-center' : ''}`}
              title={collapsed ? label : undefined}
            >
              <Icon size={17} className="flex-shrink-0" />
              {!collapsed && <span className="truncate">{label}</span>}
              {!collapsed && item.badge ? (
                <span className="ml-auto bg-sky-600 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
                  {item.badge}
                </span>
              ) : null}
            </button>
          );
        })}
      </nav>

      <div className="border-t border-theme px-3 py-3 space-y-0.5">
        <button
          onClick={() => navigate('settings')}
          className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm text-theme-secondary hover:text-theme-primary hover:bg-theme-surface-2 transition-colors ${collapsed ? 'justify-center' : ''}`}
        >
          <Settings size={17} />
          {!collapsed && <span>{t('nav_settings')}</span>}
        </button>

        <div className={`flex items-center gap-3 px-3 py-2 ${collapsed ? 'justify-center' : ''}`}>
          <div className="w-8 h-8 bg-sky-700 rounded-full flex items-center justify-center text-white text-xs font-bold flex-shrink-0">
            {initials}
          </div>
          {!collapsed && (
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-theme-primary truncate">{profile?.full_name ?? 'User'}</p>
              <p className="text-xs text-theme-muted truncate">{roleLabel}</p>
            </div>
          )}
          {!collapsed && (
            <button
              onClick={signOut}
              className="p-1.5 rounded-lg text-theme-muted hover:text-red-500 hover:bg-red-500/10 transition-colors"
              title={t('nav_sign_out')}
            >
              <LogOut size={15} />
            </button>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <>
      <button
        onClick={() => setMobileOpen(true)}
        className="fixed top-4 left-4 z-40 lg:hidden p-2.5 bg-theme-surface border border-theme rounded-xl text-theme-secondary hover:text-theme-primary transition-colors"
      >
        <Menu size={20} />
      </button>

      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden" onClick={() => setMobileOpen(false)}>
          <div className="absolute inset-0 bg-black/60" />
          <div className="absolute left-0 top-0 bottom-0 bg-theme-surface border-r border-theme flex flex-col" onClick={(e) => e.stopPropagation()}>
            <button onClick={() => setMobileOpen(false)} className="absolute top-4 right-4 text-theme-muted">
              <X size={20} />
            </button>
            {sidebarBody}
          </div>
        </div>
      )}

      <aside className="hidden lg:flex flex-col bg-theme-surface border-r border-theme h-full flex-shrink-0">
        {sidebarBody}
      </aside>
    </>
  );
}
