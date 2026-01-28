import { useEffect, useRef } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from './client';
import type { Person, Project, Update, Rollup, RAGStatus, RollupType } from './types';

// ============ Auth Hooks ============

export function useCurrentUser() {
  return useQuery({
    queryKey: ['auth', 'me'],
    queryFn: () => apiClient<{ user: Person }>('/auth/me'),
  });
}

export function useUsers() {
  return useQuery({
    queryKey: ['auth', 'users'],
    queryFn: () => apiClient<{ users: Person[] }>('/auth/users'),
  });
}

export function useSwitchUser() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (userId: string) =>
      apiClient<{ user: Person }>(`/auth/switch/${userId}`, { method: 'POST' }),
    onSuccess: async () => {
      // Invalidate all queries when user switches
      queryClient.invalidateQueries();
      // Automatically refresh empty rollups for the new user
      try {
        const result = await apiClient<{
          refreshed: Array<{ rollup_id: string; name: string; matches: number; total_checked: number }>;
          total: number;
        }>('/rollups/refresh-empty', { method: 'POST' });
        // Invalidate rollup updates for each refreshed rollup
        for (const refreshed of result.refreshed) {
          queryClient.invalidateQueries({ queryKey: ['rollups', refreshed.rollup_id, 'updates'] });
        }
      } catch {
        // Silently fail - this is a background optimization
      }
    },
  });
}

// ============ Project Hooks ============

export function useProjects(filters?: { team_id?: string; status?: string }) {
  const params = new URLSearchParams();
  if (filters?.team_id) params.set('team_id', filters.team_id);
  if (filters?.status) params.set('status', filters.status);
  const query = params.toString();

  return useQuery({
    queryKey: ['projects', filters],
    queryFn: () => apiClient<{ projects: Project[] }>(`/projects${query ? `?${query}` : ''}`),
  });
}

export function useProject(id: string) {
  return useQuery({
    queryKey: ['projects', id],
    queryFn: () => apiClient<{ project: Project }>(`/projects/${id}`),
    enabled: !!id,
  });
}

export function useCreateProject() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: { name: string; description?: string; team_id?: string }) =>
      apiClient<{ project: Project }>('/projects', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['projects'] });
    },
  });
}

export function useUpdateProject() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...data }: { id: string } & Partial<Project>) =>
      apiClient<{ project: Project }>(`/projects/${id}`, {
        method: 'PUT',
        body: JSON.stringify(data),
      }),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['projects'] });
      queryClient.invalidateQueries({ queryKey: ['projects', variables.id] });
    },
  });
}

// ============ Update Hooks ============

export function useUpdates(filters?: {
  project_id?: string;
  author_id?: string;
  rag_status?: RAGStatus;
}) {
  const params = new URLSearchParams();
  if (filters?.project_id) params.set('project_id', filters.project_id);
  if (filters?.author_id) params.set('author_id', filters.author_id);
  if (filters?.rag_status) params.set('rag_status', filters.rag_status);
  const query = params.toString();

  return useQuery({
    queryKey: ['updates', filters],
    queryFn: () => apiClient<{ updates: Update[] }>(`/updates${query ? `?${query}` : ''}`),
  });
}

export function useCreateUpdate() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: {
      project_id: string;
      accomplishments: string;
      blockers?: string;
      next_steps?: string;
      rag_status: RAGStatus;
    }) =>
      apiClient<{ update: Update }>('/updates', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['updates'] });
      queryClient.invalidateQueries({ queryKey: ['projects'] });
      queryClient.invalidateQueries({ queryKey: ['rollups'] });
    },
  });
}

export function useUpdateUpdate() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...data }: { id: string } & Partial<Update>) =>
      apiClient<{ update: Update }>(`/updates/${id}`, {
        method: 'PUT',
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['updates'] });
    },
  });
}

export function useDeleteUpdate() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      apiClient<{ success: boolean }>(`/updates/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['updates'] });
    },
  });
}

// ============ Rollup Hooks ============

export function useRollups() {
  return useQuery({
    queryKey: ['rollups'],
    queryFn: () => apiClient<{ rollups: Rollup[] }>('/rollups'),
  });
}

export function useRollup(id: string) {
  return useQuery({
    queryKey: ['rollups', id],
    queryFn: () => apiClient<{ rollup: Rollup }>(`/rollups/${id}`),
    enabled: !!id,
  });
}

export function useRollupUpdates(id: string) {
  return useQuery({
    queryKey: ['rollups', id, 'updates'],
    queryFn: () => apiClient<{ updates: Update[]; rollup: Rollup }>(`/rollups/${id}/updates`),
    enabled: !!id,
  });
}

export function useCreateRollup() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: { name: string; rollup_type: RollupType; criteria_prompt?: string }) =>
      apiClient<{ rollup: Rollup }>('/rollups', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['rollups'] });
    },
  });
}

export function useDeleteRollup() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      apiClient<{ success: boolean }>(`/rollups/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['rollups'] });
    },
  });
}

export function useRefreshRollup() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      apiClient<{ matches: number; total_checked: number; rollup_id: string }>(
        `/rollups/${id}/refresh`,
        { method: 'POST' }
      ),
    onSuccess: (_, id) => {
      queryClient.invalidateQueries({ queryKey: ['rollups', id, 'updates'] });
    },
  });
}

export function useRefreshEmptyRollups() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () =>
      apiClient<{
        refreshed: Array<{ rollup_id: string; name: string; matches: number; total_checked: number }>;
        total: number;
      }>('/rollups/refresh-empty', { method: 'POST' }),
    onSuccess: (data) => {
      // Invalidate rollup updates for each refreshed rollup
      for (const result of data.refreshed) {
        queryClient.invalidateQueries({ queryKey: ['rollups', result.rollup_id, 'updates'] });
      }
    },
  });
}

// Hook to automatically refresh empty rollups on initial app load
export function useAutoRefreshEmptyRollups() {
  const { data: userData } = useCurrentUser();
  const refreshEmptyRollups = useRefreshEmptyRollups();
  const lastUserId = useRef<string | null>(null);

  useEffect(() => {
    const userId = userData?.user?.id;
    // Only trigger when we have a user and it's the first load (not a switch, which is handled by useSwitchUser)
    if (userId && lastUserId.current === null) {
      lastUserId.current = userId;
      refreshEmptyRollups.mutate();
    }
  }, [userData?.user?.id, refreshEmptyRollups]);
}

// ============ AI Hooks ============

export function useSummarizeUpdates() {
  return useMutation({
    mutationFn: (data: { update_ids: string[]; rollup_id?: string }) =>
      apiClient<{ summary: string }>('/ai/summarize', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
  });
}

export function useImproveUpdate() {
  return useMutation({
    mutationFn: (data: {
      draft: { accomplishments?: string; blockers?: string; next_steps?: string };
      instruction: string;
    }) =>
      apiClient<{ improved: { accomplishments?: string; blockers?: string; next_steps?: string } }>(
        '/ai/improve-update',
        {
          method: 'POST',
          body: JSON.stringify(data),
        }
      ),
  });
}
