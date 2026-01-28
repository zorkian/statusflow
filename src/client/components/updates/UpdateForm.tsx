import { useState } from 'react';
import { useCreateUpdate, useProjects } from '../../api/hooks';
import { cn } from '../../lib/utils';
import type { RAGStatus } from '../../api/types';

interface UpdateFormProps {
  projectId?: string;
  onSuccess?: () => void;
  onCancel?: () => void;
}

export function UpdateForm({ projectId: initialProjectId, onSuccess, onCancel }: UpdateFormProps) {
  const [projectId, setProjectId] = useState(initialProjectId || '');
  const [accomplishments, setAccomplishments] = useState('');
  const [blockers, setBlockers] = useState('');
  const [nextSteps, setNextSteps] = useState('');
  const [ragStatus, setRagStatus] = useState<RAGStatus>('green');

  const { data: projectsData } = useProjects({ status: 'active' });
  const createUpdate = useCreateUpdate();

  const projects = projectsData?.projects || [];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!projectId || !accomplishments) return;

    await createUpdate.mutateAsync({
      project_id: projectId,
      accomplishments,
      blockers: blockers || undefined,
      next_steps: nextSteps || undefined,
      rag_status: ragStatus,
    });

    // Reset form
    setAccomplishments('');
    setBlockers('');
    setNextSteps('');
    setRagStatus('green');
    if (!initialProjectId) setProjectId('');

    onSuccess?.();
  };

  const ragOptions: { value: RAGStatus; label: string; color: string }[] = [
    { value: 'green', label: 'Green', color: 'border-green-500 bg-green-50 text-green-700' },
    { value: 'yellow', label: 'Yellow', color: 'border-yellow-500 bg-yellow-50 text-yellow-700' },
    { value: 'red', label: 'Red', color: 'border-red-500 bg-red-50 text-red-700' },
  ];

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {!initialProjectId && (
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Project</label>
          <select
            value={projectId}
            onChange={(e) => setProjectId(e.target.value)}
            className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
            required
          >
            <option value="">Select a project...</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </div>
      )}

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
        <div className="flex gap-2">
          {ragOptions.map((option) => (
            <button
              key={option.value}
              type="button"
              onClick={() => setRagStatus(option.value)}
              className={cn(
                'px-4 py-2 rounded-lg border-2 font-medium transition-colors',
                ragStatus === option.value ? option.color : 'border-gray-200 bg-white text-gray-600 hover:bg-gray-50'
              )}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Accomplishments <span className="text-red-500">*</span>
        </label>
        <textarea
          value={accomplishments}
          onChange={(e) => setAccomplishments(e.target.value)}
          rows={3}
          className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
          placeholder="What did you accomplish this period?"
          required
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Blockers</label>
        <textarea
          value={blockers}
          onChange={(e) => setBlockers(e.target.value)}
          rows={2}
          className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
          placeholder="Any blockers or risks?"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Next Steps</label>
        <textarea
          value={nextSteps}
          onChange={(e) => setNextSteps(e.target.value)}
          rows={2}
          className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
          placeholder="What are you planning next?"
        />
      </div>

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
          disabled={createUpdate.isPending || !projectId || !accomplishments}
          className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          {createUpdate.isPending ? 'Submitting...' : 'Submit Update'}
        </button>
      </div>
    </form>
  );
}
