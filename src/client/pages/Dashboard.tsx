import { Link } from 'react-router-dom';
import { useCurrentUser, useUpdates, useRollups, useProjects } from '../api/hooks';
import { UpdateCard } from '../components/updates/UpdateCard';
import { RAGStatusDot } from '../components/updates/RAGStatusBadge';
import { ROLE_COLORS } from '../lib/utils';

export function Dashboard() {
  const { data: userData } = useCurrentUser();
  const { data: updatesData, isLoading: updatesLoading } = useUpdates();
  const { data: rollupsData } = useRollups();
  const { data: projectsData } = useProjects({ status: 'active' });

  const user = userData?.user;
  const updates = updatesData?.updates || [];
  const rollups = rollupsData?.rollups || [];
  const projects = projectsData?.projects || [];

  // Count updates by RAG status
  const ragCounts = updates.reduce(
    (acc, u) => {
      acc[u.rag_status] = (acc[u.rag_status] || 0) + 1;
      return acc;
    },
    {} as Record<string, number>
  );

  // Recent updates (last 5)
  const recentUpdates = updates.slice(0, 5);

  return (
    <div className="space-y-6">
      {/* Welcome */}
      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-full flex items-center justify-center text-white font-semibold text-lg">
            {user?.name?.charAt(0) || '?'}
          </div>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Welcome back, {user?.name?.split(' ')[0]}</h1>
            <div className="flex items-center gap-2 mt-1">
              {user?.role_level && (
                <span className={`px-2 py-0.5 rounded text-xs font-medium ${ROLE_COLORS[user.role_level]}`}>
                  {user.role_level}
                </span>
              )}
              <span className="text-gray-500 text-sm">{user?.team_name}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-lg border border-gray-200 p-4">
          <div className="text-2xl font-bold text-gray-900">{projects.length}</div>
          <div className="text-sm text-gray-500">Active Projects</div>
        </div>
        <div className="bg-white rounded-lg border border-gray-200 p-4">
          <div className="flex items-center gap-2">
            <RAGStatusDot status="green" size="lg" />
            <span className="text-2xl font-bold text-gray-900">{ragCounts.green || 0}</span>
          </div>
          <div className="text-sm text-gray-500">Green Updates</div>
        </div>
        <div className="bg-white rounded-lg border border-gray-200 p-4">
          <div className="flex items-center gap-2">
            <RAGStatusDot status="yellow" size="lg" />
            <span className="text-2xl font-bold text-gray-900">{ragCounts.yellow || 0}</span>
          </div>
          <div className="text-sm text-gray-500">Yellow Updates</div>
        </div>
        <div className="bg-white rounded-lg border border-gray-200 p-4">
          <div className="flex items-center gap-2">
            <RAGStatusDot status="red" size="lg" />
            <span className="text-2xl font-bold text-gray-900">{ragCounts.red || 0}</span>
          </div>
          <div className="text-sm text-gray-500">Red Updates</div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Updates */}
        <div className="lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-900">Recent Updates</h2>
            <Link to="/updates" className="text-sm text-indigo-600 hover:text-indigo-700">
              View all
            </Link>
          </div>
          {updatesLoading ? (
            <div className="text-gray-500">Loading...</div>
          ) : recentUpdates.length === 0 ? (
            <div className="bg-white rounded-lg border border-gray-200 p-8 text-center text-gray-500">
              No updates yet. Create your first update!
            </div>
          ) : (
            <div className="space-y-3">
              {recentUpdates.map((update) => (
                <UpdateCard key={update.id} update={update} />
              ))}
            </div>
          )}
        </div>

        {/* Rollups */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-900">Your Rollups</h2>
            <Link to="/rollups" className="text-sm text-indigo-600 hover:text-indigo-700">
              View all
            </Link>
          </div>
          {rollups.length === 0 ? (
            <div className="bg-white rounded-lg border border-gray-200 p-6 text-center text-gray-500">
              No rollups configured yet.
            </div>
          ) : (
            <div className="space-y-2">
              {rollups.map((rollup) => (
                <Link
                  key={rollup.id}
                  to={`/rollups/${rollup.id}`}
                  className="block bg-white rounded-lg border border-gray-200 p-3 hover:shadow-sm hover:border-gray-300 transition-all"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-gray-900">{rollup.name}</span>
                    <span
                      className={`text-xs px-2 py-0.5 rounded-full ${
                        rollup.rollup_type === 'org'
                          ? 'bg-blue-100 text-blue-700'
                          : 'bg-purple-100 text-purple-700'
                      }`}
                    >
                      {rollup.rollup_type === 'org' ? 'Org' : 'Custom'}
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
