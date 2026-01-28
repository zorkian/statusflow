import { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useRollupUpdates, useSummarizeUpdates, useRefreshRollup } from '../api/hooks';
import { UpdateCard } from '../components/updates/UpdateCard';
import { RAGStatusDot } from '../components/updates/RAGStatusBadge';

export function RollupDetail() {
  const { id } = useParams<{ id: string }>();
  const { data, isLoading } = useRollupUpdates(id!);
  const summarize = useSummarizeUpdates();
  const refreshRollup = useRefreshRollup();
  const [summary, setSummary] = useState<string | null>(null);

  const rollup = data?.rollup;
  const updates = data?.updates || [];
  const isCustom = rollup?.rollup_type === 'custom';

  const handleRefresh = async () => {
    if (!id) return;
    await refreshRollup.mutateAsync(id);
  };

  // Group updates by RAG status
  const redUpdates = updates.filter((u) => u.rag_status === 'red');
  const yellowUpdates = updates.filter((u) => u.rag_status === 'yellow');
  const greenUpdates = updates.filter((u) => u.rag_status === 'green');

  const handleSummarize = async () => {
    if (updates.length === 0) return;

    const result = await summarize.mutateAsync({
      update_ids: updates.map((u) => u.id),
      rollup_id: id,
    });
    setSummary(result.summary);
  };

  if (isLoading) {
    return <div className="text-gray-500">Loading rollup...</div>;
  }

  if (!rollup) {
    return (
      <div className="text-center py-12">
        <h2 className="text-xl font-semibold text-gray-900">Rollup not found</h2>
        <Link to="/rollups" className="text-indigo-600 hover:text-indigo-700 mt-2 inline-block">
          Back to Rollups
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <div className="flex items-center gap-2 text-sm text-gray-500 mb-1">
            <Link to="/rollups" className="hover:text-gray-700">
              Rollups
            </Link>
            <span>/</span>
          </div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold text-gray-900">{rollup.name}</h1>
            <span
              className={`text-xs px-2 py-0.5 rounded-full ${
                rollup.rollup_type === 'org'
                  ? 'bg-blue-100 text-blue-700'
                  : 'bg-purple-100 text-purple-700'
              }`}
            >
              {rollup.rollup_type === 'org' ? 'Org-based' : 'Custom'}
            </span>
          </div>
          {rollup.criteria_prompt && (
            <p className="mt-1 text-gray-600">Criteria: {rollup.criteria_prompt}</p>
          )}
        </div>
        <div className="flex items-center gap-2">
          {isCustom && (
            <button
              onClick={handleRefresh}
              disabled={refreshRollup.isPending}
              className="flex items-center gap-2 px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                />
              </svg>
              {refreshRollup.isPending ? 'Matching...' : 'Refresh Matches'}
            </button>
          )}
          <button
            onClick={handleSummarize}
            disabled={summarize.isPending || updates.length === 0}
            className="flex items-center gap-2 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z"
              />
            </svg>
            {summarize.isPending ? 'Generating...' : 'Generate Briefing'}
          </button>
        </div>
      </div>

      {/* AI Summary */}
      {summary && (
        <div className="bg-purple-50 border border-purple-200 rounded-lg p-4">
          <div className="flex items-center gap-2 mb-2">
            <svg className="w-5 h-5 text-purple-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z"
              />
            </svg>
            <span className="font-medium text-purple-800">AI Briefing</span>
          </div>
          <div className="text-purple-900 whitespace-pre-wrap">{summary}</div>
        </div>
      )}

      {/* Stats */}
      <div className="flex gap-4">
        <div className="flex items-center gap-2">
          <RAGStatusDot status="red" />
          <span className="text-sm text-gray-600">{redUpdates.length} Red</span>
        </div>
        <div className="flex items-center gap-2">
          <RAGStatusDot status="yellow" />
          <span className="text-sm text-gray-600">{yellowUpdates.length} Yellow</span>
        </div>
        <div className="flex items-center gap-2">
          <RAGStatusDot status="green" />
          <span className="text-sm text-gray-600">{greenUpdates.length} Green</span>
        </div>
      </div>

      {/* Updates grouped by status */}
      {updates.length === 0 ? (
        <div className="bg-white rounded-lg border border-gray-200 p-8 text-center">
          {isCustom ? (
            <>
              <div className="text-gray-400 mb-4">
                <svg className="w-12 h-12 mx-auto" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
              </div>
              <p className="text-gray-600 mb-4">No updates matched yet. Run AI matching to find updates that match your criteria.</p>
              <button
                onClick={handleRefresh}
                disabled={refreshRollup.isPending}
                className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:opacity-50 transition-colors"
              >
                {refreshRollup.isPending ? 'Finding matches...' : 'Find Matching Updates'}
              </button>
            </>
          ) : (
            <p className="text-gray-500">No updates from your org yet.</p>
          )}
        </div>
      ) : (
        <div className="space-y-8">
          {redUpdates.length > 0 && (
            <section>
              <h2 className="text-lg font-semibold text-red-700 mb-3 flex items-center gap-2">
                <RAGStatusDot status="red" />
                Needs Attention ({redUpdates.length})
              </h2>
              <div className="space-y-3">
                {redUpdates.map((update) => (
                  <UpdateCard key={update.id} update={update} />
                ))}
              </div>
            </section>
          )}

          {yellowUpdates.length > 0 && (
            <section>
              <h2 className="text-lg font-semibold text-yellow-700 mb-3 flex items-center gap-2">
                <RAGStatusDot status="yellow" />
                At Risk ({yellowUpdates.length})
              </h2>
              <div className="space-y-3">
                {yellowUpdates.map((update) => (
                  <UpdateCard key={update.id} update={update} />
                ))}
              </div>
            </section>
          )}

          {greenUpdates.length > 0 && (
            <section>
              <h2 className="text-lg font-semibold text-green-700 mb-3 flex items-center gap-2">
                <RAGStatusDot status="green" />
                On Track ({greenUpdates.length})
              </h2>
              <div className="space-y-3">
                {greenUpdates.map((update) => (
                  <UpdateCard key={update.id} update={update} />
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
