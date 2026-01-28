import { Hono } from 'hono';
import type { Env, Variables } from '../types';

const people = new Hono<{ Bindings: Env; Variables: Variables }>();

// List all people with optional filters
people.get('/', async (c) => {
  const teamId = c.req.query('team_id');
  const roleLevel = c.req.query('role_level');

  let query = `
    SELECT p.*, t.name as team_name
    FROM people p
    JOIN teams t ON p.team_id = t.id
    WHERE 1=1
  `;
  const params: string[] = [];

  if (teamId) {
    query += ' AND p.team_id = ?';
    params.push(teamId);
  }

  if (roleLevel) {
    query += ' AND p.role_level = ?';
    params.push(roleLevel);
  }

  query += ' ORDER BY p.name';

  const result = await c.env.DB.prepare(query).bind(...params).all();

  return c.json({ people: result.results });
});

// Get person by ID
people.get('/:id', async (c) => {
  const { id } = c.req.param();

  const person = await c.env.DB.prepare(
    `SELECT p.*, t.name as team_name
     FROM people p
     JOIN teams t ON p.team_id = t.id
     WHERE p.id = ?`
  )
    .bind(id)
    .first();

  if (!person) {
    return c.json({ error: 'Person not found' }, 404);
  }

  return c.json({ person });
});

// Get direct reports for a person
people.get('/:id/directs', async (c) => {
  const { id } = c.req.param();

  const result = await c.env.DB.prepare(
    `SELECT p.*, t.name as team_name
     FROM people p
     JOIN teams t ON p.team_id = t.id
     WHERE p.manager_id = ?
     ORDER BY p.name`
  )
    .bind(id)
    .all();

  return c.json({ directs: result.results });
});

// Get full org tree under a person (recursive)
people.get('/:id/org', async (c) => {
  const { id } = c.req.param();

  // SQLite recursive CTE to get all reports
  const result = await c.env.DB.prepare(
    `WITH RECURSIVE org_tree AS (
       SELECT p.*, 0 as depth
       FROM people p
       WHERE p.id = ?

       UNION ALL

       SELECT p.*, ot.depth + 1
       FROM people p
       JOIN org_tree ot ON p.manager_id = ot.id
     )
     SELECT ot.*, t.name as team_name
     FROM org_tree ot
     JOIN teams t ON ot.team_id = t.id
     ORDER BY ot.depth, ot.name`
  )
    .bind(id)
    .all();

  return c.json({ org: result.results });
});

export { people as peopleRoutes };
