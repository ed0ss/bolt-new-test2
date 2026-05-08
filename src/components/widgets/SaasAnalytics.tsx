import React, { useState, useEffect, useMemo } from 'react';
import {
  TrendingUp, TrendingDown, DollarSign, Users, Ticket,
  AlertTriangle, Shield, Clock, BarChart2, Activity,
  RefreshCw, ChevronDown, Building2, Zap
} from 'lucide-react';
import { supabase } from '../../lib/supabase';

// ─── Types ────────────────────────────────────────────────────────────────────

type TimeRange = 'live' | 'day' | 'week' | 'month';

interface PlanRevenue {
  plan_name: string;
  tenant_count: number;
  price_monthly: number;
  mrr: number;
}

interface DailyTickets {
  date: string;
  count: number;
}

interface HourlyLoad {
  hour: number;
  day_of_week: number;
  count: number;
}

interface TopClient {
  name: string;
  ticket_count: number;
  plan_name: string;
}

interface PlanTicketDist {
  plan_name: string;
  ticket_count: number;
}

interface SecurityCount {
  failed_logins: number;
  unauthorized: number;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function rangeStart(range: TimeRange): string {
  const now = new Date();
  if (range === 'live') now.setMinutes(now.getMinutes() - 30);
  else if (range === 'day') now.setHours(0, 0, 0, 0);
  else if (range === 'week') now.setDate(now.getDate() - 7);
  else now.setDate(now.getDate() - 30);
  return now.toISOString();
}

const DAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const PLAN_COLORS: Record<string, string> = {
  Free: 'bg-slate-500',
  Starter: 'bg-sky-500',
  Professional: 'bg-emerald-500',
  Enterprise: 'bg-amber-500',
};
const PLAN_TEXT: Record<string, string> = {
  Free: 'text-slate-400',
  Starter: 'text-sky-400',
  Professional: 'text-emerald-400',
  Enterprise: 'text-amber-400',
};

function fmt(n: number) {
  if (n >= 1000) return `${(n / 1000).toFixed(1)}k`;
  return String(n);
}

function fmtMoney(n: number) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(n);
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function MetricCard({
  label, value, sub, icon: Icon, color = 'sky', trend,
}: {
  label: string; value: string | number; sub?: string;
  icon: React.ElementType; color?: string; trend?: 'up' | 'down' | null;
}) {
  const colors: Record<string, string> = {
    sky: 'bg-sky-500/10 text-sky-500',
    emerald: 'bg-emerald-500/10 text-emerald-500',
    amber: 'bg-amber-500/10 text-amber-500',
    red: 'bg-red-500/10 text-red-500',
    slate: 'bg-slate-500/10 text-slate-400',
  };
  return (
    <div className="bg-theme-surface border border-theme rounded-2xl p-5">
      <div className="flex items-start justify-between mb-3">
        <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${colors[color]}`}>
          <Icon size={17} />
        </div>
        {trend && (
          <span className={`flex items-center gap-0.5 text-xs font-medium ${trend === 'up' ? 'text-emerald-500' : 'text-red-400'}`}>
            {trend === 'up' ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
          </span>
        )}
      </div>
      <p className="text-2xl font-bold text-theme-primary leading-none mb-1">{value}</p>
      <p className="text-xs text-theme-secondary">{label}</p>
      {sub && <p className="text-xs text-theme-muted mt-0.5">{sub}</p>}
    </div>
  );
}

function SectionHeader({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <div className="mb-4">
      <h3 className="text-sm font-semibold text-theme-primary">{title}</h3>
      {subtitle && <p className="text-xs text-theme-muted mt-0.5">{subtitle}</p>}
    </div>
  );
}

function Card({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`bg-theme-surface border border-theme rounded-2xl p-5 ${className}`}>
      {children}
    </div>
  );
}

// Sparkline — purely CSS bar chart
function SparkBars({ data, max }: { data: number[]; max: number }) {
  return (
    <div className="flex items-end gap-0.5 h-10">
      {data.map((v, i) => (
        <div
          key={i}
          className="flex-1 bg-sky-500/60 rounded-sm transition-all"
          style={{ height: max > 0 ? `${Math.max(4, (v / max) * 100)}%` : '4%' }}
        />
      ))}
    </div>
  );
}

// Heatmap: rows = hours 0-23, cols = days 0-6
function HeatmapGrid({ data }: { data: HourlyLoad[] }) {
  const matrix: number[][] = Array.from({ length: 24 }, () => Array(7).fill(0));
  let maxVal = 0;
  data.forEach(({ hour, day_of_week, count }) => {
    const h = Number(hour);
    const d = Number(day_of_week);
    if (h >= 0 && h < 24 && d >= 0 && d < 7) {
      matrix[h][d] = count;
      if (count > maxVal) maxVal = count;
    }
  });

  const heat = (v: number) => {
    if (maxVal === 0 || v === 0) return 'bg-theme-surface-2';
    const pct = v / maxVal;
    if (pct < 0.2) return 'bg-sky-500/20';
    if (pct < 0.4) return 'bg-sky-500/40';
    if (pct < 0.6) return 'bg-sky-500/60';
    if (pct < 0.8) return 'bg-amber-500/60';
    return 'bg-red-500/70';
  };

  return (
    <div className="overflow-x-auto">
      <div className="min-w-[420px]">
        {/* Day headers */}
        <div className="flex mb-1 ml-8">
          {DAY_LABELS.map((d) => (
            <div key={d} className="flex-1 text-center text-[10px] text-theme-muted">{d}</div>
          ))}
        </div>
        {/* Rows per hour */}
        {matrix.map((row, h) => (
          <div key={h} className="flex items-center gap-0.5 mb-0.5">
            <span className="w-7 text-right text-[9px] text-theme-muted pr-1">{h}h</span>
            {row.map((val, d) => (
              <div
                key={d}
                title={`${DAY_LABELS[d]} ${h}:00 — ${val} tickets`}
                className={`flex-1 h-3 rounded-sm ${heat(val)} transition-colors cursor-default`}
              />
            ))}
          </div>
        ))}
        {/* Legend */}
        <div className="flex items-center gap-2 mt-2 justify-end">
          {['bg-theme-surface-2', 'bg-sky-500/20', 'bg-sky-500/40', 'bg-sky-500/60', 'bg-amber-500/60', 'bg-red-500/70'].map((c, i) => (
            <div key={i} className="flex items-center gap-1">
              <div className={`w-3 h-3 rounded-sm ${c}`} />
              {i === 0 && <span className="text-[9px] text-theme-muted">0</span>}
              {i === 5 && <span className="text-[9px] text-theme-muted">peak</span>}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// Trend line using SVG polyline
function TrendLine({ data, color = '#0ea5e9' }: { data: { date: string; count: number }[]; color?: string }) {
  if (data.length < 2) return <div className="h-16 flex items-center justify-center text-xs text-theme-muted">Not enough data</div>;

  const W = 400; const H = 64; const PAD = 4;
  const counts = data.map((d) => d.count);
  const maxC = Math.max(...counts, 1);
  const minC = Math.min(...counts);
  const range = maxC - minC || 1;

  const pts = data.map((d, i) => {
    const x = PAD + (i / (data.length - 1)) * (W - PAD * 2);
    const y = H - PAD - ((d.count - minC) / range) * (H - PAD * 2);
    return `${x},${y}`;
  }).join(' ');

  // moving average (window=3)
  const smooth = data.map((_, i) => {
    const win = counts.slice(Math.max(0, i - 1), i + 2);
    return win.reduce((s, v) => s + v, 0) / win.length;
  });
  const smPts = smooth.map((v, i) => {
    const x = PAD + (i / (data.length - 1)) * (W - PAD * 2);
    const y = H - PAD - ((v - minC) / range) * (H - PAD * 2);
    return `${x},${y}`;
  }).join(' ');

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-16" preserveAspectRatio="none">
      <polyline points={pts} fill="none" stroke={color} strokeWidth="1.5" strokeOpacity="0.35" />
      <polyline points={smPts} fill="none" stroke={color} strokeWidth="2" />
    </svg>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────

export function SaasAnalytics() {
  const [range, setRange] = useState<TimeRange>('week');
  const [loading, setLoading] = useState(true);
  const [lastRefresh, setLastRefresh] = useState(new Date());

  // Data state
  const [planRevenue, setPlanRevenue] = useState<PlanRevenue[]>([]);
  const [dailyTickets, setDailyTickets] = useState<DailyTickets[]>([]);
  const [hourlyLoad, setHourlyLoad] = useState<HourlyLoad[]>([]);
  const [topClients, setTopClients] = useState<TopClient[]>([]);
  const [planDist, setPlanDist] = useState<PlanTicketDist[]>([]);
  const [security, setSecurity] = useState<SecurityCount>({ failed_logins: 0, unauthorized: 0 });
  const [tenantTotal, setTenantTotal] = useState(0);
  const [churnedCount, setChurnedCount] = useState(0);
  const [ticketsPerUser, setTicketsPerUser] = useState(0);

  const since = useMemo(() => rangeStart(range), [range]);

  async function load() {
    setLoading(true);
    try {
      await Promise.all([
        loadRevenue(),
        loadDailyTickets(),
        loadHourlyLoad(),
        loadTopClients(),
        loadPlanDist(),
        loadSecurity(),
        loadTenantStats(),
      ]);
    } finally {
      setLoading(false);
      setLastRefresh(new Date());
    }
  }

  async function loadRevenue() {
    const { data } = await supabase
      .from('tenants')
      .select('status, plan_id, plans(name, price_monthly)')
      .eq('status', 'active');

    if (!data) return;
    const map = new Map<string, PlanRevenue>();
    data.forEach((t: any) => {
      const plan = t.plans;
      if (!plan) return;
      const key = plan.name;
      if (!map.has(key)) {
        map.set(key, { plan_name: plan.name, price_monthly: plan.price_monthly, tenant_count: 0, mrr: 0 });
      }
      const entry = map.get(key)!;
      entry.tenant_count++;
      entry.mrr += Number(plan.price_monthly);
    });
    setPlanRevenue(Array.from(map.values()).sort((a, b) => b.mrr - a.mrr));
    setTenantTotal(data.length);
  }

  async function loadDailyTickets() {
    const { data } = await supabase
      .from('tickets')
      .select('created_at')
      .gte('created_at', since);

    if (!data) return;
    const map = new Map<string, number>();
    data.forEach((t: any) => {
      const day = t.created_at.slice(0, 10);
      map.set(day, (map.get(day) ?? 0) + 1);
    });
    // Fill gaps
    const sorted: DailyTickets[] = [];
    const start = new Date(since);
    const end = new Date();
    for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
      const key = d.toISOString().slice(0, 10);
      sorted.push({ date: key, count: map.get(key) ?? 0 });
    }
    setDailyTickets(sorted.slice(-30)); // max 30 bars
  }

  async function loadHourlyLoad() {
    const { data } = await supabase
      .from('tickets')
      .select('created_at')
      .gte('created_at', rangeStart('month')); // always use month for heatmap

    if (!data) return;
    const map = new Map<string, number>();
    data.forEach((t: any) => {
      const d = new Date(t.created_at);
      const key = `${d.getUTCHours()}_${d.getUTCDay()}`;
      map.set(key, (map.get(key) ?? 0) + 1);
    });
    const result: HourlyLoad[] = [];
    map.forEach((count, key) => {
      const [hour, dow] = key.split('_').map(Number);
      result.push({ hour, day_of_week: dow, count });
    });
    setHourlyLoad(result);
  }

  async function loadTopClients() {
    const { data } = await supabase
      .from('tickets')
      .select('customer_company_id, customer_companies(name, tenant_id, tenants(plans(name)))')
      .gte('created_at', since);

    if (!data) return;
    const map = new Map<string, { name: string; plan_name: string; count: number }>();
    data.forEach((t: any) => {
      const cc = t.customer_companies;
      if (!cc) return;
      const id = t.customer_company_id;
      const planName = cc?.tenants?.plans?.name ?? 'Unknown';
      if (!map.has(id)) map.set(id, { name: cc.name, plan_name: planName, count: 0 });
      map.get(id)!.count++;
    });
    const sorted = Array.from(map.values())
      .sort((a, b) => b.count - a.count)
      .slice(0, 8)
      .map(({ name, plan_name, count }) => ({ name, plan_name, ticket_count: count }));
    setTopClients(sorted);

    // tickets per user
    const { count: userCount } = await supabase
      .from('profiles')
      .select('id', { count: 'exact', head: true })
      .eq('role', 'customer_user');
    if (userCount && userCount > 0) {
      setTicketsPerUser(Math.round((data.length / userCount) * 10) / 10);
    }
  }

  async function loadPlanDist() {
    const { data } = await supabase
      .from('tickets')
      .select('tenant_id, tenants(plans(name))')
      .gte('created_at', since);

    if (!data) return;
    const map = new Map<string, number>();
    data.forEach((t: any) => {
      const plan = t.tenants?.plans?.name ?? 'Unknown';
      map.set(plan, (map.get(plan) ?? 0) + 1);
    });
    setPlanDist(
      Array.from(map.entries())
        .map(([plan_name, ticket_count]) => ({ plan_name, ticket_count }))
        .sort((a, b) => b.ticket_count - a.ticket_count)
    );
  }

  async function loadSecurity() {
    const { data } = await supabase
      .from('security_events')
      .select('event_type')
      .gte('created_at', since);

    let fl = 0; let ua = 0;
    data?.forEach((e: any) => {
      if (e.event_type === 'failed_login') fl++;
      else if (e.event_type === 'unauthorized_access') ua++;
    });
    setSecurity({ failed_logins: fl, unauthorized: ua });
  }

  async function loadTenantStats() {
    const { count: suspended } = await supabase
      .from('tenants')
      .select('id', { count: 'exact', head: true })
      .eq('status', 'suspended');
    setChurnedCount(suspended ?? 0);
  }

  useEffect(() => { load(); }, [range]);

  // Live auto-refresh every 30s
  useEffect(() => {
    if (range !== 'live') return;
    const t = setInterval(load, 30_000);
    return () => clearInterval(t);
  }, [range]);

  const totalMRR = planRevenue.reduce((s, p) => s + p.mrr, 0);
  const totalARR = totalMRR * 12;
  const churnRate = tenantTotal > 0 ? ((churnedCount / (tenantTotal + churnedCount)) * 100).toFixed(1) : '0.0';
  const maxDaily = Math.max(...dailyTickets.map((d) => d.count), 1);
  const totalTicketsInRange = dailyTickets.reduce((s, d) => s + d.count, 0);
  const totalPlanTickets = planDist.reduce((s, p) => s + p.ticket_count, 0);

  const RANGE_OPTIONS: { value: TimeRange; label: string }[] = [
    { value: 'live', label: 'Live (30m)' },
    { value: 'day', label: 'Today' },
    { value: 'week', label: '7 days' },
    { value: 'month', label: '30 days' },
  ];

  return (
    <div className="space-y-8">
      {/* Toolbar */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 className="text-lg font-bold text-theme-primary">SaaS Analytics</h2>
          <p className="text-xs text-theme-muted mt-0.5">
            Last updated {lastRefresh.toLocaleTimeString()}
            {range === 'live' && <span className="ml-2 inline-flex items-center gap-1 text-emerald-500"><span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse" />Live</span>}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex bg-theme-surface-2 border border-theme rounded-xl p-0.5">
            {RANGE_OPTIONS.map((o) => (
              <button
                key={o.value}
                onClick={() => setRange(o.value)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${range === o.value ? 'bg-sky-600 text-white' : 'text-theme-secondary hover:text-theme-primary'}`}
              >
                {o.label}
              </button>
            ))}
          </div>
          <button
            onClick={load}
            disabled={loading}
            className="p-2 rounded-xl bg-theme-surface-2 border border-theme hover:bg-theme-surface-3 transition-colors"
          >
            <RefreshCw size={14} className={`text-theme-secondary ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* ── Section 1: Business Health ── */}
      <section>
        <SectionHeader title="Business Health" subtitle="Revenue and churn metrics" />
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <MetricCard label="MRR" value={fmtMoney(totalMRR)} icon={DollarSign} color="emerald" sub="Monthly recurring revenue" />
          <MetricCard label="ARR" value={fmtMoney(totalARR)} icon={TrendingUp} color="sky" sub="Annual run rate" />
          <MetricCard label="Active tenants" value={tenantTotal} icon={Building2} color="sky" sub="Paying customers" />
          <MetricCard label="Churn rate" value={`${churnRate}%`} icon={TrendingDown} color={Number(churnRate) > 5 ? 'red' : 'slate'} sub={`${churnedCount} suspended`} />
        </div>

        {/* MRR breakdown by plan */}
        <Card className="mt-4">
          <p className="text-xs font-semibold text-theme-secondary mb-3">MRR by plan</p>
          <div className="space-y-3">
            {planRevenue.length === 0 && <p className="text-xs text-theme-muted">No revenue data</p>}
            {planRevenue.map((p) => (
              <div key={p.plan_name}>
                <div className="flex items-center justify-between mb-1">
                  <span className={`text-xs font-medium ${PLAN_TEXT[p.plan_name] ?? 'text-theme-secondary'}`}>{p.plan_name}</span>
                  <span className="text-xs text-theme-primary font-semibold">{fmtMoney(p.mrr)} <span className="text-theme-muted font-normal">({p.tenant_count} tenants)</span></span>
                </div>
                <div className="h-1.5 bg-theme-surface-2 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${PLAN_COLORS[p.plan_name] ?? 'bg-sky-500'}`}
                    style={{ width: totalMRR > 0 ? `${(p.mrr / totalMRR) * 100}%` : '0%' }}
                  />
                </div>
              </div>
            ))}
          </div>
        </Card>
      </section>

      {/* ── Section 2: Ticket Trends ── */}
      <section>
        <SectionHeader title="Ticket Volume & Trends" subtitle={`${fmt(totalTicketsInRange)} tickets in selected period`} />
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <Card>
            <div className="flex items-center justify-between mb-3">
              <p className="text-xs font-semibold text-theme-secondary">Daily tickets (trend)</p>
              <span className="text-xs text-theme-muted">{fmt(totalTicketsInRange)} total</span>
            </div>
            <TrendLine data={dailyTickets} />
            <div className="mt-2">
              <SparkBars data={dailyTickets.map((d) => d.count)} max={maxDaily} />
              <div className="flex justify-between text-[9px] text-theme-muted mt-0.5">
                <span>{dailyTickets[0]?.date?.slice(5) ?? ''}</span>
                <span>{dailyTickets[dailyTickets.length - 1]?.date?.slice(5) ?? ''}</span>
              </div>
            </div>
          </Card>

          <Card>
            <p className="text-xs font-semibold text-theme-secondary mb-3">Load heatmap (last 30 days)</p>
            <HeatmapGrid data={hourlyLoad} />
          </Card>
        </div>
      </section>

      {/* ── Section 3: Client Analytics ── */}
      <section>
        <SectionHeader title="Client Analytics" subtitle="Top clients, plan distribution, load" />
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">

          {/* Top clients by ticket count */}
          <Card className="lg:col-span-2">
            <div className="flex items-center justify-between mb-3">
              <p className="text-xs font-semibold text-theme-secondary">Top clients by ticket volume</p>
              <span className="text-xs text-theme-muted">{range === 'live' ? 'last 30m' : range === 'day' ? 'today' : range === 'week' ? '7d' : '30d'}</span>
            </div>
            {topClients.length === 0 && <p className="text-xs text-theme-muted py-2">No data</p>}
            <div className="space-y-2">
              {topClients.map((c, i) => {
                const maxC = topClients[0]?.ticket_count ?? 1;
                return (
                  <div key={c.name} className="flex items-center gap-3">
                    <span className="text-xs text-theme-muted w-4 text-right">{i + 1}</span>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between mb-0.5">
                        <span className="text-xs font-medium text-theme-primary truncate">{c.name}</span>
                        <div className="flex items-center gap-2 ml-2 flex-shrink-0">
                          <span className={`text-[10px] px-1.5 py-0.5 rounded-full bg-theme-surface-2 ${PLAN_TEXT[c.plan_name] ?? 'text-theme-muted'}`}>{c.plan_name}</span>
                          <span className="text-xs font-semibold text-theme-primary">{c.ticket_count}</span>
                        </div>
                      </div>
                      <div className="h-1 bg-theme-surface-2 rounded-full overflow-hidden">
                        <div className="h-full bg-sky-500/60 rounded-full" style={{ width: `${(c.ticket_count / maxC) * 100}%` }} />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>

          {/* Tickets per user + Plan distribution */}
          <div className="space-y-4">
            <MetricCard
              label="Tickets per active user"
              value={ticketsPerUser}
              icon={Users}
              color="sky"
              sub="Customer load indicator"
            />
            <Card>
              <p className="text-xs font-semibold text-theme-secondary mb-3">Tickets by plan</p>
              {planDist.length === 0 && <p className="text-xs text-theme-muted">No data</p>}
              <div className="space-y-2">
                {planDist.map((p) => (
                  <div key={p.plan_name} className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className={`w-2 h-2 rounded-full ${PLAN_COLORS[p.plan_name] ?? 'bg-slate-500'}`} />
                      <span className="text-xs text-theme-secondary">{p.plan_name}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="w-16 h-1 bg-theme-surface-2 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full ${PLAN_COLORS[p.plan_name] ?? 'bg-slate-500'}`}
                          style={{ width: totalPlanTickets > 0 ? `${(p.ticket_count / totalPlanTickets) * 100}%` : '0%' }}
                        />
                      </div>
                      <span className="text-xs font-medium text-theme-primary w-8 text-right">{fmt(p.ticket_count)}</span>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        </div>
      </section>

      {/* ── Section 4: Security ── */}
      <section>
        <SectionHeader title="Security & Audit" subtitle="Failed logins and unauthorized access attempts" />
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <MetricCard
            label="Failed logins"
            value={security.failed_logins}
            icon={Shield}
            color={security.failed_logins > 10 ? 'red' : 'slate'}
            sub="In selected period"
          />
          <MetricCard
            label="Unauthorized access"
            value={security.unauthorized}
            icon={AlertTriangle}
            color={security.unauthorized > 0 ? 'red' : 'slate'}
            sub="Blocked attempts"
          />
          <Card className="col-span-2">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 bg-emerald-500/10 rounded-xl flex items-center justify-center flex-shrink-0">
                <Activity size={17} className="text-emerald-500" />
              </div>
              <div>
                <p className="text-xs font-semibold text-theme-primary mb-1">Security status</p>
                {security.failed_logins === 0 && security.unauthorized === 0 ? (
                  <p className="text-xs text-emerald-500">No suspicious activity detected in selected period.</p>
                ) : (
                  <p className="text-xs text-amber-400">
                    {security.failed_logins > 0 && `${security.failed_logins} failed login attempt${security.failed_logins > 1 ? 's' : ''}. `}
                    {security.unauthorized > 0 && `${security.unauthorized} unauthorized access attempt${security.unauthorized > 1 ? 's' : ''}.`}
                  </p>
                )}
                <p className="text-[10px] text-theme-muted mt-1">Security events are logged automatically from auth and RLS violations.</p>
              </div>
            </div>
          </Card>
        </div>
      </section>
    </div>
  );
}
