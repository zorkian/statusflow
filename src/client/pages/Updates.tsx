import { useState } from 'react';
import { useUpdates } from '../api/hooks';
import { UpdateCard } from '../components/updates/UpdateCard';
import { UpdateForm } from '../components/updates/UpdateForm';
import { cn } from '../lib/utils';
import type { RAGStatus } from '../api/types';

export function Updates() {
  const [showForm, setShowForm] = useState(false);
  const [filterRag, setFilterRag] = useState<RAGStatus | 'all'>('all');

  const { data, isLoading } = useUpdates(
    filterRag !== 'all' ? { rag_status: filterRag } : undefined
  );

  const updates = data?.updates || [];

  const ragFilters: { value: RAGStatus | 'all'; label: string }[] = [
    { value: 'all', label: 'All' },
    { value: 'red', label: 'Red' },
    { value: 'yellow', label: 'Yellow' },
    { value: 'green', label: 'Green' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Updates</h1>
        <button
          onClick={() => setShowForm(true)}
          className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors"
        >
          New Update
        </button>
      </div>

      {showForm && (
        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">New Status Update</h2>
          <UpdateForm onSuccess={() => setShowForm(false)} onCancel={() => setShowForm(false)} />
        </div>
      )}

      {/* Filters */}
      <div className="flex items-center gap-2">
        <span className="text-sm text-gray-500">Filter:</span>
        {ragFilters.map((filter) => (
          <button
            key={filter.value}
            onClick={() => setFilterRag(filter.value)}
            className={cn(
              'px-3 py-1 rounded-full text-sm font-medium transition-colors',
              filterRag === filter.value
                ? 'bg-gray-900 text-white'
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            )}
          >
            {filter.label}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="text-gray-500">Loading updates...</div>
      ) : updates.length === 0 ? (
        <div className="bg-white rounded-lg border border-gray-200 p-12 text-center">
          <div className="text-gray-400 mb-4">
            <svg className="w-12 h-12 mx-auto" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
          </div>
          <p className="text-gray-500 mb-4">
            {filterRag === 'all' ? 'No updates yet. Create your first one!' : `No ${filterRag} updates found.`}
          </p>
          {filterRag === 'all' && (
            <button
              onClick={() => setShowForm(true)}
              className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors"
            >
              Create Update
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {updates.map((update) => (
            <UpdateCard key={update.id} update={update} />
          ))}
        </div>
      )}
    </div>
  );
}
