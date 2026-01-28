import { Hono } from 'hono';
import type { Env, Variables, Rollup, RollupType, UpdateWithDetails } from '../types';
import { generateId } from '../db/queries';
import { ClaudeService } from '../services/claude';

const rollups = new Hono<{ Bindings: Env; Variables: Variables }>();

// Helper to run AI matching for a custom rollup
async function runRollupMatching(
  db: D1Database,
  apiKey: string,
  rollupId: string,
  criteriaPrompt: string
): Promise<{ matches: number; total_checked: number }> {
  // Fetch recent updates (last 30 days)
  const result = await db.prepare(
    `SELECT u.*,
            p.name as project_name,
            pe.name as author_name,
            pe.role_level as author_role,
            t.name as team_name
     FROM updates u
     JOIN projects p ON u.project_id = p.id
     JOIN people pe ON u.author_id = pe.id
     JOIN teams t ON p.team_id = t.id
     WHERE u.created_at > datetime('now', '-30 days')
     ORDER BY u.created_at DESC
     LIMIT 200`
  ).all();

  const updates = result.results as unknown as UpdateWithDetails[];

  if (updates.length === 0) {
    return { matches: 0, total_checked: 0 };
  }

  // Call Claude to match updates against criteria
  const claude = new ClaudeService(apiKey);
  const matches = await claude.batchMatchUpdates(updates, criteriaPrompt);

  // Clear existing matches
  await db.prepare('DELETE FROM rollup_matches WHERE rollup_id = ?')
    .bind(rollupId)
    .run();

  // Insert new matches
  let matchCount = 0;
  for (const match of matches.filter((m) => m.matches)) {
    const matchId = generateId('match');
    await db.prepare(
      `INSERT INTO rollup_matches (id, rollup_id, update_id, relevance_score)
       VALUES (?, ?, ?, ?)`
    )
      .bind(matchId, rollupId, match.updateId, match.score)
      .run();
    matchCount++;
  }

  return { matches: matchCount, total_checked: updates.length };
}

// Refresh custom rollups that have no matches (called on user switch/login)
rollups.post('/refresh-empty', async (c) => {
  const currentUser = c.get('currentUser');

  // Get all custom rollups for the current user that have no matches
  const result = await c.env.DB.prepare(
    `SELECT r.*
     FROM rollups r
     LEFT JOIN rollup_matches rm ON r.id = rm.rollup_id
     WHERE r.owner_id = ?
       AND r.rollup_type = 'custom'
       AND r.criteria_prompt IS NOT NULL
     GROUP BY r.id
     HAVING COUNT(rm.id) = 0`
  )
    .bind(currentUser.id)
    .all();

  const emptyRollups = result.results as unknown as Rollup[];

  if (emptyRollups.length === 0) {
    return c.json({ refreshed: [], total: 0 });
  }

  // Refresh each empty rollup
  const refreshed: Array<{ rollup_id: string; name: string; matches: number; total_checked: number }> = [];

  for (const rollup of emptyRollups) {
    if (!rollup.criteria_prompt) continue;

    const matchResult = await runRollupMatching(
      c.env.DB,
      c.env.ANTHROPIC_API_KEY,
      rollup.id,
      rollup.criteria_prompt
    );

    refreshed.push({
      rollup_id: rollup.id,
      name: rollup.name,
      ...matchResult,
    });
  }

  return c.json({ refreshed, total: refreshed.length });
});

// List current user's rollups
rollups.get('/', async (c) => {
  const currentUser = c.get('currentUser');

  const result = await c.env.DB.prepare(
    `SELECT r.*
     FROM rollups r
     WHERE r.owner_id = ?
     ORDER BY r.is_default DESC, r.name`
  )
    .bind(currentUser.id)
    .all();

  return c.json({ rollups: result.results });
});

// Get rollup by ID
rollups.get('/:id', async (c) => {
  const { id } = c.req.param();

  const rollup = await c.env.DB.prepare('SELECT * FROM rollups WHERE id = ?')
    .bind(id)
    .first();

  if (!rollup) {
    return c.json({ error: 'Rollup not found' }, 404);
  }

  return c.json({ rollup });
});

// Get updates matching a rollup
rollups.get('/:id/updates', async (c) => {
  const { id } = c.req.param();
  const currentUser = c.get('currentUser');

  const rollup = await c.env.DB.prepare('SELECT * FROM rollups WHERE id = ?')
    .bind(id)
    .first<Rollup>();

  if (!rollup) {
    return c.json({ error: 'Rollup not found' }, 404);
  }

  let updates;

  if (rollup.rollup_type === 'org') {
    // For org rollups, get all updates from people in the user's org tree
    const result = await c.env.DB.prepare(
      `WITH RECURSIVE org_tree AS (
         SELECT id FROM people WHERE id = ?
         UNION ALL
         SELECT p.id FROM people p JOIN org_tree ot ON p.manager_id = ot.id
       )
       SELECT u.*,
              p.name as project_name,
              pe.name as author_name,
              pe.role_level as author_role,
              t.name as team_name
       FROM updates u
       JOIN projects p ON u.project_id = p.id
       JOIN people pe ON u.author_id = pe.id
       JOIN teams t ON p.team_id = t.id
       WHERE pe.id IN (SELECT id FROM org_tree)
       ORDER BY u.created_at DESC
       LIMIT 100`
    )
      .bind(currentUser.id)
      .all();

    updates = result.results;
  } else {
    // For custom rollups, get cached matches
    const result = await c.env.DB.prepare(
      `SELECT u.*,
              p.name as project_name,
              pe.name as author_name,
              pe.role_level as author_role,
              t.name as team_name,
              rm.relevance_score
       FROM rollup_matches rm
       JOIN updates u ON rm.update_id = u.id
       JOIN projects p ON u.project_id = p.id
       JOIN people pe ON u.author_id = pe.id
       JOIN teams t ON p.team_id = t.id
       WHERE rm.rollup_id = ?
       ORDER BY rm.relevance_score DESC, u.created_at DESC
       LIMIT 100`
    )
      .bind(id)
      .all();

    updates = result.results;
  }

  return c.json({ updates, rollup });
});

// Create rollup
rollups.post('/', async (c) => {
  const currentUser = c.get('currentUser');
  const body = await c.req.json<{
    name: string;
    rollup_type: RollupType;
    criteria_prompt?: string;
  }>();

  if (!body.name || !body.rollup_type) {
    return c.json({ error: 'name and rollup_type are required' }, 400);
  }

  if (body.rollup_type === 'custom' && !body.criteria_prompt) {
    return c.json(
      { error: 'criteria_prompt is required for custom rollups' },
      400
    );
  }

  const id = generateId('rollup');

  await c.env.DB.prepare(
    `INSERT INTO rollups (id, owner_id, name, rollup_type, criteria_prompt)
     VALUES (?, ?, ?, ?, ?)`
  )
    .bind(
      id,
      currentUser.id,
      body.name,
      body.rollup_type,
      body.criteria_prompt || null
    )
    .run();

  const rollup = await c.env.DB.prepare('SELECT * FROM rollups WHERE id = ?')
    .bind(id)
    .first<Rollup>();

  // Auto-run matching for custom rollups
  let matchResult = null;
  if (body.rollup_type === 'custom' && body.criteria_prompt) {
    matchResult = await runRollupMatching(
      c.env.DB,
      c.env.ANTHROPIC_API_KEY,
      id,
      body.criteria_prompt
    );
  }

  return c.json({ rollup, initial_matches: matchResult }, 201);
});

// Update rollup
rollups.put('/:id', async (c) => {
  const { id } = c.req.param();
  const currentUser = c.get('currentUser');
  const body = await c.req.json<Partial<Rollup>>();

  const existing = await c.env.DB.prepare('SELECT * FROM rollups WHERE id = ?')
    .bind(id)
    .first<Rollup>();

  if (!existing) {
    return c.json({ error: 'Rollup not found' }, 404);
  }

  if (existing.owner_id !== currentUser.id) {
    return c.json({ error: 'Not authorized to edit this rollup' }, 403);
  }

  const updates: string[] = [];
  const params: (string | number | null)[] = [];

  if (body.name !== undefined) {
    updates.push('name = ?');
    params.push(body.name);
  }
  if (body.criteria_prompt !== undefined) {
    updates.push('criteria_prompt = ?');
    params.push(body.criteria_prompt);
  }

  if (updates.length > 0) {
    updates.push("updated_at = datetime('now')");
    params.push(id);

    await c.env.DB.prepare(
      `UPDATE rollups SET ${updates.join(', ')} WHERE id = ?`
    )
      .bind(...params)
      .run();

    // Clear cached matches if criteria changed
    if (body.criteria_prompt !== undefined) {
      await c.env.DB.prepare('DELETE FROM rollup_matches WHERE rollup_id = ?')
        .bind(id)
        .run();
    }
  }

  const rollup = await c.env.DB.prepare('SELECT * FROM rollups WHERE id = ?')
    .bind(id)
    .first();

  return c.json({ rollup });
});

// Delete rollup
rollups.delete('/:id', async (c) => {
  const { id } = c.req.param();
  const currentUser = c.get('currentUser');

  const existing = await c.env.DB.prepare('SELECT * FROM rollups WHERE id = ?')
    .bind(id)
    .first<Rollup>();

  if (!existing) {
    return c.json({ error: 'Rollup not found' }, 404);
  }

  if (existing.owner_id !== currentUser.id) {
    return c.json({ error: 'Not authorized to delete this rollup' }, 403);
  }

  // Don't allow deleting default rollup
  if (existing.is_default) {
    return c.json({ error: 'Cannot delete default rollup' }, 400);
  }

  await c.env.DB.prepare('DELETE FROM rollups WHERE id = ?').bind(id).run();

  return c.json({ success: true });
});

// Refresh rollup matches (re-run AI matching for custom rollups)
rollups.post('/:id/refresh', async (c) => {
  const { id } = c.req.param();

  const rollup = await c.env.DB.prepare('SELECT * FROM rollups WHERE id = ?')
    .bind(id)
    .first<Rollup>();

  if (!rollup) {
    return c.json({ error: 'Rollup not found' }, 404);
  }

  if (rollup.rollup_type !== 'custom') {
    return c.json({ error: 'Only custom rollups can be refreshed' }, 400);
  }

  if (!rollup.criteria_prompt) {
    return c.json({ error: 'Rollup has no criteria' }, 400);
  }

  const result = await runRollupMatching(
    c.env.DB,
    c.env.ANTHROPIC_API_KEY,
    id,
    rollup.criteria_prompt
  );

  return c.json({
    ...result,
    rollup_id: id,
  });
});

export { rollups as rollupsRoutes };
