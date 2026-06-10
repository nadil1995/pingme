import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { submitRoute } from './submit.route';
import { healthRoute } from './health.route';
import { rateLimiter } from './middleware';

const app = express();
const PORT = process.env.PORT || 3001;

// Security middleware
app.use(helmet());
app.use(cors({
  origin: process.env.ALLOWED_ORIGINS?.split(',') || '*',
  methods: ['POST', 'GET'],
}));
app.use(express.json({ limit: '10kb' })); // Limit payload size

// Rate limiting on all routes
app.use(rateLimiter);

// Routes
app.use('/health', healthRoute);
app.use('/api', submitRoute);

// 404 handler
app.use((_req, res) => {
  res.status(404).json({ error: 'Not found' });
});

// Global error handler — never expose stack traces
app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error(JSON.stringify({ level: 'error', message: err.message, timestamp: new Date().toISOString() }));
  res.status(500).json({ error: 'Internal server error' });
});

app.listen(PORT, () => {
  console.log(JSON.stringify({ level: 'info', message: `FormNotify API running on port ${PORT}`, timestamp: new Date().toISOString() }));
});

export default app;
