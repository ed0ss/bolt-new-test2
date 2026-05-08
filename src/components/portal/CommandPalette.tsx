import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Search, Ticket, Building2, Users, LayoutDashboard, X } from 'lucide-react';
import { usePortalNav } from '../../hooks/usePortalNav';
import { useI18n } from '../../lib/i18n';
import type { PortalView } from '../../types';

interface CommandItem {
  id: string;
  label: string;
  description?: string;
  icon: React.ElementType;
  action: () => void;
  category: string;
}

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
}

export function CommandPalette({ open, onClose }: CommandPaletteProps) {
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const { navigate } = usePortalNav();
  const { t } = useI18n();

  const navTo = useCallback((view: PortalView) => { navigate(view); onClose(); }, [navigate, onClose]);

  const allItems: CommandItem[] = [
    { id: 'dashboard', label: t('nav_dashboard'), icon: LayoutDashboard, action: () => navTo('dashboard'), category: t('cmd_navigation') },
    { id: 'tickets', label: t('nav_tickets'), description: t('cmd_tickets_desc'), icon: Ticket, action: () => navTo('tickets'), category: t('cmd_navigation') },
    { id: 'clients', label: t('nav_clients'), description: t('cmd_clients_desc'), icon: Building2, action: () => navTo('clients'), category: t('cmd_navigation') },
    { id: 'team', label: t('nav_team'), description: t('cmd_team_desc'), icon: Users, action: () => navTo('team'), category: t('cmd_navigation') },
  ];

  const filtered = query.trim()
    ? allItems.filter(
        (item) =>
          item.label.toLowerCase().includes(query.toLowerCase()) ||
          item.description?.toLowerCase().includes(query.toLowerCase())
      )
    : allItems;

  useEffect(() => { setSelected(0); }, [query]);

  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 50);
      setQuery('');
    }
  }, [open]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelected((s) => Math.min(s + 1, filtered.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelected((s) => Math.max(s - 1, 0));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      filtered[selected]?.action();
    }
  };

  if (!open) return null;

  const grouped = filtered.reduce<Record<string, CommandItem[]>>((acc, item) => {
    (acc[item.category] ??= []).push(item);
    return acc;
  }, {});

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-24 px-4">
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={onClose} />
      <div
        className="relative w-full max-w-xl bg-theme-surface border border-theme rounded-2xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200"
        onKeyDown={handleKeyDown}
      >
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-theme">
          <Search size={18} className="text-theme-muted flex-shrink-0" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('cmd_placeholder')}
            className="flex-1 bg-transparent text-theme-primary placeholder-[color:var(--text-muted)] text-sm outline-none"
          />
          {query && (
            <button onClick={() => setQuery('')} className="text-theme-muted hover:text-theme-secondary">
              <X size={16} />
            </button>
          )}
          <kbd className="px-1.5 py-0.5 text-xs text-theme-muted bg-theme-surface-2 rounded border border-theme">ESC</kbd>
        </div>

        <div className="max-h-80 overflow-y-auto py-2">
          {filtered.length === 0 ? (
            <p className="px-4 py-6 text-sm text-theme-muted text-center">{t('cmd_no_results', { query })}</p>
          ) : (
            Object.entries(grouped).map(([category, items]) => (
              <div key={category}>
                <p className="px-4 py-1.5 text-xs font-medium text-theme-muted uppercase tracking-wider">{category}</p>
                {items.map((item) => {
                  const isSelected = filtered.indexOf(item) === selected;
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.id}
                      onClick={item.action}
                      className={`w-full flex items-center gap-3 px-4 py-2.5 text-left transition-colors ${
                        isSelected ? 'bg-sky-500/15 text-theme-primary' : 'text-theme-secondary hover:bg-theme-surface-2'
                      }`}
                    >
                      <div className={`w-7 h-7 rounded-lg flex items-center justify-center ${isSelected ? 'bg-sky-600 text-white' : 'bg-theme-surface-2 text-theme-secondary'}`}>
                        <Icon size={14} />
                      </div>
                      <div>
                        <p className="text-sm font-medium text-theme-primary">{item.label}</p>
                        {item.description && <p className="text-xs text-theme-muted">{item.description}</p>}
                      </div>
                    </button>
                  );
                })}
              </div>
            ))
          )}
        </div>
        <div className="px-4 py-2.5 border-t border-theme flex items-center gap-4 text-xs text-theme-muted">
          <span><kbd className="px-1 py-0.5 bg-theme-surface-2 border border-theme rounded text-xs">↑↓</kbd> {t('cmd_navigate')}</span>
          <span><kbd className="px-1 py-0.5 bg-theme-surface-2 border border-theme rounded text-xs">↵</kbd> {t('cmd_select')}</span>
        </div>
      </div>
    </div>
  );
}
