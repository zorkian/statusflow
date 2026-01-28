import { useState, useRef, useEffect } from 'react';
import { useCurrentUser, useUsers, useSwitchUser } from '../../api/hooks';
import { ROLE_ORDER, ROLE_COLORS } from '../../lib/utils';
import type { Person, RoleLevel } from '../../api/types';

export function UserSwitcher() {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const { data: currentData } = useCurrentUser();
  const { data: usersData } = useUsers();
  const switchUser = useSwitchUser();

  const currentUser = currentData?.user;
  const users = usersData?.users || [];

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Group users by role
  const usersByRole = ROLE_ORDER.reduce(
    (acc, role) => {
      acc[role] = users.filter((u) => u.role_level === role);
      return acc;
    },
    {} as Record<RoleLevel, Person[]>
  );

  const handleSwitch = async (userId: string) => {
    await switchUser.mutateAsync(userId);
    setIsOpen(false);
  };

  if (!currentUser) return null;

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 px-3 py-2 rounded-lg bg-white border border-gray-200 hover:bg-gray-50 transition-colors"
      >
        <span className={`px-2 py-0.5 rounded text-xs font-medium ${ROLE_COLORS[currentUser.role_level]}`}>
          {currentUser.role_level}
        </span>
        <span className="font-medium text-gray-900">{currentUser.name}</span>
        <svg className="w-4 h-4 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-72 bg-white rounded-lg shadow-lg border border-gray-200 z-50 overflow-hidden">
          <div className="px-3 py-2 border-b border-gray-100 bg-amber-50">
            <span className="text-xs font-medium text-amber-800">Mock Auth - Switch User</span>
          </div>
          <div className="max-h-96 overflow-y-auto">
            {ROLE_ORDER.map((role) =>
              usersByRole[role].length > 0 ? (
                <div key={role} className="p-2">
                  <div className="text-xs font-medium text-gray-500 px-2 mb-1">{role}</div>
                  {usersByRole[role].map((user) => (
                    <button
                      key={user.id}
                      onClick={() => handleSwitch(user.id)}
                      disabled={switchUser.isPending}
                      className={`w-full text-left px-2 py-1.5 rounded text-sm hover:bg-gray-100 transition-colors
                        ${user.id === currentUser.id ? 'bg-blue-50 text-blue-700' : 'text-gray-700'}`}
                    >
                      <span className="font-medium">{user.name}</span>
                      {user.team_name && (
                        <span className="text-gray-500 text-xs ml-2">{user.team_name}</span>
                      )}
                    </button>
                  ))}
                </div>
              ) : null
            )}
          </div>
        </div>
      )}
    </div>
  );
}
