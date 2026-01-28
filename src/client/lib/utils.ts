import type { RoleLevel, RAGStatus } from '../api/types';

export const ROLE_ORDER: RoleLevel[] = ['Exec', 'VP', 'Director', 'Manager', 'IC'];

export const ROLE_COLORS: Record<RoleLevel, string> = {
  Exec: 'bg-purple-100 text-purple-800',
  VP: 'bg-blue-100 text-blue-800',
  Director: 'bg-green-100 text-green-800',
  Manager: 'bg-yellow-100 text-yellow-800',
  IC: 'bg-gray-100 text-gray-800',
};

export const RAG_COLORS: Record<RAGStatus, { bg: string; text: string; border: string }> = {
  red: { bg: 'bg-red-50', text: 'text-red-700', border: 'border-red-200' },
  yellow: { bg: 'bg-yellow-50', text: 'text-yellow-700', border: 'border-yellow-200' },
  green: { bg: 'bg-green-50', text: 'text-green-700', border: 'border-green-200' },
};

export const RAG_DOT_COLORS: Record<RAGStatus, string> = {
  red: 'bg-red-500',
  yellow: 'bg-yellow-500',
  green: 'bg-green-500',
};

export function formatDate(dateString: string): string {
  const date = new Date(dateString);
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: date.getFullYear() !== new Date().getFullYear() ? 'numeric' : undefined,
  });
}

export function formatDateTime(dateString: string): string {
  const date = new Date(dateString);
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function cn(...classes: (string | boolean | undefined)[]): string {
  return classes.filter(Boolean).join(' ');
}
