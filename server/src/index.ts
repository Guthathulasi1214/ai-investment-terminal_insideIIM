import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { env } from './config/env.js';
import { logger } from './lib/logger.js';
import { errorHandler } from './middleware/errorHandler.js';
import analyzeRouter from './routes/analyze.js';
import healthRouter from './routes/health.js';

const app = express();

// Render (and most PaaS) run behind a reverse proxy — trust the first hop
app.set('trust proxy', 1);

app.use(helmet({ contentSecurityPolicy: false }));

// If ALLOWED_ORIGIN is *, pass it as a string — cors treats arrays differently from a bare wildcard
const corsOrigin = env.ALLOWED_ORIGIN === '*'
  ? '*'
  : env.ALLOWED_ORIGIN.split(',').map((o) => o.trim());

app.use(cors({
  origin: corsOrigin,
  methods: ['GET', 'POST', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Request-ID'],
  credentials: false,
}));


const limiter = rateLimit({
  windowMs: env.RATE_LIMIT_WINDOW_MS,
  max: env.RATE_LIMIT_MAX,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: { message: 'Too many requests. Please wait before trying again.', code: 'RATE_LIMIT_EXCEEDED' },
  },
});

app.use('/api/analyze', limiter);
app.use(express.json({ limit: '10kb' }));

app.use((req, _res, next) => {
  logger.info({ method: req.method, url: req.url, ip: req.ip }, 'Incoming request');
  next();
});

app.use('/api/health', healthRouter);
app.use('/api/analyze', analyzeRouter);

app.use((_req, res) => {
  res.status(404).json({ error: { message: 'Route not found', code: 'NOT_FOUND' } });
});

app.use(errorHandler);

app.listen(env.PORT, () => {
  logger.info(
    { port: env.PORT, env: env.NODE_ENV, llmProvider: env.LLM_PROVIDER, allowedOrigin: env.ALLOWED_ORIGIN },
    `🚀 Investment Research Server running on http://localhost:${env.PORT}`
  );
});

export default app;
