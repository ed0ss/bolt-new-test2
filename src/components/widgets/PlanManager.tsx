// 📁 src/components/widgets/PlanManager.tsx

import React from 'react';
import { Package, CheckCircle } from 'lucide-react';
import { WidgetCard } from '../portal/WidgetCard';
import { usePlans } from '../../hooks/useTenants';
import { useI18n } from '../../lib/i18n';

export function PlanManager() {
  const { data: plans = [], isLoading, error, refetch } = usePlans();
  const { t } = useI18n();

  return (
    <WidgetCard
      title={t('plans_title')}
      subtitle={t('plans_subtitle')}
      loading={isLoading}
      error={error?.message}
      onRetry={() => refetch()}
    >
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {plans.map((plan) => {
          const features = Object.entries(plan.features ?? {}).filter(([, v]) => v);
          return (
            <div key={plan.id} className="bg-theme-surface-2 border border-theme rounded-2xl p-5">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-9 h-9 bg-sky-500/10 rounded-xl flex items-center justify-center">
                  <Package size={18} className="text-sky-500" />
                </div>
                <div>
                  <h4 className="text-sm font-semibold text-theme-primary">{plan.name}</h4>
                  <p className="text-xs text-theme-secondary">{plan.description}</p>
                </div>
              </div>

              <div className="mb-4">
                <span className="text-3xl font-bold text-theme-primary">${plan.price_monthly}</span>
                <span className="text-sm text-theme-secondary">/mo</span>
              </div>

              <div className="space-y-2">
                <div className="flex justify-between text-xs">
                  <span className="text-theme-secondary">{t('plans_agents')}</span>
                  <span className="text-theme-primary font-medium">{plan.max_agents === -1 ? t('unlimited') : plan.max_agents}</span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-theme-secondary">{t('plans_clients')}</span>
                  <span className="text-theme-primary font-medium">{plan.max_customers === -1 ? t('unlimited') : plan.max_customers}</span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-theme-secondary">{t('plans_users')}</span>
                  <span className="text-theme-primary font-medium">{plan.max_users === -1 ? t('unlimited') : plan.max_users}</span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-theme-secondary">{t('plans_tickets')}</span>
                  <span className="text-theme-primary font-medium">{plan.max_tickets_month === -1 ? t('unlimited') : plan.max_tickets_month}</span>
                </div>
              </div>

              {features.length > 0 && (
                <div className="mt-4 pt-4 border-t border-theme space-y-1.5">
                  {features.map(([key]) => (
                    <div key={key} className="flex items-center gap-2 text-xs text-emerald-500">
                      <CheckCircle size={11} />
                      <span className="capitalize">{key.replace(/_/g, ' ')}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </WidgetCard>
  );
}
