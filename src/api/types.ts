// Database types

export type RoleLevel = 'IC' | 'Manager' | 'Director' | 'VP' | 'Exec';
export type RAGStatus = 'red' | 'yellow' | 'green';
export type ProjectStatus = 'active' | 'completed' | 'archived';
export type ProjectVisibility = 'team' | 'org' | 'public';
export type RollupType = 'org' | 'custom';

export interface Team {
  id: string;
  name: string;
  parent_team_id: string | null;
  created_at: string;
}

export interface Person {
  id: string;
  name: string;
  email: string;
  role_level: RoleLevel;
  manager_id: string | null;
  team_id: string;
  created_at: string;
}

export interface Project {
  id: string;
  name: string;
  description: string | null;
  team_id: string;
  status: ProjectStatus;
  visibility: ProjectVisibility;
  created_at: string;
  updated_at: string;
}

export interface Update {
  id: string;
  project_id: string;
  author_id: string;
  accomplishments: string;
  blockers: string | null;
  next_steps: string | null;
  rag_status: RAGStatus;
  created_at: string;
  updated_at: string;
}

export interface UpdateWithDetails extends Update {
  project_name: string;
  author_name: string;
  author_role: RoleLevel;
  team_name: string;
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

export interface RollupMatch {
  id: string;
  rollup_id: string;
  update_id: string;
  relevance_score: number | null;
  matched_at: string;
}

export interface Summary {
  id: string;
  rollup_id: string;
  summary_text: string;
  updates_hash: string;
  generated_at: string;
}

// API types

export interface Env {
  DB: D1Database;
  ANTHROPIC_API_KEY: string;
  ASSETS: Fetcher;
}

export interface Variables {
  currentUser: Person;
}
