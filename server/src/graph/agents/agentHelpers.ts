import type { AgentLogEntry, AgentState, TimelineEvent } from '../state.js';
import { logger } from '../../lib/logger.js';

export function createAgentLogEntry(
  agentName: string,
  status: AgentLogEntry['status'],
  startedAt: string,
  completedAt: string | null,
  tokensUsed: number | null,
  errorMessage: string | null
): AgentLogEntry {
  const durationMs =
    completedAt ? new Date(completedAt).getTime() - new Date(startedAt).getTime() : null;
  return { agentName, status, startedAt, completedAt, durationMs, tokensUsed, errorMessage };
}

export function createTimelineEvent(
  agent: string,
  event: string,
  details: string | null = null
): TimelineEvent {
  return { timestamp: new Date().toISOString(), agent, event, details };
}

export async function withAgentTiming<T extends Partial<AgentState>>(
  agentName: string,
  fn: () => Promise<T>
): Promise<T & { agentExecutionLog: AgentLogEntry[]; researchTimeline: TimelineEvent[] }> {
  const startedAt = new Date().toISOString();

  try {
    const result = await fn();
    const completedAt = new Date().toISOString();
    const durationMs = new Date(completedAt).getTime() - new Date(startedAt).getTime();

    logger.info({ agentName, durationMs }, `${agentName} completed in ${(durationMs / 1000).toFixed(2)}s`);

    return {
      ...result,
      agentExecutionLog: [createAgentLogEntry(agentName, 'completed', startedAt, completedAt, null, null)],
      researchTimeline: [createTimelineEvent(agentName, `${agentName} complete`, `${(durationMs / 1000).toFixed(2)}s`)],
    };
  } catch (err) {
    const errorMessage = err instanceof Error ? err.message : String(err);
    const completedAt = new Date().toISOString();
    const durationMs = new Date(completedAt).getTime() - new Date(startedAt).getTime();

    logger.error({ agentName, durationMs, err }, `${agentName} failed after ${(durationMs / 1000).toFixed(2)}s`);

    const partialUpdate = {
      agentExecutionLog: [createAgentLogEntry(agentName, 'failed', startedAt, completedAt, null, errorMessage)],
      researchTimeline: [createTimelineEvent(agentName, 'Agent failed', errorMessage.slice(0, 200))],
      errors: {
        [agentName]: {
          message: errorMessage,
          code: 'AGENT_EXECUTION_ERROR',
          timestamp: completedAt,
          recoverable: true,
        },
      },
    } as T & { agentExecutionLog: AgentLogEntry[]; researchTimeline: TimelineEvent[] };

    throw Object.assign(err as Error, { _partialUpdate: partialUpdate });
  }
}

// Use this in agents that catch errors themselves rather than using withAgentTiming
export function handleAgentError(
  agentName: string,
  err: unknown,
  startedAt: string
): Partial<AgentState> {
  const errorMessage = err instanceof Error ? err.message : String(err);
  const completedAt = new Date().toISOString();
  const durationMs = new Date(completedAt).getTime() - new Date(startedAt).getTime();

  logger.error({ agentName, durationMs, err }, `${agentName} failed after ${(durationMs / 1000).toFixed(2)}s`);

  return {
    agentExecutionLog: [createAgentLogEntry(agentName, 'failed', startedAt, completedAt, null, errorMessage)],
    researchTimeline: [createTimelineEvent(agentName, 'Agent failed', errorMessage.slice(0, 200))],
    errors: {
      [agentName]: {
        message: errorMessage,
        code: 'AGENT_EXECUTION_ERROR',
        timestamp: completedAt,
        recoverable: true,
      },
    },
  };
}

export function formatNumber(value: number | null, isPercentage = false): string {
  if (value === null) return 'N/A';
  if (isPercentage) return `${(value * 100).toFixed(1)}%`;
  if (Math.abs(value) >= 1e9) return `$${(value / 1e9).toFixed(2)}B`;
  if (Math.abs(value) >= 1e6) return `$${(value / 1e6).toFixed(2)}M`;
  return value.toFixed(2);
}
