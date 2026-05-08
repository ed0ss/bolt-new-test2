// 📁 src/components/widgets/CompanyProfile.tsx

import React from 'react';
import { Building2, Mail, Phone, Globe } from 'lucide-react';
import { WidgetCard } from '../portal/WidgetCard';
import { useAuth } from '../../lib/auth';
import { useClient } from '../../hooks/useClients';
import { useI18n } from '../../lib/i18n';

export function CompanyProfile() {
  const { customerCompanyId } = useAuth();
  const { data: company, isLoading, error } = useClient(customerCompanyId);
  const { t } = useI18n();

  return (
    <WidgetCard
      title={t('company_profile_title')}
      subtitle={t('company_profile_subtitle')}
      loading={isLoading}
      error={error?.message}
    >
      {!company ? (
        <p className="text-theme-secondary text-sm text-center py-8">{t('company_not_found')}</p>
      ) : (
        <div className="space-y-6">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 bg-theme-surface-2 rounded-2xl flex items-center justify-center overflow-hidden border border-theme">
              {company.logo_url ? (
                <img src={company.logo_url} alt={company.name} className="w-full h-full object-contain" />
              ) : (
                <Building2 size={28} className="text-theme-secondary" />
              )}
            </div>
            <div>
              <h3 className="text-xl font-bold text-theme-primary">{company.name}</h3>
              <span className={`text-xs px-2 py-0.5 rounded-full ${company.status === 'active' ? 'bg-emerald-500/10 text-emerald-500' : 'bg-theme-surface-2 text-theme-secondary'}`}>
                {company.status}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            {[
              { icon: Globe, label: t('company_domain'), value: company.domain },
              { icon: Mail, label: t('company_contact_email'), value: company.contact_email },
              { icon: Phone, label: t('company_phone'), value: company.contact_phone },
            ]
              .filter((item) => item.value)
              .map((item) => (
                <div key={item.label} className="bg-theme-surface-2 rounded-xl p-4 border border-theme">
                  <div className="flex items-center gap-2 mb-1">
                    <item.icon size={14} className="text-theme-secondary" />
                    <span className="text-xs text-theme-secondary">{item.label}</span>
                  </div>
                  <p className="text-sm text-theme-primary">{item.value}</p>
                </div>
              ))}
          </div>

          <div>
            <p className="text-xs text-theme-muted">{t('company_since', { date: new Date(company.created_at).toLocaleDateString() })}</p>
          </div>
        </div>
      )}
    </WidgetCard>
  );
}
