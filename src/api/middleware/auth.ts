import { createMiddleware } from 'hono/factory';
import { getCookie } from 'hono/cookie';
import type { Env, Variables, Person } from '../types';

const MOCK_USER_COOKIE = 'statusflow_mock_user';
const DEFAULT_USER_ID = 'user-ic-1';

export const authMiddleware = createMiddleware<{
  Bindings: Env;
  Variables: Variables;
}>(async (c, next) => {
  // Get mock user ID from header (for API testing) or cookie
  const mockUserId =
    c.req.header('X-Mock-User-Id') ||
    getCookie(c, MOCK_USER_COOKIE) ||
    DEFAULT_USER_ID;

  // Fetch user from DB
  const user = await c.env.DB.prepare(
    'SELECT * FROM people WHERE id = ?'
  )
    .bind(mockUserId)
    .first<Person>();

  if (!user) {
    // Fall back to default user if cookie is stale
    const defaultUser = await c.env.DB.prepare(
      'SELECT * FROM people WHERE id = ?'
    )
      .bind(DEFAULT_USER_ID)
      .first<Person>();

    if (!defaultUser) {
      return c.json({ error: 'No users found in database' }, 500);
    }

    c.set('currentUser', defaultUser);
  } else {
    c.set('currentUser', user);
  }

  await next();
});

// Helper to set the mock user cookie
export function setMockUserCookie(
  c: { header: (name: string, value: string) => void },
  userId: string
) {
  // Set cookie via header for Hono
  const cookie = `${MOCK_USER_COOKIE}=${userId}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${60 * 60 * 24 * 30}`;
  c.header('Set-Cookie', cookie);
}
