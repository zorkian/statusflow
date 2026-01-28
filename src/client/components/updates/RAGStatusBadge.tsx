import { RAG_COLORS, RAG_DOT_COLORS, cn } from '../../lib/utils';
import type { RAGStatus } from '../../api/types';

interface RAGStatusBadgeProps {
  status: RAGStatus;
  size?: 'sm' | 'md';
}

export function RAGStatusBadge({ status, size = 'md' }: RAGStatusBadgeProps) {
  const colors = RAG_COLORS[status];

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full font-medium capitalize',
        colors.bg,
        colors.text,
        size === 'sm' ? 'px-2 py-0.5 text-xs' : 'px-2.5 py-1 text-sm'
      )}
    >
      <span className={cn('rounded-full', RAG_DOT_COLORS[status], size === 'sm' ? 'w-1.5 h-1.5' : 'w-2 h-2')} />
      {status}
    </span>
  );
}

interface RAGStatusDotProps {
  status: RAGStatus;
  size?: 'sm' | 'md' | 'lg';
}

export function RAGStatusDot({ status, size = 'md' }: RAGStatusDotProps) {
  const sizeClasses = {
    sm: 'w-2 h-2',
    md: 'w-3 h-3',
    lg: 'w-4 h-4',
  };

  return <span className={cn('rounded-full', RAG_DOT_COLORS[status], sizeClasses[size])} />;
}
