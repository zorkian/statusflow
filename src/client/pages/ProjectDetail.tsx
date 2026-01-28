import { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useProject, useUpdates } from '../api/hooks';
import { UpdateCard } from '../components/updates/UpdateCard';
import { UpdateForm } from '../components/updates/UpdateForm';
import { RAGStatusBadge } from '../components/updates/RAGStatusBadge';

export function ProjectDetail() {
  const { id } = useParams<{ id: string }>();
  const [showForm, setShowForm] = useState(false);

  const { data: projectData, isLoading: projectLoading } = useProject(id!);
  const { data: updatesData, isLoading: updatesLoading } = useUpdates({ project_id: id });

  const project = projectData?.project;
  const updates = updatesData?.updates || [];

  if (projectLoading) {
    return <div className="text-gray-500">Loading project...</div>;
  }

  if (!project) {
    return (
      <div className="text-center py-12">
        <h2 className="text-xl font-semibold text-gray-900">Project not found</h2>
        <Link to="/projects" className="text-indigo-600 hover:text-indigo-700 mt-2 inline-block">
          Back to Projects
        </Link>
      </div>
    );
  }

  // Get latest RAG status
  const latestUpdate = updates[0];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <div className="flex items-center gap-2 text-sm text-gray-500 mb-1">
            <Link to="/projects" className="hover:text-gray-700">
              Projects
            </Link>
            <span>/</span>
          </div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold text-gray-900">{project.name}</h1>
            {latestUpdate && <RAGStatusBadge status={latestUpdate.rag_status} />}
          </div>
          {project.description && <p className="mt-1 text-gray-600">{project.description}</p>}
          <div className="mt-2 text-sm text-gray-500">{project.team_name}</div>
        </div>
        <button
          onClick={() => setShowForm(true)}
          className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors"
        >
          Add Update
        </button>
      </div>

      {/* Update Form */}
      {showForm && (
        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">New Status Update</h2>
          <UpdateForm
            projectId={id}
            onSuccess={() => setShowForm(false)}
            onCancel={() => setShowForm(false)}
          />
        </div>
      )}

      {/* Updates List */}
      <div>
        <h2 className="text-lg font-semibold text-gray-900 mb-4">
          Updates ({updates.length})
        </h2>
        {updatesLoading ? (
          <div className="text-gray-500">Loading updates...</div>
        ) : updates.length === 0 ? (
          <div className="bg-white rounded-lg border border-gray-200 p-8 text-center text-gray-500">
            No updates yet. Add the first update for this project!
          </div>
        ) : (
          <div className="space-y-4">
            {updates.map((update) => (
              <UpdateCard key={update.id} update={update} showProject={false} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
