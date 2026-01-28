import { useState } from 'react';
import { useCreateRollup } from '../../api/hooks';
import { cn } from '../../lib/utils';
import type { RollupType } from '../../api/types';

interface RollupFormProps {
  onSuccess?: () => void;
  onCancel?: () => void;
}

export function RollupForm({ onSuccess, onCancel }: RollupFormProps) {
  const [name, setName] = useState('');
  const [rollupType, setRollupType] = useState<RollupType>('custom');
  const [criteriaPrompt, setCriteriaPrompt] = useState('');

  const createRollup = useCreateRollup();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!name || (rollupType === 'custom' && !criteriaPrompt)) return;

    await createRollup.mutateAsync({
      name,
      rollup_type: rollupType,
      criteria_prompt: rollupType === 'custom' ? criteriaPrompt : undefined,
    });

    setName('');
    setCriteriaPrompt('');
    onSuccess?.();
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Rollup Name <span className="text-red-500">*</span>
        </label>
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
          placeholder="e.g., Security Issues, Shipping This Week"
          required
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Type</label>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setRollupType('org')}
            className={cn(
              'px-4 py-2 rounded-lg border-2 font-medium transition-colors',
              rollupType === 'org'
                ? 'border-blue-500 bg-blue-50 text-blue-700'
                : 'border-gray-200 bg-white text-gray-600 hover:bg-gray-50'
            )}
          >
            Org-based
          </button>
          <button
            type="button"
            onClick={() => setRollupType('custom')}
            className={cn(
              'px-4 py-2 rounded-lg border-2 font-medium transition-colors',
              rollupType === 'custom'
                ? 'border-purple-500 bg-purple-50 text-purple-700'
                : 'border-gray-200 bg-white text-gray-600 hover:bg-gray-50'
            )}
          >
            Custom Criteria
          </button>
        </div>
        <p className="mt-1 text-xs text-gray-500">
          {rollupType === 'org'
            ? 'Shows all updates from people in your org tree'
            : 'Uses AI to match updates based on your criteria'}
        </p>
      </div>

      {rollupType === 'custom' && (
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Criteria <span className="text-red-500">*</span>
          </label>
          <textarea
            value={criteriaPrompt}
            onChange={(e) => setCriteriaPrompt(e.target.value)}
            rows={3}
            className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
            placeholder="Describe what updates you want to see, e.g., 'Any updates mentioning security vulnerabilities, CVEs, or compliance issues'"
            required
          />
        </div>
      )}

      <div className="flex justify-end gap-3 pt-2">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
          >
            Cancel
          </button>
        )}
        <button
          type="submit"
          disabled={createRollup.isPending || !name || (rollupType === 'custom' && !criteriaPrompt)}
          className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          {createRollup.isPending ? 'Creating...' : 'Create Rollup'}
        </button>
      </div>
    </form>
  );
}
