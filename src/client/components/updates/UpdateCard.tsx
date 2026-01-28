import { RAGStatusBadge } from './RAGStatusBadge';
import { ROLE_COLORS, formatDateTime } from '../../lib/utils';
import type { Update } from '../../api/types';

interface UpdateCardProps {
  update: Update;
  showProject?: boolean;
}

export function UpdateCard({ update, showProject = true }: UpdateCardProps) {
  return (
    <div className="bg-white rounded-lg border border-gray-200 p-4 hover:shadow-sm transition-shadow">
      <div className="flex items-start justify-between gap-4 mb-3">
        <div className="flex items-center gap-2 flex-wrap">
          {showProject && update.project_name && (
            <span className="font-medium text-gray-900">{update.project_name}</span>
          )}
          <RAGStatusBadge status={update.rag_status} size="sm" />
        </div>
        <span className="text-xs text-gray-500 whitespace-nowrap">
          {formatDateTime(update.created_at)}
        </span>
      </div>

      <div className="space-y-3 text-sm">
        <div>
          <div className="font-medium text-gray-700 mb-1">Accomplishments</div>
          <p className="text-gray-600 whitespace-pre-wrap">{update.accomplishments}</p>
        </div>

        {update.blockers && (
          <div>
            <div className="font-medium text-gray-700 mb-1">Blockers</div>
            <p className="text-gray-600 whitespace-pre-wrap">{update.blockers}</p>
          </div>
        )}

        {update.next_steps && (
          <div>
            <div className="font-medium text-gray-700 mb-1">Next Steps</div>
            <p className="text-gray-600 whitespace-pre-wrap">{update.next_steps}</p>
          </div>
        )}
      </div>

      <div className="mt-3 pt-3 border-t border-gray-100 flex items-center gap-2 text-xs text-gray-500">
        <span className="font-medium text-gray-700">{update.author_name}</span>
        {update.author_role && (
          <span className={`px-1.5 py-0.5 rounded ${ROLE_COLORS[update.author_role]}`}>
            {update.author_role}
          </span>
        )}
        {update.team_name && <span>in {update.team_name}</span>}
      </div>
    </div>
  );
}
