/// <reference types="vite/client" />
// handle sse stream and race conditions

import { useCallback, useRef } from 'react';
import { useAnalysisStore } from '../store/analysisStore';
import type { SSEEvent } from '../types';

// In development: Vite proxy forwards /api → localhost:3001
// In production:  VITE_API_URL points to the Render backend (e.g. https://your-app.onrender.com)
const API_BASE = import.meta.env.VITE_API_URL ?? '';
const API_URL  = `${API_BASE}/api/analyze`;

export function useAnalyzeStream() {
  const abortControllerRef  = useRef<AbortController | null>(null);
  const readerRef           = useRef<ReadableStreamDefaultReader<Uint8Array> | null>(null);
  const pendingTimeouts     = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());
  // isDone is the hard gate: once true, all node_complete callbacks are ignored
  const isDone              = useRef<boolean>(false);

  const {
    startAnalysis,
    markStepRunning,
    markStepComplete,
    setResult,
    setError,
    reset,
  } = useAnalysisStore();

  function cancelAllPendingTimeouts() {
    pendingTimeouts.current.forEach((id) => clearTimeout(id));
    pendingTimeouts.current.clear();
  }

  function closeReader() {
    try {
      readerRef.current?.cancel('done').catch(() => {/* ignore */});
    } catch {/* ignore */}
    readerRef.current = null;
  }

  function parseSSEBlock(block: string): { event: string; data: string } | null {
    const lines = block.split('\n');
    let event = 'message';
    const dataLines: string[] = [];

    for (const line of lines) {
      if (line.startsWith(':'))       continue;
      if (line.startsWith('event:'))  { event = line.slice(6).trim(); continue; }
      if (line.startsWith('data:'))   dataLines.push(line.slice(5).trim());
    }

    if (dataLines.length === 0) return null;
    return { event, data: dataLines.join('\n') };
  }

  function handleEvent(rawEvent: string, rawData: string) {
    // Hard gate — once done, all subsequent events are silently dropped
    if (isDone.current) return;

    let payload: SSEEvent;
    try {
      payload = JSON.parse(rawData) as SSEEvent;
    } catch {
      console.warn('[SSE] Failed to parse:', rawData);
      return;
    }

    console.debug('[SSE]', payload.type, 'node' in payload ? payload.node : '');

    if (payload.type === 'node_complete') {
      const { node, durationMs } = payload;

      // Cancel any existing timeout for this node (deduplicates)
      const existing = pendingTimeouts.current.get(node);
      if (existing) clearTimeout(existing);

      markStepRunning(node);

      const tid = setTimeout(() => {
        pendingTimeouts.current.delete(node);
        // Guard inside the callback too — if done fired while we waited, skip
        if (!isDone.current) {
          markStepComplete(node, durationMs ?? undefined);
        }
      }, 350);

      pendingTimeouts.current.set(node, tid);

    } else if (payload.type === 'done') {
      
      isDone.current = true;           // gate: all future events dropped
      cancelAllPendingTimeouts();       // kill all pending 350ms transitions
      closeReader();                    // close the ReadableStream reader
      setResult(payload.result, payload.executionTimeMs); // batch-complete everything

    } else if (payload.type === 'node_error') {
      isDone.current = true;
      cancelAllPendingTimeouts();
      closeReader();
      setError(payload.message);
    }
  }

  const startStream = useCallback(async (companyName: string) => {
    // Tear down any existing stream
    isDone.current = true;            // stop previous event handlers
    cancelAllPendingTimeouts();
    closeReader();
    abortControllerRef.current?.abort();

    // Reset for new stream
    isDone.current = false;
    abortControllerRef.current = new AbortController();

    startAnalysis(companyName);

    try {
      console.info('[SSE] Starting:', companyName);

      const response = await fetch(API_URL, {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({ companyName }),
        signal:  abortControllerRef.current.signal,
      });

      if (!response.ok) {
        const errBody = await response.json().catch(() => ({}));
        throw new Error((errBody as any)?.error?.message ?? `Server error ${response.status}`);
      }

      if (!response.body) throw new Error('No SSE response body');

      const reader = response.body.getReader();
      readerRef.current = reader;
      const decoder = new TextDecoder();
      let buffer = '';

      console.info('[SSE] Stream open');

      // eslint-disable-next-line no-constant-condition
      while (true) {
        const { done, value } = await reader.read();

        if (done) {
          console.info('[SSE] Stream closed by server');
          // If done event never arrived (e.g. server crash), force an error
          if (!isDone.current) {
            setError('Stream ended unexpectedly. The server may have crashed.');
          }
          break;
        }

        buffer += decoder.decode(value, { stream: true });

        const blocks = buffer.split('\n\n');
        buffer = blocks.pop() ?? '';

        for (const block of blocks) {
          const trimmed = block.trim();
          if (!trimmed) continue;
          const parsed = parseSSEBlock(trimmed);
          if (parsed) handleEvent(parsed.event, parsed.data);
          // Stop reading once done (reader.cancel() makes subsequent reads resolve immediately)
          if (isDone.current) break;
        }

        if (isDone.current) break;
      }

    } catch (err) {
      if ((err as Error).name === 'AbortError') {
        console.info('[SSE] Aborted by user');
        return;
      }
      if (isDone.current) return; // stream was closed intentionally by done handler
      console.error('[SSE] Error:', err);
      cancelAllPendingTimeouts();
      isDone.current = true;
      setError(err instanceof Error ? err.message : 'Connection failed');
    }
  }, []);

  const cancelStream = useCallback(() => {
    isDone.current = true;
    cancelAllPendingTimeouts();
    closeReader();
    abortControllerRef.current?.abort();
    reset();
  }, [reset]);

  return { startStream, cancelStream };
}
