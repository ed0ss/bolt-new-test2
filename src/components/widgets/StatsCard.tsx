// 📁 src/components/widgets/StatsCard.tsx

import React from 'react';
import { TrendingUp, TrendingDown, Minus } from 'lucide-react';

interface StatCardProps {
  label: string;
  value: number | string;
  icon: React.ElementType;
  color: 'sky' | 'emerald' | 'amber' | 'red' | 'slate';
  trend?: { value: number; label: string };
  loading?: boolean;
}

const colorMap = {
  sky:     { bg: 'bg-sky-500/10',     text: 'text-sky-500',     icon: 'text-sky-500',     border: 'border-sky-500/20' },
  emerald: { bg: 'bg-emerald-500/10', text: 'text-emerald-500', icon: 'text-emerald-500', border: 'border-emerald-500/20' },
  amber:   { bg: 'bg-amber-500/10',   text: 'text-amber-500',   icon: 'text-amber-500',   border: 'border-amber-500/20' },
  red:     { bg: 'bg-red-500/10',     text: 'text-red-500',     icon: 'text-red-500',     border: 'border-red-500/20' },
  slate:   { bg: 'bg-theme-surface-3', text: 'text-theme-secondary', icon: 'text-theme-secondary', border: 'border-theme' },
};

export function StatCard({ label, value, icon: Icon, color, trend, loading }: StatCardProps) {
  const c = colorMap[color];

  if (loading) {
    return (
      <div className="bg-theme-surface border border-theme rounded-2xl p-5 animate-pulse">
        <div className="h-4 bg-theme-surface-3 rounded w-24 mb-4" />
        <div className="h-8 bg-theme-surface-3 rounded w-16 mb-2" />
        <div className="h-3 bg-theme-surface-3 rounded w-20" />
      </div>
    );
  }

  return (
    <div className={`bg-theme-surface border ${c.border} rounded-2xl p-5 transition-all duration-200`}>
      <div className="flex items-start justify-between mb-4">
        <p className="text-sm text-theme-secondary font-medium">{label}</p>
        <div className={`w-9 h-9 ${c.bg} rounded-xl flex items-center justify-center`}>
          <Icon size={18} className={c.icon} />
        </div>
      </div>
      <p className={`text-3xl font-bold ${c.text} mb-1`}>{value}</p>
      {trend && (
        <div className="flex items-center gap-1.5">
          {trend.value > 0 ? (
            <TrendingUp size={13} className="text-emerald-500" />
          ) : trend.value < 0 ? (
            <TrendingDown size={13} className="text-red-500" />
          ) : (
            <Minus size={13} className="text-theme-muted" />
          )}
          <span className={`text-xs ${trend.value > 0 ? 'text-emerald-500' : trend.value < 0 ? 'text-red-500' : 'text-theme-muted'}`}>
            {trend.value > 0 ? '+' : ''}{trend.value}% {trend.label}
          </span>
        </div>
      )}
    </div>
  );
}

export function StatGrid({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      {children}
    </div>
  );
}
