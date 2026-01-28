import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { logger } from 'hono/logger';

import { authMiddleware } from './api/middleware/auth';
import { errorMiddleware } from './api/middleware/error';
import { authRoutes } from './api/routes/auth';
import { peopleRoutes } from './api/routes/people';
import { teamsRoutes } from './api/routes/teams';
import { projectsRoutes } from './api/routes/projects';
import { updatesRoutes } from './api/routes/updates';
import { rollupsRoutes } from './api/routes/rollups';
import { aiRoutes } from './api/routes/ai';
import type { Env, Variables } from './api/types';

const app = new Hono<{ Bindings: Env; Variables: Variables }>();

// Global middleware
app.use('*', logger());
app.use('/api/*', cors());
app.use('/api/*', errorMiddleware);
app.use('/api/*', authMiddleware);

// API routes
app.route('/api/auth', authRoutes);
app.route('/api/people', peopleRoutes);
app.route('/api/teams', teamsRoutes);
app.route('/api/projects', projectsRoutes);
app.route('/api/updates', updatesRoutes);
app.route('/api/rollups', rollupsRoutes);
app.route('/api/ai', aiRoutes);

// Health check
app.get('/api/health', (c) => c.json({ status: 'ok' }));

// Serve SPA for non-API routes
app.get('*', async (c) => {
  return c.env.ASSETS.fetch(c.req.raw);
});

export default app;
