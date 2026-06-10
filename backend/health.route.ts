import { Router } from 'express';

export const healthRoute = Router();

healthRoute.get('/', (_req, res) => {
  res.status(200).json({
    status: 'ok',
    service: 'formnotify-api',
    timestamp: new Date().toISOString(),
  });
});
