// 📁 src/components/widgets/SubscriptionStatus.tsx

import React from 'react';
import { CreditCard, CheckCircle, Zap } from 'lucide-react';
import { WidgetCard } from '../portal/WidgetCard';
import { usePlans } from '../../hooks/useTenants';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../lib/auth';
import { useI18n } from '../../lib/i18n';

export function SubscriptionStatus() {
  const { tenantId } = useAuth();
  const { data: plans = [] } = usePlans();

  const { data: tenant, isLoading } = useQuery({
    queryKey: ['tenant', tenantId],
    queryFn: async () => {
      if (!tenantId) return null;
      const { data, error } = await supabase.from('tenants').select('*, plan:plans(*)').eq('id', tenantId).maybeSingle();
      if (error) throw error;
      return data;
    },
    enabled: !!tenantId,
  });

  const { t } = useI18n();

  return (
    <WidgetCard title={t('subscription_title')} subtitle={t('subscription_subtitle')} loading={isLoading}>
      {!tenant ? (
        <p className="text-theme-secondary text-sm">{t('subscription_no_tenant')}</p>
      ) : (
        <div className="space-y-6">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-sky-500/10 rounded-2xl flex items-center justify-center">
              <Zap size={22} className="text-sky-500" />
            </div>
            <div>
              <p className="text-lg font-bold text-theme-primary">{(tenant as any).plan?.name ?? t('subscription_no_plan')}</p>
              <p className="text-sm text-theme-secondary">${(tenant as any).plan?.price_monthly ?? 0}{t('per_month')}</p>
            </div>
            <span className={`ml-auto px-3 py-1 rounded-full text-xs font-medium ${
              tenant.status === 'active' ? 'bg-emerald-500/10 text-emerald-500' :
              tenant.status === 'trial' ? 'bg-amber-500/10 text-amber-500' :
              'bg-red-500/10 text-red-500'
            }`}>
              {tenant.status}
            </span>
          </div>

          {(tenant as any).plan && (
            <div className="grid grid-cols-3 gap-4">
              {[
                { label: t('subscription_max_agents'), value: (tenant as any).plan.max_agents === -1 ? '∞' : (tenant as any).plan.max_agents },
                { label: t('subscription_customers'), value: (tenant as any).plan.max_customers === -1 ? '∞' : (tenant as any).plan.max_customers },
                { label: t('subscription_tickets'), value: (tenant as any).plan.max_tickets_month === -1 ? '∞' : (tenant as any).plan.max_tickets_month },
              ].map((item) => (
                <div key={item.label} className="bg-theme-surface-2 rounded-xl p-3 text-center">
                  <p className="text-lg font-bold text-theme-primary">{item.value}</p>
                  <p className="text-xs text-theme-secondary mt-0.5">{item.label}</p>
                </div>
              ))}
            </div>
          )}

          <div>
            <p className="text-xs font-medium text-theme-secondary mb-3">{t('subscription_all_plans')}</p>
            <div className="space-y-2">
              {plans.map((plan) => (
                <div
                  key={plan.id}
                  className={`flex items-center justify-between px-3 py-2.5 rounded-xl border transition-colors ${
                    (tenant as any).plan?.id === plan.id
                      ? 'border-sky-500/40 bg-sky-500/5'
                      : 'border-theme bg-theme-surface-2'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    {(tenant as any).plan?.id === plan.id && <CheckCircle size={13} className="text-sky-500" />}
                    <span className="text-sm text-theme-primary">{plan.name}</span>
                  </div>
                  <span className="text-sm font-medium text-theme-secondary">${plan.price_monthly}/mo</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </WidgetCard>
  );
}
