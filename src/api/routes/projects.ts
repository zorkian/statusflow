import { Hono } from 'hono';
import type { Env, Variables, Project } from '../types';
import { generateId } from '../db/queries';

const projects = new Hono<{ Bindings: Env; Variables: Variables }>();

// List projects
projects.get('/', async (c) => {
  const teamId = c.req.query('team_id');
  const status = c.req.query('status');

  let query = `
    SELECT p.*, t.name as team_name,
           (SELECT COUNT(*) FROM updates u WHERE u.project_id = p.id) as update_count,
           (SELECT u.rag_status FROM updates u WHERE u.project_id = p.id ORDER BY u.created_at DESC LIMIT 1) as latest_rag
    FROM projects p
    JOIN teams t ON p.team_id = t.id
    WHERE 1=1
  `;
  const params: string[] = [];

  if (teamId) {
    query += ' AND p.team_id = ?';
    params.push(teamId);
  }

  if (status) {
    query += ' AND p.status = ?';
    params.push(status);
  }

  query += ' ORDER BY p.updated_at DESC';

  const result = await c.env.DB.prepare(query).bind(...params).all();

  return c.json({ projects: result.results });
});

// Get project by ID
projects.get('/:id', async (c) => {
  const { id } = c.req.param();

  const project = await c.env.DB.prepare(
    `SELECT p.*, t.name as team_name
     FROM projects p
     JOIN teams t ON p.team_id = t.id
     WHERE p.id = ?`
  )
    .bind(id)
    .first();

  if (!project) {
    return c.json({ error: 'Project not found' }, 404);
  }

  return c.json({ project });
});

// Create project
projects.post('/', async (c) => {
  const currentUser = c.get('currentUser');
  const body = await c.req.json<{
    name: string;
    description?: string;
    team_id?: string;
  }>();

  if (!body.name) {
    return c.json({ error: 'Name is required' }, 400);
  }

  const id = generateId('proj');
  const teamId = body.team_id || currentUser.team_id;

  await c.env.DB.prepare(
    `INSERT INTO projects (id, name, description, team_id)
     VALUES (?, ?, ?, ?)`
  )
    .bind(id, body.name, body.description || null, teamId)
    .run();

  const project = await c.env.DB.prepare(
    `SELECT p.*, t.name as team_name
     FROM projects p
     JOIN teams t ON p.team_id = t.id
     WHERE p.id = ?`
  )
    .bind(id)
    .first();

  return c.json({ project }, 201);
});

// Update project
projects.put('/:id', async (c) => {
  const { id } = c.req.param();
  const body = await c.req.json<Partial<Project>>();

  const existing = await c.env.DB.prepare(
    'SELECT * FROM projects WHERE id = ?'
  )
    .bind(id)
    .first();

  if (!existing) {
    return c.json({ error: 'Project not found' }, 404);
  }

  const updates: string[] = [];
  const params: (string | null)[] = [];

  if (body.name !== undefined) {
    updates.push('name = ?');
    params.push(body.name);
  }
  if (body.description !== undefined) {
    updates.push('description = ?');
    params.push(body.description);
  }
  if (body.status !== undefined) {
    updates.push('status = ?');
    params.push(body.status);
  }
  if (body.team_id !== undefined) {
    updates.push('team_id = ?');
    params.push(body.team_id);
  }

  if (updates.length > 0) {
    updates.push("updated_at = datetime('now')");
    params.push(id);

    await c.env.DB.prepare(
      `UPDATE projects SET ${updates.join(', ')} WHERE id = ?`
    )
      .bind(...params)
      .run();
  }

  const project = await c.env.DB.prepare(
    `SELECT p.*, t.name as team_name
     FROM projects p
     JOIN teams t ON p.team_id = t.id
     WHERE p.id = ?`
  )
    .bind(id)
    .first();

  return c.json({ project });
});

// Delete (archive) project
projects.delete('/:id', async (c) => {
  const { id } = c.req.param();

  await c.env.DB.prepare(
    "UPDATE projects SET status = 'archived', updated_at = datetime('now') WHERE id = ?"
  )
    .bind(id)
    .run();

  return c.json({ success: true });
});

export { projects as projectsRoutes };
