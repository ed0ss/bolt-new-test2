// 📁 src/components/portal/WidgetCard.tsx

import React from 'react';
import { RefreshCw, AlertCircle } from 'lucide-react';

interface WidgetCardProps {
  title?: string;
  subtitle?: string;
  children: React.ReactNode;
  loading?: boolean;
  error?: string | null;
  headerActions?: React.ReactNode;
  onRetry?: () => void;
  noPadding?: boolean;
  className?: string;
}

export function WidgetCard({
  title,
  subtitle,
  children,
  loading,
  error,
  headerActions,
  onRetry,
  noPadding,
  className = '',
}: WidgetCardProps) {
  return (
    <div className={`bg-theme-surface border border-theme rounded-2xl flex flex-col ${className}`}>
      {(title || headerActions) && (
        <div className="flex items-start justify-between px-5 pt-5 pb-4 border-b border-theme flex-shrink-0">
          <div>
            {title && <h3 className="text-base font-semibold text-theme-primary">{title}</h3>}
            {subtitle && <p className="text-sm text-theme-secondary mt-0.5">{subtitle}</p>}
          </div>
          {headerActions && <div className="flex items-center gap-2 ml-4">{headerActions}</div>}
        </div>
      )}
      <div className={`flex-1 ${noPadding ? '' : 'p-5'}`}>
        {loading ? (
          <WidgetSkeleton />
        ) : error ? (
          <WidgetError message={error} onRetry={onRetry} />
        ) : (
          children
        )}
      </div>
    </div>
  );
}

function WidgetSkeleton() {
  return (
    <div className="space-y-3 animate-pulse">
      {[...Array(4)].map((_, i) => (
        <div key={i} className="flex gap-3">
          <div className="h-4 bg-theme-surface-3 rounded flex-1" style={{ width: `${60 + i * 10}%` }} />
        </div>
      ))}
    </div>
  );
}

function WidgetError({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center py-8 gap-3">
      <AlertCircle size={28} className="text-red-500" />
      <p className="text-sm text-theme-secondary text-center max-w-xs">{message}</p>
      {onRetry && (
        <button
          onClick={onRetry}
          className="flex items-center gap-2 text-sm text-sky-500 hover:text-sky-400 transition-colors"
        >
          <RefreshCw size={14} />
          Retry
        </button>
      )}
    </div>
  );
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon: React.ElementType;
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center py-12 gap-3 text-center">
      <div className="w-12 h-12 rounded-2xl bg-theme-surface-2 flex items-center justify-center">
        <Icon size={22} className="text-theme-secondary" />
      </div>
      <div>
        <p className="text-sm font-medium text-theme-primary">{title}</p>
        {description && <p className="text-xs text-theme-muted mt-1 max-w-xs">{description}</p>}
      </div>
      {action}
    </div>
  );
}
