import { Hono } from 'hono';
import type { Env, Variables, UpdateWithDetails } from '../types';
import { ClaudeService } from '../services/claude';
import { generateId, hashUpdateIds } from '../db/queries';

const ai = new Hono<{ Bindings: Env; Variables: Variables }>();

// Summarize updates
ai.post('/summarize', async (c) => {
  const body = await c.req.json<{
    update_ids: string[];
    rollup_id?: string;
  }>();
  const currentUser = c.get('currentUser');

  if (!body.update_ids || body.update_ids.length === 0) {
    return c.json({ error: 'update_ids are required' }, 400);
  }

  // Fetch updates with details
  const placeholders = body.update_ids.map(() => '?').join(',');
  const result = await c.env.DB.prepare(
    `SELECT u.*,
            p.name as project_name,
            pe.name as author_name,
            pe.role_level as author_role,
            t.name as team_name
     FROM updates u
     JOIN projects p ON u.project_id = p.id
     JOIN people pe ON u.author_id = pe.id
     JOIN teams t ON p.team_id = t.id
     WHERE u.id IN (${placeholders})`
  )
    .bind(...body.update_ids)
    .all();

  const updates = result.results as unknown as UpdateWithDetails[];

  // Get team name for current user
  const teamResult = await c.env.DB.prepare(
    'SELECT name FROM teams WHERE id = ?'
  )
    .bind(currentUser.team_id)
    .first<{ name: string }>();

  const teamName = teamResult?.name || 'your team';

  // Call Claude for summarization
  const claude = new ClaudeService(c.env.ANTHROPIC_API_KEY);
  const summary = await claude.summarizeUpdates(updates, {
    roleName: currentUser.role_level,
    teamName,
  });

  // Cache the summary if rollupId provided
  if (body.rollup_id) {
    const hash = hashUpdateIds(body.update_ids);
    const summaryId = generateId('summary');
    await c.env.DB.prepare(
      `INSERT OR REPLACE INTO summaries (id, rollup_id, summary_text, updates_hash)
       VALUES (?, ?, ?, ?)`
    )
      .bind(summaryId, body.rollup_id, summary, hash)
      .run();
  }

  return c.json({ summary });
});

// Improve/help write an update
ai.post('/improve-update', async (c) => {
  const body = await c.req.json<{
    draft: {
      accomplishments?: string;
      blockers?: string;
      next_steps?: string;
    };
    instruction: string;
  }>();

  if (!body.draft || !body.instruction) {
    return c.json({ error: 'draft and instruction are required' }, 400);
  }

  const claude = new ClaudeService(c.env.ANTHROPIC_API_KEY);
  const improved = await claude.improveUpdate(body.draft, body.instruction);

  return c.json({ improved });
});

// Match updates to criteria (for custom rollups)
ai.post('/match-criteria', async (c) => {
  const body = await c.req.json<{
    update_ids: string[];
    criteria: string;
    rollup_id?: string;
  }>();

  if (!body.update_ids || !body.criteria) {
    return c.json({ error: 'update_ids and criteria are required' }, 400);
  }

  // Fetch updates with details
  const placeholders = body.update_ids.map(() => '?').join(',');
  const result = await c.env.DB.prepare(
    `SELECT u.*,
            p.name as project_name,
            pe.name as author_name,
            pe.role_level as author_role,
            t.name as team_name
     FROM updates u
     JOIN projects p ON u.project_id = p.id
     JOIN people pe ON u.author_id = pe.id
     JOIN teams t ON p.team_id = t.id
     WHERE u.id IN (${placeholders})`
  )
    .bind(...body.update_ids)
    .all();

  const updates = result.results as unknown as UpdateWithDetails[];

  const claude = new ClaudeService(c.env.ANTHROPIC_API_KEY);
  const matches = await claude.batchMatchUpdates(updates, body.criteria);

  // Store matches in rollup_matches if rollup_id provided
  if (body.rollup_id) {
    // Clear existing matches
    await c.env.DB.prepare('DELETE FROM rollup_matches WHERE rollup_id = ?')
      .bind(body.rollup_id)
      .run();

    // Insert new matches
    for (const match of matches.filter((m) => m.matches)) {
      const matchId = generateId('match');
      await c.env.DB.prepare(
        `INSERT INTO rollup_matches (id, rollup_id, update_id, relevance_score)
         VALUES (?, ?, ?, ?)`
      )
        .bind(matchId, body.rollup_id, match.updateId, match.score)
        .run();
    }
  }

  return c.json({ matches });
});

export { ai as aiRoutes };
