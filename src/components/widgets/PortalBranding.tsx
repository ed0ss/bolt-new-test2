// 📁 src/components/widgets/PortalBranding.tsx

import React, { useState } from 'react';
import { Palette, Save } from 'lucide-react';
import { WidgetCard } from '../portal/WidgetCard';
import { useAuth } from '../../lib/auth';
import { useTheme } from '../../lib/theme';
import { supabase } from '../../lib/supabase';
import { ModalButton } from '../portal/Modal';
import { useI18n } from '../../lib/i18n';

export function PortalBranding() {
  const { tenantId } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { t } = useI18n();
  const [form, setForm] = useState({ name: '', logo_url: '' });
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');

  const handleSave = async () => {
    if (!tenantId) return;
    setSaving(true);
    setError('');
    try {
      const updates: Record<string, string> = {};
      if (form.name) updates.name = form.name;
      if (form.logo_url) updates.logo_url = form.logo_url;

      if (Object.keys(updates).length > 0) {
        const { error: updateErr } = await supabase.from('tenants').update(updates).eq('id', tenantId);
        if (updateErr) throw updateErr;
      }
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to save');
    } finally {
      setSaving(false);
    }
  };

  const inputClass = 'w-full bg-theme-surface-2 border border-theme rounded-lg px-3 py-2.5 text-sm text-theme-primary placeholder-[color:var(--text-muted)] outline-none focus:border-sky-500/60 transition-colors';

  return (
    <WidgetCard
      title={t('branding_title')}
      subtitle={t('branding_subtitle')}
      headerActions={
        <ModalButton onClick={handleSave} loading={saving} variant={saved ? 'secondary' : 'primary'}>
          <Save size={14} /> {saved ? t('saved') : t('save')}
        </ModalButton>
      }
    >
      <div className="space-y-6">
        {error && <div className="p-3 bg-red-500/10 border border-red-500/30 rounded-lg text-sm text-red-500">{error}</div>}

        <div className="grid grid-cols-2 gap-6">
          <div>
            <label className="block text-xs font-medium text-theme-secondary mb-1.5">{t('branding_org_name')}</label>
            <input
              className={inputClass}
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              placeholder={t('branding_org_placeholder')}
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-theme-secondary mb-1.5">{t('branding_logo_url')}</label>
            <input
              className={inputClass}
              value={form.logo_url}
              onChange={(e) => setForm((f) => ({ ...f, logo_url: e.target.value }))}
              placeholder={t('branding_logo_placeholder')}
            />
          </div>
        </div>

        {form.logo_url && (
          <div>
            <p className="text-xs font-medium text-theme-secondary mb-2">{t('branding_logo_preview')}</p>
            <div className="w-20 h-20 bg-theme-surface-2 rounded-xl flex items-center justify-center overflow-hidden border border-theme">
              <img src={form.logo_url} alt="Logo" className="w-full h-full object-contain" onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }} />
            </div>
          </div>
        )}

        <div className="bg-theme-surface-2 rounded-2xl p-5 border border-theme">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-8 h-8 bg-sky-500/10 rounded-xl flex items-center justify-center">
              <Palette size={16} className="text-sky-500" />
            </div>
            <p className="text-sm font-medium text-theme-primary">{t('branding_color_theme')}</p>
          </div>
          <div className="flex gap-3">
            <button
              onClick={() => theme === 'light' || toggleTheme()}
              className={`flex-1 rounded-xl p-4 border-2 transition-all ${theme === 'dark' ? 'border-sky-500 shadow-sm shadow-sky-500/20' : 'border-theme'}`}
              style={{ background: '#020617' }}
            >
              <div className="w-8 h-8 bg-sky-600 rounded-lg mb-3" />
              <div className="space-y-1.5">
                <div className="h-2 bg-slate-700 rounded w-3/4" />
                <div className="h-2 bg-slate-800 rounded w-1/2" />
              </div>
              <p className="text-xs text-slate-400 mt-3">{t('branding_dark')}</p>
            </button>
            <button
              onClick={() => theme === 'dark' || toggleTheme()}
              className={`flex-1 rounded-xl p-4 border-2 transition-all ${theme === 'light' ? 'border-sky-500 shadow-sm shadow-sky-500/20' : 'border-theme'}`}
              style={{ background: '#f1f5f9' }}
            >
              <div className="w-8 h-8 bg-sky-600 rounded-lg mb-3" />
              <div className="space-y-1.5">
                <div className="h-2 bg-slate-300 rounded w-3/4" />
                <div className="h-2 bg-slate-200 rounded w-1/2" />
              </div>
              <p className="text-xs text-slate-500 mt-3">{t('branding_light')}</p>
            </button>
          </div>
        </div>
      </div>
    </WidgetCard>
  );
}
