import { Hono } from 'hono';
import type { Env, Variables, Update, RAGStatus } from '../types';
import { generateId } from '../db/queries';

const updates = new Hono<{ Bindings: Env; Variables: Variables }>();

// List updates with filters
updates.get('/', async (c) => {
  const projectId = c.req.query('project_id');
  const authorId = c.req.query('author_id');
  const ragStatus = c.req.query('rag_status');
  const limit = parseInt(c.req.query('limit') || '50');
  const offset = parseInt(c.req.query('offset') || '0');

  let query = `
    SELECT u.*,
           p.name as project_name,
           pe.name as author_name,
           pe.role_level as author_role,
           t.name as team_name
    FROM updates u
    JOIN projects p ON u.project_id = p.id
    JOIN people pe ON u.author_id = pe.id
    JOIN teams t ON p.team_id = t.id
    WHERE 1=1
  `;
  const params: (string | number)[] = [];

  if (projectId) {
    query += ' AND u.project_id = ?';
    params.push(projectId);
  }

  if (authorId) {
    query += ' AND u.author_id = ?';
    params.push(authorId);
  }

  if (ragStatus) {
    query += ' AND u.rag_status = ?';
    params.push(ragStatus);
  }

  query += ' ORDER BY u.created_at DESC LIMIT ? OFFSET ?';
  params.push(limit, offset);

  const result = await c.env.DB.prepare(query).bind(...params).all();

  return c.json({ updates: result.results });
});

// Get update by ID
updates.get('/:id', async (c) => {
  const { id } = c.req.param();

  const update = await c.env.DB.prepare(
    `SELECT u.*,
            p.name as project_name,
            pe.name as author_name,
            pe.role_level as author_role,
            t.name as team_name
     FROM updates u
     JOIN projects p ON u.project_id = p.id
     JOIN people pe ON u.author_id = pe.id
     JOIN teams t ON p.team_id = t.id
     WHERE u.id = ?`
  )
    .bind(id)
    .first();

  if (!update) {
    return c.json({ error: 'Update not found' }, 404);
  }

  return c.json({ update });
});

// Create update
updates.post('/', async (c) => {
  const currentUser = c.get('currentUser');
  const body = await c.req.json<{
    project_id: string;
    accomplishments: string;
    blockers?: string;
    next_steps?: string;
    rag_status: RAGStatus;
  }>();

  if (!body.project_id || !body.accomplishments || !body.rag_status) {
    return c.json(
      { error: 'project_id, accomplishments, and rag_status are required' },
      400
    );
  }

  // Verify project exists
  const project = await c.env.DB.prepare(
    'SELECT id FROM projects WHERE id = ?'
  )
    .bind(body.project_id)
    .first();

  if (!project) {
    return c.json({ error: 'Project not found' }, 404);
  }

  const id = generateId('update');

  await c.env.DB.prepare(
    `INSERT INTO updates (id, project_id, author_id, accomplishments, blockers, next_steps, rag_status)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  )
    .bind(
      id,
      body.project_id,
      currentUser.id,
      body.accomplishments,
      body.blockers || null,
      body.next_steps || null,
      body.rag_status
    )
    .run();

  // Also update the project's updated_at
  await c.env.DB.prepare(
    "UPDATE projects SET updated_at = datetime('now') WHERE id = ?"
  )
    .bind(body.project_id)
    .run();

  const update = await c.env.DB.prepare(
    `SELECT u.*,
            p.name as project_name,
            pe.name as author_name,
            pe.role_level as author_role,
            t.name as team_name
     FROM updates u
     JOIN projects p ON u.project_id = p.id
     JOIN people pe ON u.author_id = pe.id
     JOIN teams t ON p.team_id = t.id
     WHERE u.id = ?`
  )
    .bind(id)
    .first();

  return c.json({ update }, 201);
});

// Update an update
updates.put('/:id', async (c) => {
  const { id } = c.req.param();
  const currentUser = c.get('currentUser');
  const body = await c.req.json<Partial<Update>>();

  const existing = await c.env.DB.prepare(
    'SELECT * FROM updates WHERE id = ?'
  )
    .bind(id)
    .first<Update>();

  if (!existing) {
    return c.json({ error: 'Update not found' }, 404);
  }

  // Only author can edit their update
  if (existing.author_id !== currentUser.id) {
    return c.json({ error: 'Not authorized to edit this update' }, 403);
  }

  const updateFields: string[] = [];
  const params: (string | null)[] = [];

  if (body.accomplishments !== undefined) {
    updateFields.push('accomplishments = ?');
    params.push(body.accomplishments);
  }
  if (body.blockers !== undefined) {
    updateFields.push('blockers = ?');
    params.push(body.blockers);
  }
  if (body.next_steps !== undefined) {
    updateFields.push('next_steps = ?');
    params.push(body.next_steps);
  }
  if (body.rag_status !== undefined) {
    updateFields.push('rag_status = ?');
    params.push(body.rag_status);
  }

  if (updateFields.length > 0) {
    updateFields.push("updated_at = datetime('now')");
    params.push(id);

    await c.env.DB.prepare(
      `UPDATE updates SET ${updateFields.join(', ')} WHERE id = ?`
    )
      .bind(...params)
      .run();
  }

  const update = await c.env.DB.prepare(
    `SELECT u.*,
            p.name as project_name,
            pe.name as author_name,
            pe.role_level as author_role,
            t.name as team_name
     FROM updates u
     JOIN projects p ON u.project_id = p.id
     JOIN people pe ON u.author_id = pe.id
     JOIN teams t ON p.team_id = t.id
     WHERE u.id = ?`
  )
    .bind(id)
    .first();

  return c.json({ update });
});

// Delete update
updates.delete('/:id', async (c) => {
  const { id } = c.req.param();
  const currentUser = c.get('currentUser');

  const existing = await c.env.DB.prepare(
    'SELECT * FROM updates WHERE id = ?'
  )
    .bind(id)
    .first<Update>();

  if (!existing) {
    return c.json({ error: 'Update not found' }, 404);
  }

  // Only author can delete their update
  if (existing.author_id !== currentUser.id) {
    return c.json({ error: 'Not authorized to delete this update' }, 403);
  }

  await c.env.DB.prepare('DELETE FROM updates WHERE id = ?').bind(id).run();

  return c.json({ success: true });
});

export { updates as updatesRoutes };
