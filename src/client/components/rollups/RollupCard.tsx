import { Link } from 'react-router-dom';
import type { Rollup } from '../../api/types';

interface RollupCardProps {
  rollup: Rollup;
}

export function RollupCard({ rollup }: RollupCardProps) {
  return (
    <Link
      to={`/rollups/${rollup.id}`}
      className="block bg-white rounded-lg border border-gray-200 p-4 hover:shadow-md hover:border-gray-300 transition-all"
    >
      <div className="flex items-start justify-between gap-2">
        <h3 className="font-semibold text-gray-900">{rollup.name}</h3>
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

      {rollup.criteria_prompt && (
        <p className="mt-2 text-sm text-gray-600 line-clamp-2">{rollup.criteria_prompt}</p>
      )}

      {rollup.is_default === 1 && (
        <div className="mt-2">
          <span className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded">Default</span>
        </div>
      )}
    </Link>
  );
}
