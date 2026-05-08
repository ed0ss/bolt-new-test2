import React, { useState, useRef, useEffect } from 'react';
import { Bell, ChevronRight, Plus, Check, Sun, Moon, Languages } from 'lucide-react';
import { usePortalNav } from '../../hooks/usePortalNav';
import { useNotifications, useMarkNotificationRead } from '../../hooks/useTeam';
import { useTheme } from '../../lib/theme';
import { useI18n } from '../../lib/i18n';
import type { PortalView } from '../../types';

interface HeaderProps {
  onCreateTicket?: () => void;
}

export function Header({ onCreateTicket }: HeaderProps) {
  const { currentView } = usePortalNav();
  const { data: notifications = [] } = useNotifications();
  const markRead = useMarkNotificationRead();
  const { theme, toggleTheme } = useTheme();
  const { t, lang, setLang } = useI18n();
  const [notifOpen, setNotifOpen] = useState(false);
  const notifRef = useRef<HTMLDivElement>(null);

  const VIEW_LABELS: Record<PortalView, string> = {
    dashboard: t('nav_dashboard'),
    tenants: t('nav_tenants'),
    plans: t('nav_plans'),
    'system-health': t('nav_system_health'),
    billing: t('nav_billing'),
    'audit-log': t('nav_audit_log'),
    tickets: t('nav_tickets'),
    'my-tickets': t('nav_my_tickets'),
    clients: t('nav_clients'),
    team: t('nav_team'),
    branding: t('nav_branding'),
    subscription: t('nav_subscription'),
    'company-tickets': t('nav_tickets'),
    'create-ticket': t('nav_new_ticket'),
    contacts: t('nav_contacts'),
    'ticket-history': t('nav_ticket_history'),
    'company-profile': t('nav_company_profile'),
    settings: t('nav_settings'),
    'saas-analytics': t('nav_analytics'),
  };

  const unreadCount = notifications.filter((n) => !n.read).length;

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  return (
    <header className="flex items-center justify-between px-6 py-4 bg-theme-surface border-b border-theme flex-shrink-0">
      {/* Breadcrumbs */}
      <div className="flex items-center gap-2 text-sm">
        <span className="text-theme-muted">{t('portal_title')}</span>
        <ChevronRight size={14} className="text-theme-muted opacity-60" />
        <span className="text-theme-primary font-medium">{VIEW_LABELS[currentView] ?? currentView}</span>
      </div>

      {/* Actions */}
      <div className="flex items-center gap-2">
        {onCreateTicket && (
          <button
            onClick={onCreateTicket}
            className="flex items-center gap-2 px-3 py-1.5 bg-sky-600 hover:bg-sky-500 text-white text-sm font-medium rounded-lg transition-colors"
          >
            <Plus size={15} />
            {t('nav_new_ticket')}
          </button>
        )}

        {/* Language toggle */}
        <button
          onClick={() => setLang(lang === 'en' ? 'ru' : 'en')}
          title={lang === 'en' ? 'Switch to Russian' : 'Switch to English'}
          className="flex items-center gap-1 px-2 py-1.5 rounded-lg text-theme-secondary hover:text-theme-primary hover:bg-theme-surface-2 transition-colors text-xs font-medium"
        >
          <Languages size={15} />
          {lang === 'en' ? 'RU' : 'EN'}
        </button>

        {/* Theme toggle */}
        <button
          onClick={toggleTheme}
          title={theme === 'dark' ? t('theme_light') : t('theme_dark')}
          className="p-2 rounded-lg text-theme-secondary hover:text-theme-primary hover:bg-theme-surface-2 transition-colors"
        >
          {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
        </button>

        {/* Notifications */}
        <div ref={notifRef} className="relative">
          <button
            onClick={() => setNotifOpen(!notifOpen)}
            title={t('notifications')}
            className="relative p-2 rounded-lg text-theme-secondary hover:text-theme-primary hover:bg-theme-surface-2 transition-colors"
          >
            <Bell size={18} />
            {unreadCount > 0 && (
              <span className="absolute top-1 right-1 w-2 h-2 bg-sky-500 rounded-full" />
            )}
          </button>

          {notifOpen && (
            <div className="absolute right-0 top-full mt-2 w-80 bg-theme-surface border border-theme rounded-xl shadow-2xl z-30 overflow-hidden">
              <div className="flex items-center justify-between px-4 py-3 border-b border-theme">
                <span className="text-sm font-medium text-theme-primary">{t('notifications')}</span>
                {unreadCount > 0 && (
                  <span className="text-xs bg-sky-600 text-white px-2 py-0.5 rounded-full">{t('notif_new', { n: unreadCount })}</span>
                )}
              </div>
              <div className="max-h-72 overflow-y-auto">
                {notifications.length === 0 ? (
                  <p className="px-4 py-6 text-sm text-theme-muted text-center">{t('notif_none')}</p>
                ) : (
                  notifications.map((notif) => (
                    <div
                      key={notif.id}
                      className={`flex items-start gap-3 px-4 py-3 border-b border-theme last:border-0 ${
                        !notif.read ? 'bg-sky-500/5' : ''
                      }`}
                    >
                      <div className={`w-2 h-2 mt-1.5 rounded-full flex-shrink-0 ${
                        notif.type === 'error' ? 'bg-red-500' :
                        notif.type === 'warning' ? 'bg-amber-500' :
                        notif.type === 'success' ? 'bg-emerald-500' : 'bg-sky-500'
                      }`} />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm text-theme-primary font-medium">{notif.title}</p>
                        <p className="text-xs text-theme-secondary mt-0.5 line-clamp-2">{notif.message}</p>
                      </div>
                      {!notif.read && (
                        <button
                          onClick={() => markRead.mutate(notif.id)}
                          className="p-1 text-theme-muted hover:text-emerald-500 transition-colors flex-shrink-0"
                        >
                          <Check size={13} />
                        </button>
                      )}
                    </div>
                  ))
                )}
              </div>
              <button
                onClick={() => setNotifOpen(false)}
                className="w-full px-4 py-2.5 text-sm text-theme-secondary hover:text-theme-primary hover:bg-theme-surface-2 transition-colors border-t border-theme"
              >
                {t('close')}
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
