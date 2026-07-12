
import { Router, type Request, type Response } from 'express';
import { z } from 'zod';
import crypto from 'crypto';
import { investmentGraph } from '../graph/index.js';
import { logger } from '../lib/logger.js';
import { NODE_LABELS, SSE_EVENTS } from '../config/constants.js';
import type { AgentState } from '../graph/state.js';

const router = Router();

const AnalyzeRequestSchema = z.object({
  companyName: z
    .string()
    .min(1, 'companyName is required')
    .max(200, 'companyName too long')
    .trim(),
});

function writeSSEEvent(res: Response, event: string, data: unknown): void {
  if (res.writableEnded) return;
  res.write(`event: ${event}\n`);
  res.write(`data: ${JSON.stringify(data)}\n\n`);
  // Flush for proxies
  if (typeof (res as any).flush === 'function') {
    (res as any).flush();
  }
}

function startHeartbeat(res: Response): NodeJS.Timeout {
  return setInterval(() => {
    if (!res.writableEnded) {
      res.write(': heartbeat\n\n');
    }
  }, 15_000);
}

router.post('/', async (req: Request, res: Response) => {
  const requestId = crypto.randomUUID();
  const log = logger.child({ requestId, route: 'analyze' });

  const parsed = AnalyzeRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: { message: parsed.error.errors[0]?.message ?? 'Invalid request', code: 'VALIDATION_ERROR' },
    });
    return;
  }

  const { companyName } = parsed.data;
  const sessionId = requestId;
  const startedAt = Date.now();

  log.info({ companyName }, 'Analysis request received');

  // Set SSE headers
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no'); // disable nginx buffering
  res.flushHeaders();

  const heartbeatInterval = startHeartbeat(res);

  let clientDisconnected = false;
  const abortController = new AbortController();
  
  res.on('close', () => {
    clientDisconnected = true;
    clearInterval(heartbeatInterval);
    abortController.abort();
    log.info({ companyName }, 'Client disconnected');
  });

  const initialState: Partial<AgentState> = {
    companyName,
    sessionId,
    executionStartedAt: new Date().toISOString(),
  };

  try {
    // Handle reducers
    const ARRAY_FIELDS = new Set(['agentExecutionLog', 'researchTimeline', 'citations']);
    const MERGE_FIELDS = new Set(['errors', 'tokenUsage']);

    // Track emitted nodes
    const emittedNodes = new Set<string>();

    const accumulatedState: Record<string, unknown> = { ...initialState };

    const stream = await investmentGraph.stream(initialState, {
      streamMode: 'updates',
      signal: abortController.signal,
    });

    log.info({ companyName }, 'graph.stream() started — waiting for node updates');

    for await (const chunk of stream) {
      if (clientDisconnected) break;

      const nodeNames = Object.keys(chunk as Record<string, unknown>);
      log.info({ chunk: nodeNames }, 'graph.stream() chunk received');

      for (const [nodeName, stateUpdate] of Object.entries(chunk as Record<string, unknown>)) {
        if (clientDisconnected) break;

        if (stateUpdate && typeof stateUpdate === 'object') {
          for (const [key, value] of Object.entries(stateUpdate as Record<string, unknown>)) {
            if (ARRAY_FIELDS.has(key) && Array.isArray(value)) {
              const existing = Array.isArray(accumulatedState[key]) ? (accumulatedState[key] as unknown[]) : [];
              if (key === 'citations') {
                // Dedup citations
                const seen = new Set(existing.map((c: any) => c.url));
                const novel = (value as any[]).filter((c: any) => !seen.has(c.url));
                accumulatedState[key] = [...existing, ...novel];
              } else {
                accumulatedState[key] = [...existing, ...value];
              }
            } else if (MERGE_FIELDS.has(key) && value && typeof value === 'object') {
              accumulatedState[key] = { ...(accumulatedState[key] as object ?? {}), ...(value as object) };
            } else {
              accumulatedState[key] = value;
            }
          }
        }

        const label = NODE_LABELS[nodeName] ?? nodeName;
        const isFirstEmit = !emittedNodes.has(nodeName);
        emittedNodes.add(nodeName);

        // Get duration
        let durationMs: number | null = null;
        if (stateUpdate && typeof stateUpdate === 'object') {
          const logEntries = (stateUpdate as any).agentExecutionLog;
          if (Array.isArray(logEntries) && logEntries.length > 0) {
            const lastEntry = logEntries[logEntries.length - 1];
            if (lastEntry?.durationMs != null) {
              durationMs = lastEntry.durationMs;
            }
          }
        }

        log.info({ nodeName, isFirstEmit, durationMs }, 'Node update received');

        writeSSEEvent(res, SSE_EVENTS.NODE_COMPLETE, {
          type: SSE_EVENTS.NODE_COMPLETE,
          node: nodeName,
          label,
          durationMs,
          data: stateUpdate,
          timestamp: new Date().toISOString(),
        });
      }
    }

    if (!clientDisconnected) {
      const executionTimeMs = Date.now() - startedAt;
      const finalState = accumulatedState as any;

      if (!finalState.finalReport) {
        log.warn(
          {
            companyName,
            isAmbiguous: finalState.isAmbiguous,
            isUnresolvable: finalState.isUnresolvable,
            hasCompanyProfile: !!finalState.companyProfile,
            errors: finalState.errors,
          },
          'Graph exited without a finalReport — identifyCompany may have failed or returned ambiguous/unresolvable'
        );
      }

      writeSSEEvent(res, SSE_EVENTS.DONE, {
        type: SSE_EVENTS.DONE,
        result: accumulatedState,
        timestamp: new Date().toISOString(),
        executionTimeMs,
      });

      log.info(
        {
          companyName,
          executionTimeMs,
          recommendation: (accumulatedState as any).investmentDecision?.recommendation,
        },
        'Analysis complete'
      );
    }
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Analysis failed';
    log.error({ err, companyName }, 'Analysis error');

    if (!clientDisconnected && !res.writableEnded) {
      writeSSEEvent(res, SSE_EVENTS.NODE_ERROR, {
        type: SSE_EVENTS.NODE_ERROR,
        message,
        code: 'ANALYSIS_ERROR',
        timestamp: new Date().toISOString(),
      });
    }
  } finally {
    clearInterval(heartbeatInterval);
    if (!res.writableEnded) {
      res.end();
    }
  }
});

export default router;
