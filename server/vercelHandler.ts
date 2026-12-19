import type { Request, Response } from 'express';
import { createApiApp } from './createApiApp';

let cachedApp: ReturnType<typeof createApiApp> | null = null;

function getApp() {
  if (!cachedApp) {
    cachedApp = createApiApp();
  }
  return cachedApp;
}

export default function handler(req: Request, res: Response) {
  try {
    const rawUrl = req.url || '/';
    if (!rawUrl.startsWith('/api') && !rawUrl.startsWith('/uploads')) {
      req.url = `/api${rawUrl.startsWith('/') ? rawUrl : `/${rawUrl}`}`;
    }
    const app = getApp();
    return app(req, res);
  } catch (err) {
    console.error('Vercel API handler error:', err);
    if (!res.headersSent) {
      res.status(500).json({
        error: 'Terjadi kesalahan internal pada server API.',
      });
    }
  }
}
