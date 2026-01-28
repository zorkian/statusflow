-- Teams (org hierarchy)
CREATE TABLE teams (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    parent_team_id TEXT REFERENCES teams(id),
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX idx_teams_parent ON teams(parent_team_id);

-- People (users in the org)
CREATE TABLE people (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    role_level TEXT NOT NULL CHECK (role_level IN ('IC', 'Manager', 'Director', 'VP', 'Exec')),
    manager_id TEXT REFERENCES people(id),
    team_id TEXT NOT NULL REFERENCES teams(id),
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX idx_people_manager ON people(manager_id);
CREATE INDEX idx_people_team ON people(team_id);
CREATE INDEX idx_people_role ON people(role_level);

-- Projects
CREATE TABLE projects (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    description TEXT,
    team_id TEXT NOT NULL REFERENCES teams(id),
    status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'completed', 'archived')),
    visibility TEXT NOT NULL DEFAULT 'org' CHECK (visibility IN ('team', 'org', 'public')),
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX idx_projects_team ON projects(team_id);
CREATE INDEX idx_projects_status ON projects(status);

-- Status Updates
CREATE TABLE updates (
    id TEXT PRIMARY KEY,
    project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    author_id TEXT NOT NULL REFERENCES people(id),
    accomplishments TEXT NOT NULL,
    blockers TEXT,
    next_steps TEXT,
    rag_status TEXT NOT NULL CHECK (rag_status IN ('red', 'yellow', 'green')),
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX idx_updates_project ON updates(project_id);
CREATE INDEX idx_updates_author ON updates(author_id);
CREATE INDEX idx_updates_rag ON updates(rag_status);
CREATE INDEX idx_updates_created ON updates(created_at DESC);

-- Rollups (saved views/queries)
CREATE TABLE rollups (
    id TEXT PRIMARY KEY,
    owner_id TEXT NOT NULL REFERENCES people(id),
    name TEXT NOT NULL,
    rollup_type TEXT NOT NULL CHECK (rollup_type IN ('org', 'custom')),
    criteria_prompt TEXT,
    is_default INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX idx_rollups_owner ON rollups(owner_id);
CREATE INDEX idx_rollups_type ON rollups(rollup_type);

-- Rollup matches (cached AI-matched updates for custom rollups)
CREATE TABLE rollup_matches (
    id TEXT PRIMARY KEY,
    rollup_id TEXT NOT NULL REFERENCES rollups(id) ON DELETE CASCADE,
    update_id TEXT NOT NULL REFERENCES updates(id) ON DELETE CASCADE,
    relevance_score REAL,
    matched_at TEXT NOT NULL DEFAULT (datetime('now')),
    UNIQUE(rollup_id, update_id)
);

CREATE INDEX idx_rollup_matches_rollup ON rollup_matches(rollup_id);
CREATE INDEX idx_rollup_matches_update ON rollup_matches(update_id);

-- AI Summaries cache
CREATE TABLE summaries (
    id TEXT PRIMARY KEY,
    rollup_id TEXT NOT NULL REFERENCES rollups(id) ON DELETE CASCADE,
    summary_text TEXT NOT NULL,
    updates_hash TEXT NOT NULL,
    generated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX idx_summaries_rollup ON summaries(rollup_id);
