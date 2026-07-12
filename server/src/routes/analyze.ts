

import { Router, type Request, type Response } from 'express';
import { z } from 'zod';
import crypto from 'crypto';
import { investmentGraph } from '../graph/index.js';
import { logger } from '../lib/logger.js';
import { NODE_LABELS, SSE_EVENTS } from '../config/constants.js';
import type { AgentState } from '../graph/state.js';

const router = Router();

// Request validation schema

const AnalyzeRequestSchema = z.object({
  companyName: z
    .string()
    .min(1, 'companyName is required')
    .max(200, 'companyName too long')
    .trim(),
});

// SSE helper functions

function writeSSEEvent(res: Response, event: string, data: unknown): void {
  if (res.writableEnded) return;
  res.write(`event: ${event}\n`);
  res.write(`data: ${JSON.stringify(data)}\n\n`);
  // Force flush for nginx / proxies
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

// POST /api/analyze

router.post('/', async (req: Request, res: Response) => {
  const requestId = crypto.randomUUID();
  const log = logger.child({ requestId, route: 'analyze' });

  // Parse and validate body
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

  // Set SSE headers BEFORE any async work
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no'); // Disable nginx buffering
  res.flushHeaders();

  // Heartbeat to keep connection alive during long operations
  const heartbeatInterval = startHeartbeat(res);

  // Track client disconnection and abort LangGraph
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
    // Array fields that use append reducers in AgentState — must be concatenated on accumulation
    const ARRAY_FIELDS = new Set(['agentExecutionLog', 'researchTimeline', 'citations']);
    // Error field uses merge reducer
    const MERGE_FIELDS = new Set(['errors', 'tokenUsage']);

    // Track which nodes have already been emitted (updates mode can emit a node multiple times)
    const emittedNodes = new Set<string>();

    // Use "updates" mode: each chunk = { nodeName: partialStateUpdate }
    // We accumulate partial updates to reconstruct full state at the end
    const accumulatedState: Record<string, unknown> = { ...initialState };

    const stream = await investmentGraph.stream(initialState, {
      streamMode: 'updates',
      signal: abortController.signal,
    });

    log.info({ companyName }, 'graph.stream() started — waiting for node updates');

    for await (const chunk of stream) {
      if (clientDisconnected) break;

      // Log the raw node names in this chunk so we can see exactly what LangGraph emits
      const nodeNames = Object.keys(chunk as Record<string, unknown>);
      log.info({ chunk: nodeNames }, 'graph.stream() chunk received');

      // Each chunk has one or more node names as keys
      for (const [nodeName, stateUpdate] of Object.entries(chunk as Record<string, unknown>)) {
        if (clientDisconnected) break;

        // Merge update into accumulated state with proper reducer semantics
        if (stateUpdate && typeof stateUpdate === 'object') {
          for (const [key, value] of Object.entries(stateUpdate as Record<string, unknown>)) {
            if (ARRAY_FIELDS.has(key) && Array.isArray(value)) {
              // Append reducer: concat arrays
              const existing = Array.isArray(accumulatedState[key]) ? (accumulatedState[key] as unknown[]) : [];
              // For citations: deduplicate by URL
              if (key === 'citations') {
                const seen = new Set(existing.map((c: any) => c.url));
                const novel = (value as any[]).filter((c: any) => !seen.has(c.url));
                accumulatedState[key] = [...existing, ...novel];
              } else {
                accumulatedState[key] = [...existing, ...value];
              }
            } else if (MERGE_FIELDS.has(key) && value && typeof value === 'object') {
              // Merge reducer: spread objects
              accumulatedState[key] = { ...(accumulatedState[key] as object ?? {}), ...(value as object) };
            } else {
              // Last-write-wins for scalar and structured fields
              accumulatedState[key] = value;
            }
          }
        }

        const label = NODE_LABELS[nodeName] ?? nodeName;
        const isFirstEmit = !emittedNodes.has(nodeName);
        emittedNodes.add(nodeName);

        // Extract per-agent duration from the execution log in this state update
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

      // If the graph exited early (no finalReport), log the reason so Render logs surface it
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

      // Emit final done event with fully accumulated state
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
