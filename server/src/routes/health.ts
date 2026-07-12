

import { Router } from 'express';
import { env } from '../config/env.js';

const router = Router();

const startTime = Date.now();

router.get('/', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'investment-research-server',
    llmProvider: env.LLM_PROVIDER,
    uptimeSeconds: Math.floor((Date.now() - startTime) / 1000),
    timestamp: new Date().toISOString(),
  });
});

export default router;
