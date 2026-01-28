import { Link } from 'react-router-dom';
import { RAGStatusDot } from '../updates/RAGStatusBadge';
import { formatDate } from '../../lib/utils';
import type { Project } from '../../api/types';

interface ProjectCardProps {
  project: Project;
}

export function ProjectCard({ project }: ProjectCardProps) {
  return (
    <Link
      to={`/projects/${project.id}`}
      className="block bg-white rounded-lg border border-gray-200 p-4 hover:shadow-md hover:border-gray-300 transition-all"
    >
      <div className="flex items-start justify-between gap-2">
        <h3 className="font-semibold text-gray-900">{project.name}</h3>
        {project.latest_rag && <RAGStatusDot status={project.latest_rag} />}
      </div>

      {project.description && (
        <p className="mt-1 text-sm text-gray-600 line-clamp-2">{project.description}</p>
      )}

      <div className="mt-3 flex items-center justify-between text-xs text-gray-500">
        <span>{project.team_name}</span>
        <div className="flex items-center gap-3">
          {project.update_count !== undefined && (
            <span>{project.update_count} updates</span>
          )}
          <span>Updated {formatDate(project.updated_at)}</span>
        </div>
      </div>
    </Link>
  );
}
