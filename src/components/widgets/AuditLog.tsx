// 📁 src/components/widgets/AuditLog.tsx

import React from 'react';
import { ScrollText } from 'lucide-react';
import { WidgetCard, EmptyState } from '../portal/WidgetCard';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '../../lib/supabase';
import { useI18n } from '../../lib/i18n';

export function AuditLog() {
  const { data: logs = [], isLoading, error, refetch } = useQuery({
    queryKey: ['audit-logs'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('audit_logs')
        .select('*, actor:profiles(full_name, email)')
        .order('created_at', { ascending: false })
        .limit(50);
      if (error) throw error;
      return data ?? [];
    },
    staleTime: 30_000,
  });

  const actionColors: Record<string, string> = {
    create: 'text-emerald-500 bg-emerald-500/10',
    update: 'text-sky-500 bg-sky-500/10',
    delete: 'text-red-500 bg-red-500/10',
    login:  'text-amber-500 bg-amber-500/10',
  };

  const getActionColor = (action: string) => {
    const key = Object.keys(actionColors).find((k) => action.toLowerCase().includes(k));
    return key ? actionColors[key] : 'text-theme-secondary bg-theme-surface-2';
  };

  const { t } = useI18n();

  return (
    <WidgetCard
      title={t('audit_title')}
      subtitle={t('audit_subtitle')}
      loading={isLoading}
      error={error?.message}
      onRetry={() => refetch()}
      noPadding
    >
      {logs.length === 0 ? (
        <EmptyState icon={ScrollText} title={t('audit_empty')} description={t('audit_empty_desc')} />
      ) : (
        <div className="divide-y divide-theme">
          <div className="grid grid-cols-[140px_1fr_140px_120px] gap-4 px-5 py-2.5 text-xs font-medium text-theme-muted uppercase tracking-wide">
            <span>{t('audit_col_actor')}</span>
            <span>{t('audit_col_action')}</span>
            <span>{t('audit_col_resource')}</span>
            <span>{t('audit_col_time')}</span>
          </div>
          {logs.map((log) => (
            <div key={log.id} className="grid grid-cols-[140px_1fr_140px_120px] gap-4 px-5 py-3 hover:bg-theme-surface-2 transition-colors items-center">
              <span className="text-sm text-theme-primary truncate">{(log as any).actor?.full_name ?? t('audit_system')}</span>
              <span className={`text-xs px-2 py-0.5 rounded-lg w-fit ${getActionColor(log.action)}`}>{log.action}</span>
              <span className="text-xs text-theme-secondary truncate">{log.resource_type}/{log.resource_id.slice(0, 8)}</span>
              <span className="text-xs text-theme-muted">{new Date(log.created_at).toLocaleString()}</span>
            </div>
          ))}
        </div>
      )}
    </WidgetCard>
  );
}
