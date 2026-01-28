import { useState } from 'react';
import { useRollups } from '../api/hooks';
import { RollupCard } from '../components/rollups/RollupCard';
import { RollupForm } from '../components/rollups/RollupForm';

export function Rollups() {
  const [showForm, setShowForm] = useState(false);
  const { data, isLoading } = useRollups();

  const rollups = data?.rollups || [];

  // Separate default and custom rollups
  const defaultRollups = rollups.filter((r) => r.is_default);
  const customRollups = rollups.filter((r) => !r.is_default);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Rollups</h1>
        <button
          onClick={() => setShowForm(true)}
          className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors"
        >
          New Rollup
        </button>
      </div>

      {showForm && (
        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Create Rollup</h2>
          <RollupForm onSuccess={() => setShowForm(false)} onCancel={() => setShowForm(false)} />
        </div>
      )}

      {isLoading ? (
        <div className="text-gray-500">Loading rollups...</div>
      ) : rollups.length === 0 ? (
        <div className="bg-white rounded-lg border border-gray-200 p-12 text-center">
          <div className="text-gray-400 mb-4">
            <svg className="w-12 h-12 mx-auto" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
            </svg>
          </div>
          <p className="text-gray-500 mb-4">No rollups configured. Create your first one!</p>
          <button
            onClick={() => setShowForm(true)}
            className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors"
          >
            Create Rollup
          </button>
        </div>
      ) : (
        <div className="space-y-8">
          {/* Default Rollups */}
          {defaultRollups.length > 0 && (
            <div>
              <h2 className="text-lg font-semibold text-gray-900 mb-3">Default Rollups</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {defaultRollups.map((rollup) => (
                  <RollupCard key={rollup.id} rollup={rollup} />
                ))}
              </div>
            </div>
          )}

          {/* Custom Rollups */}
          {customRollups.length > 0 && (
            <div>
              <h2 className="text-lg font-semibold text-gray-900 mb-3">Custom Rollups</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {customRollups.map((rollup) => (
                  <RollupCard key={rollup.id} rollup={rollup} />
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
