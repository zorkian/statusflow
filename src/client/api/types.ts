// Re-export types for client use
export type RoleLevel = 'IC' | 'Manager' | 'Director' | 'VP' | 'Exec';
export type RAGStatus = 'red' | 'yellow' | 'green';
export type ProjectStatus = 'active' | 'completed' | 'archived';
export type RollupType = 'org' | 'custom';

export interface Person {
  id: string;
  name: string;
  email: string;
  role_level: RoleLevel;
  manager_id: string | null;
  team_id: string;
  team_name?: string;
  created_at: string;
}

export interface Team {
  id: string;
  name: string;
  parent_team_id: string | null;
  parent_team_name?: string;
}

export interface Project {
  id: string;
  name: string;
  description: string | null;
  team_id: string;
  team_name?: string;
  status: ProjectStatus;
  visibility: string;
  update_count?: number;
  latest_rag?: RAGStatus;
  created_at: string;
  updated_at: string;
}

export interface Update {
  id: string;
  project_id: string;
  project_name?: string;
  author_id: string;
  author_name?: string;
  author_role?: RoleLevel;
  team_name?: string;
  accomplishments: string;
  blockers: string | null;
  next_steps: string | null;
  rag_status: RAGStatus;
  relevance_score?: number;
  created_at: string;
  updated_at: string;
}

export interface Rollup {
  id: string;
  owner_id: string;
  name: string;
  rollup_type: RollupType;
  criteria_prompt: string | null;
  is_default: number;
  created_at: string;
  updated_at: string;
}
