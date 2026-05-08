// 📁 src/components/widgets/ContactDirectory.tsx

import React from 'react';
import { Users } from 'lucide-react';
import { WidgetCard, EmptyState } from '../portal/WidgetCard';
import { useAuth } from '../../lib/auth';
import { useI18n } from '../../lib/i18n';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '../../lib/supabase';

export function ContactDirectory() {
  const { customerCompanyId } = useAuth();
  const { t } = useI18n();

  const { data: contacts = [], isLoading, error } = useQuery({
    queryKey: ['contacts', customerCompanyId],
    queryFn: async () => {
      if (!customerCompanyId) return [];
      const { data, error } = await supabase
        .from('profiles')
        .select('id, full_name, email, role, created_at')
        .eq('customer_company_id', customerCompanyId)
        .order('full_name');
      if (error) throw error;
      return data ?? [];
    },
    enabled: !!customerCompanyId,
  });

  const roleLabels: Record<string, string> = {
    customer_admin: t('role_admin'),
    customer_user: t('role_employee'),
  };

  return (
    <WidgetCard
      title={t('contacts_title')}
      subtitle={t('contacts_count', { n: contacts.length })}
      loading={isLoading}
      error={error?.message}
      noPadding
    >
      {contacts.length === 0 ? (
        <EmptyState icon={Users} title={t('contacts_empty')} description={t('contacts_empty_desc')} />
      ) : (
        <div className="divide-y divide-theme">
          {contacts.map((contact) => (
            <div key={contact.id} className="flex items-center gap-4 px-5 py-4">
              <div className="w-9 h-9 bg-sky-500/10 rounded-full flex items-center justify-center text-sky-500 font-bold text-sm flex-shrink-0">
                {contact.full_name?.[0]?.toUpperCase() ?? '?'}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-theme-primary truncate">{contact.full_name ?? 'Unknown'}</p>
                <p className="text-xs text-theme-secondary truncate">{contact.email}</p>
              </div>
              <span className={`text-xs px-2 py-0.5 rounded-lg ${contact.role === 'customer_admin' ? 'bg-sky-500/10 text-sky-500' : 'bg-theme-surface-2 text-theme-secondary'}`}>
                {roleLabels[contact.role] ?? contact.role}
              </span>
            </div>
          ))}
        </div>
      )}
    </WidgetCard>
  );
}
