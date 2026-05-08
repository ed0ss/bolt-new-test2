import React, { useState } from 'react';
import {
  Ticket, Shield, Zap, Users, BarChart2, Globe,
  CheckCircle, ArrowRight, Puzzle, MessageSquarePlus
} from 'lucide-react';
import { useAuth } from '../lib/auth';
import { useNavigate } from 'react-router-dom';
import { useI18n } from '../lib/i18n';

type AuthMode = 'signin' | 'signup';

const PLANS = [
  { name: 'Free', price: 0, features: ['1 agent', '3 clients', '3 users', '30 tickets/mo', 'Community support'], popular: false },
  { name: 'Starter', price: 29, features: ['3 agents', '10 clients', '150 users', '200 tickets/mo', 'Email support'], popular: false },
  { name: 'Professional', price: 79, features: ['10 agents', '50 clients', '500 users', 'Unlimited tickets', 'Priority support', 'Custom branding'], popular: true },
  { name: 'Enterprise', price: 199, features: ['Unlimited agents', 'Unlimited clients', 'Unlimited users', 'Unlimited tickets', '24/7 support', 'API access', 'Custom SLA'], popular: false },
];

interface AuthModalProps {
  mode: AuthMode;
  initialPlan: string;
  onClose: () => void;
}

function AuthModal({ mode, initialPlan, onClose }: AuthModalProps) {
  const { signIn, signUp } = useAuth();
  const navigate = useNavigate();
  const { t } = useI18n();
  const [isSignIn, setIsSignIn] = useState(mode === 'signin');
  const [form, setForm] = useState({
    email: '',
    password: '',
    full_name: '',
    company_name: '',
    plan_name: initialPlan,
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    if (isSignIn) {
      const { error } = await signIn(form.email, form.password);
      if (error) { setError(error); setLoading(false); return; }
    } else {
      if (!form.full_name.trim()) { setError('Full name is required'); setLoading(false); return; }
      if (!form.company_name.trim()) { setError('Company name is required'); setLoading(false); return; }
      const { error } = await (signUp as any)(form.email, form.password, {
        full_name: form.full_name,
        role: 'agency_admin',
        company_name: form.company_name,
        plan_name: form.plan_name,
      });
      if (error) { setError(error); setLoading(false); return; }
    }

    navigate('/portal');
    onClose();
    setLoading(false);
  };

  const selectedPlan = PLANS.find((p) => p.name === form.plan_name);
  const inputClass = 'w-full bg-theme-surface-2 border border-theme rounded-xl px-4 py-3 text-sm text-theme-primary placeholder-[color:var(--text-muted)] outline-none focus:border-sky-500/60 transition-colors';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-md bg-theme-surface border border-theme rounded-2xl shadow-2xl overflow-hidden">
        <div className="p-8">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-9 h-9 bg-sky-600 rounded-xl flex items-center justify-center">
              <Ticket size={18} className="text-white" />
            </div>
            <h2 className="text-xl font-bold text-theme-primary">{t('brand')}</h2>
          </div>

          <div className="flex gap-1 bg-theme-surface-2 rounded-xl p-1 mb-6">
            {(['signin', 'signup'] as const).map((m) => (
              <button
                key={m}
                onClick={() => setIsSignIn(m === 'signin')}
                className={`flex-1 py-2 rounded-lg text-sm font-medium transition-colors ${(m === 'signin') === isSignIn ? 'bg-theme-surface-3 text-theme-primary' : 'text-theme-secondary hover:text-theme-primary'}`}
              >
                {m === 'signin' ? t('auth_sign_in') : t('auth_sign_up')}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="p-3 bg-red-500/10 border border-red-500/30 rounded-xl text-sm text-red-400">{error}</div>
            )}

            {!isSignIn && (
              <div>
                <label className="block text-xs font-medium text-theme-secondary mb-1.5">{t('auth_full_name')}</label>
                <input className={inputClass} value={form.full_name} onChange={(e) => setForm((f) => ({ ...f, full_name: e.target.value }))} placeholder={t('auth_full_name_placeholder')} />
              </div>
            )}

            {!isSignIn && (
              <div>
                <label className="block text-xs font-medium text-theme-secondary mb-1.5">{t('auth_company')}</label>
                <input className={inputClass} value={form.company_name} onChange={(e) => setForm((f) => ({ ...f, company_name: e.target.value }))} placeholder={t('auth_company_placeholder')} />
              </div>
            )}

            {!isSignIn && (
              <div>
                <label className="block text-xs font-medium text-theme-secondary mb-2">{t('auth_plan')}</label>
                <div className="grid grid-cols-2 gap-2">
                  {PLANS.map((p) => (
                    <button
                      key={p.name}
                      type="button"
                      onClick={() => setForm((f) => ({ ...f, plan_name: p.name }))}
                      className={`px-3 py-2.5 rounded-xl border text-left transition-all ${
                        form.plan_name === p.name
                          ? 'border-sky-500 bg-sky-500/10 ring-1 ring-sky-500/30'
                          : 'border-theme bg-theme-surface-2 hover:border-sky-500/40'
                      }`}
                    >
                      <span className={`block text-xs font-semibold ${form.plan_name === p.name ? 'text-sky-400' : 'text-theme-primary'}`}>{p.name}</span>
                      <span className="block text-[11px] text-theme-muted mt-0.5">{p.price === 0 ? 'Free' : `$${p.price}/mo`}</span>
                    </button>
                  ))}
                </div>
                {selectedPlan && (
                  <div className="mt-2 p-2.5 bg-theme-surface-2 rounded-xl border border-theme">
                    <p className="text-[11px] text-theme-secondary leading-relaxed">
                      {selectedPlan.features.join(' · ')}
                    </p>
                  </div>
                )}
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-theme-secondary mb-1.5">{t('auth_email')}</label>
              <input className={inputClass} type="email" value={form.email} onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))} placeholder={t('auth_email_placeholder')} required />
            </div>

            <div>
              <label className="block text-xs font-medium text-theme-secondary mb-1.5">{t('auth_password')}</label>
              <input className={inputClass} type="password" value={form.password} onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))} placeholder="••••••••" required />
            </div>

            {!isSignIn && (
              <p className="text-xs text-theme-muted">{t('auth_signup_note')}</p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 bg-sky-600 hover:bg-sky-500 disabled:opacity-50 text-white font-semibold rounded-xl transition-colors flex items-center justify-center gap-2"
            >
              {loading && <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />}
              {isSignIn ? t('auth_sign_in') : t('auth_create_account', { plan: form.plan_name })}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

export function Landing() {
  const [authMode, setAuthMode] = useState<AuthMode | null>(null);
  const [selectedPlan, setSelectedPlan] = useState('Free');
  const { user } = useAuth();
  const navigate = useNavigate();
  const { t } = useI18n();

  const FEATURES = [
    { icon: Ticket, title: t('feature_tickets_title'), desc: t('feature_tickets_desc') },
    { icon: Shield, title: t('feature_security_title'), desc: t('feature_security_desc') },
    { icon: Zap, title: t('feature_realtime_title'), desc: t('feature_realtime_desc') },
    { icon: Users, title: t('feature_rbac_title'), desc: t('feature_rbac_desc') },
    { icon: BarChart2, title: t('feature_analytics_title'), desc: t('feature_analytics_desc') },
    { icon: Globe, title: t('feature_branding_title'), desc: t('feature_branding_desc') },
  ];

  if (user) {
    navigate('/portal');
    return null;
  }

  const openSignup = (planName = 'Free') => {
    setSelectedPlan(planName);
    setAuthMode('signup');
  };

  return (
    <div className="min-h-screen bg-theme-base text-theme-primary">
      {/* Nav */}
      <nav className="fixed top-0 left-0 right-0 z-40 border-b border-theme bg-theme-base/80 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-sky-600 rounded-xl flex items-center justify-center">
              <Ticket size={16} className="text-white" />
            </div>
            <span className="font-bold text-theme-primary">{t('brand')}</span>
          </div>
          <div className="flex items-center gap-4">
            <button onClick={() => setAuthMode('signin')} className="text-sm text-theme-secondary hover:text-theme-primary transition-colors">{t('nav_sign_in')}</button>
            <button
              onClick={() => openSignup('Free')}
              className="px-4 py-2 bg-sky-600 hover:bg-sky-500 text-white text-sm font-medium rounded-xl transition-colors"
            >
              {t('nav_get_started')}
            </button>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="pt-40 pb-24 px-6">
        <div className="max-w-4xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-sky-500/10 border border-sky-500/20 rounded-full text-sky-500 text-sm mb-8">
            <Zap size={13} />
            {t('hero_badge')}
          </div>
          <h1 className="text-5xl lg:text-7xl font-black text-theme-primary leading-tight mb-6">
            {t('hero_title_1')}<br />
            <span className="bg-gradient-to-r from-sky-500 to-cyan-500 bg-clip-text text-transparent">
              {t('hero_title_2')}
            </span>
          </h1>
          <p className="text-xl text-theme-secondary mb-10 max-w-2xl mx-auto leading-relaxed">
            {t('hero_desc')}
          </p>
          <div className="flex items-center justify-center gap-4 flex-wrap">
            <button
              onClick={() => openSignup('Free')}
              className="flex items-center gap-2 px-8 py-4 bg-sky-600 hover:bg-sky-500 text-white font-semibold rounded-2xl transition-all hover:scale-[1.02] text-base"
            >
              {t('hero_cta')} <ArrowRight size={18} />
            </button>
            <button
              onClick={() => setAuthMode('signin')}
              className="flex items-center gap-2 px-8 py-4 bg-theme-surface-2 hover:bg-theme-surface-3 border border-theme text-theme-primary font-semibold rounded-2xl transition-all text-base"
            >
              {t('nav_sign_in')}
            </button>
          </div>
        </div>
      </section>

      {/* Portal preview */}
      <section className="pb-24 px-6">
        <div className="max-w-6xl mx-auto">
          <div className="relative bg-theme-surface border border-theme rounded-3xl overflow-hidden shadow-2xl shadow-black/20">
            <div className="flex items-center gap-2 px-4 py-3 border-b border-theme bg-theme-surface-2">
              <div className="w-3 h-3 rounded-full bg-red-500/60" />
              <div className="w-3 h-3 rounded-full bg-amber-500/60" />
              <div className="w-3 h-3 rounded-full bg-emerald-500/60" />
              <div className="flex-1 mx-4 h-6 bg-theme-surface-3 rounded-lg flex items-center justify-center">
                <span className="text-xs text-theme-muted">app.supportdesk.io/portal</span>
              </div>
            </div>
            <div className="flex h-80">
              <div className="w-48 bg-theme-surface-2 border-r border-theme p-4 space-y-2">
                {[t('nav_dashboard'), t('nav_tickets'), t('nav_clients'), t('nav_team')].map((item, i) => (
                  <div key={item} className={`flex items-center gap-2 px-3 py-2 rounded-xl text-sm ${i === 0 ? 'bg-sky-500/15 text-sky-500' : 'text-theme-muted'}`}>
                    <div className={`w-1.5 h-1.5 rounded-full ${i === 0 ? 'bg-sky-500' : 'bg-theme-surface-3'}`} />
                    {item}
                  </div>
                ))}
              </div>
              <div className="flex-1 p-6 space-y-4">
                <div className="grid grid-cols-4 gap-3">
                  {[
                    { label: t('dash_open_tickets'), val: '24' },
                    { label: t('dash_resolved'), val: '156' },
                    { label: t('dash_critical'), val: '3' },
                    { label: t('nav_clients'), val: '12' },
                  ].map((stat) => (
                    <div key={stat.label} className="bg-theme-surface-2 border border-theme rounded-xl p-3">
                      <p className="text-xs text-theme-secondary mb-1">{stat.label}</p>
                      <p className="text-2xl font-bold text-theme-primary">{stat.val}</p>
                    </div>
                  ))}
                </div>
                <div className="grid grid-cols-3 gap-3 h-36">
                  <div className="col-span-2 bg-theme-surface-2 border border-theme rounded-xl p-4">
                    <div className="h-3 bg-theme-surface-3 rounded w-24 mb-3 animate-pulse" />
                    <div className="space-y-2">
                      {[...Array(3)].map((_, i) => (
                        <div key={i} className="flex items-center gap-2">
                          <div className="w-1.5 h-1.5 rounded-full bg-sky-500" />
                          <div className="h-2 bg-theme-surface-3 rounded animate-pulse" style={{ width: `${60 - i * 10}%` }} />
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="bg-theme-surface-2 border border-theme rounded-xl p-4">
                    <div className="h-3 bg-theme-surface-3 rounded w-16 mb-3 animate-pulse" />
                    <div className="space-y-1.5">
                      {[...Array(4)].map((_, i) => (
                        <div key={i} className="h-2 bg-theme-surface-3 rounded animate-pulse" style={{ width: `${80 - i * 15}%` }} />
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="py-24 px-6 border-t border-theme">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-theme-primary mb-4">{t('features_title')}</h2>
            <p className="text-theme-secondary text-lg">{t('features_subtitle')}</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {FEATURES.map((feature) => (
              <div key={feature.title} className="bg-theme-surface border border-theme rounded-2xl p-6 hover:border-theme-strong transition-colors">
                <div className="w-10 h-10 bg-sky-500/10 rounded-xl flex items-center justify-center mb-4">
                  <feature.icon size={20} className="text-sky-500" />
                </div>
                <h3 className="text-base font-semibold text-theme-primary mb-2">{feature.title}</h3>
                <p className="text-sm text-theme-secondary leading-relaxed">{feature.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section className="py-24 px-6 border-t border-theme">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-theme-primary mb-4">{t('pricing_title')}</h2>
            <p className="text-theme-secondary text-lg">{t('pricing_subtitle')}</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {PLANS.map((plan) => (
              <div
                key={plan.name}
                className={`relative bg-theme-surface rounded-2xl p-7 border ${plan.popular ? 'border-sky-500/50 shadow-xl shadow-sky-500/10' : 'border-theme'}`}
              >
                {plan.popular && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                    <span className="px-3 py-1 bg-sky-600 text-white text-xs font-semibold rounded-full">{t('pricing_popular')}</span>
                  </div>
                )}
                <h3 className="text-lg font-bold text-theme-primary mb-2">{plan.name}</h3>
                <div className="mb-6">
                  {plan.price === 0 ? (
                    <span className="text-4xl font-black text-emerald-500">Free</span>
                  ) : (
                    <>
                      <span className="text-4xl font-black text-theme-primary">${plan.price}</span>
                      <span className="text-theme-secondary text-sm">{t('per_month')}</span>
                    </>
                  )}
                </div>
                <ul className="space-y-3 mb-8">
                  {plan.features.map((f) => (
                    <li key={f} className="flex items-center gap-2.5 text-sm text-theme-secondary">
                      <CheckCircle size={15} className="text-emerald-500 flex-shrink-0" />
                      {f}
                    </li>
                  ))}
                </ul>
                <button
                  onClick={() => openSignup(plan.name)}
                  className={`w-full py-3 rounded-xl text-sm font-semibold transition-colors ${
                    plan.popular
                      ? 'bg-sky-600 hover:bg-sky-500 text-white'
                      : 'bg-theme-surface-2 hover:bg-theme-surface-3 border border-theme text-theme-primary'
                  }`}
                >
                  {t('pricing_cta')}
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-24 px-6">
        <div className="max-w-4xl mx-auto">
          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-sky-600 to-cyan-500 p-12 text-center shadow-2xl shadow-sky-500/20">
            <div className="absolute -top-16 -right-16 w-64 h-64 bg-white/10 rounded-full blur-3xl pointer-events-none" />
            <div className="absolute -bottom-16 -left-16 w-64 h-64 bg-white/10 rounded-full blur-3xl pointer-events-none" />
            <div className="relative">
              <div className="inline-flex items-center justify-center w-14 h-14 bg-white/15 rounded-2xl mb-6">
                <Puzzle size={28} className="text-white" />
              </div>
              <h2 className="text-3xl lg:text-4xl font-black text-white mb-4 leading-tight">
                {t('cta_title')}
              </h2>
              <p className="text-lg text-white/80 mb-8 max-w-2xl mx-auto leading-relaxed">
                {t('cta_desc')}
              </p>
              <button
                onClick={() => { if (user) { navigate('/portal'); } else { openSignup('Free'); } }}
                className="inline-flex items-center gap-2.5 px-8 py-4 bg-white text-sky-600 font-bold rounded-2xl hover:bg-sky-50 transition-all hover:scale-[1.02] text-base shadow-lg"
              >
                <MessageSquarePlus size={20} />
                {t('cta_request')}
              </button>
              <p className="mt-4 text-sm text-white/60">
                {t('cta_signup')}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-theme py-10 px-6">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 bg-sky-600 rounded-lg flex items-center justify-center">
              <Ticket size={14} className="text-white" />
            </div>
            <span className="font-bold text-theme-primary text-sm">{t('brand')}</span>
          </div>
          <p className="text-sm text-theme-muted">{t('footer_tagline')}</p>
        </div>
      </footer>

      {authMode && (
        <AuthModal
          mode={authMode}
          initialPlan={selectedPlan}
          onClose={() => setAuthMode(null)}
        />
      )}
    </div>
  );
}
