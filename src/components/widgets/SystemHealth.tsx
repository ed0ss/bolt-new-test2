// 📁 src/components/widgets/SystemHealth.tsx

import React from 'react';
import { Server, CheckCircle } from 'lucide-react';
import { WidgetCard } from '../portal/WidgetCard';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '../../lib/supabase';
import { useI18n } from '../../lib/i18n';

export function SystemHealth() {
  const { data, isLoading } = useQuery({
    queryKey: ['system-health'],
    queryFn: async () => {
      const start = Date.now();
      const { count: tickets } = await supabase.from('tickets').select('*', { count: 'exact', head: true });
      const { count: tenants } = await supabase.from('tenants').select('*', { count: 'exact', head: true });
      const { count: profiles } = await supabase.from('profiles').select('*', { count: 'exact', head: true });
      const latency = Date.now() - start;
      return { tickets, tenants, profiles, latency };
    },
    refetchInterval: 60_000,
  });

  const { t } = useI18n();

  const services = [
    { name: t('health_db'), status: t('health_db_status'), detail: t('health_db_latency', { n: data?.latency ?? '—' }) },
    { name: t('health_auth'), status: t('health_auth_status'), detail: t('health_auth_desc') },
    { name: t('health_storage'), status: t('health_storage_status'), detail: t('health_storage_desc') },
    { name: t('health_realtime'), status: t('health_realtime_status'), detail: t('health_realtime_desc') },
  ];

  return (
    <WidgetCard title={t('health_title')} subtitle={t('health_subtitle')} loading={isLoading}>
      <div className="space-y-6">
        <div className="grid grid-cols-3 gap-4">
          {[
            { label: t('health_total_tenants'), value: data?.tenants ?? 0 },
            { label: t('health_total_users'), value: data?.profiles ?? 0 },
            { label: t('health_total_tickets'), value: data?.tickets ?? 0 },
          ].map((item) => (
            <div key={item.label} className="bg-theme-surface-2 rounded-xl p-4 text-center">
              <p className="text-2xl font-bold text-theme-primary">{item.value}</p>
              <p className="text-xs text-theme-secondary mt-1">{item.label}</p>
            </div>
          ))}
        </div>

        <div>
          <p className="text-xs font-medium text-theme-secondary mb-3 uppercase tracking-wide">{t('health_services')}</p>
          <div className="space-y-2">
            {services.map((service) => (
              <div key={service.name} className="flex items-center justify-between p-3 bg-theme-surface-2 rounded-xl">
                <div className="flex items-center gap-3">
                  <div className="w-7 h-7 bg-theme-surface-3 rounded-lg flex items-center justify-center">
                    <Server size={13} className="text-theme-secondary" />
                  </div>
                  <div>
                    <p className="text-sm text-theme-primary">{service.name}</p>
                    <p className="text-xs text-theme-muted">{service.detail}</p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  <span className="text-xs text-emerald-500 capitalize">{service.status}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs text-theme-secondary bg-emerald-500/5 border border-emerald-500/20 rounded-xl p-3">
          <CheckCircle size={13} className="text-emerald-500 flex-shrink-0" />
          <span>{t('health_all_ok', { n: data?.latency ?? '—' })}</span>
        </div>
      </div>
    </WidgetCard>
  );
}
