import { createMiddleware } from 'hono/factory';
import type { Env, Variables } from '../types';

export const errorMiddleware = createMiddleware<{
  Bindings: Env;
  Variables: Variables;
}>(async (c, next) => {
  try {
    await next();
  } catch (err) {
    console.error('API Error:', err);

    if (err instanceof Error) {
      return c.json({ error: err.message }, 500);
    }

    return c.json({ error: 'Internal server error' }, 500);
  }
});
