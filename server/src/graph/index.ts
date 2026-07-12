// Flow: START → identifyCompany → (ambiguous/unresolvable) → END
//               → supervisor → [8 parallel agents] → evidenceAggregator
//               → decisionAgent → critiqueAgent → (retry or) → finalReportAgent → END

import { StateGraph, START, END } from '@langchain/langgraph';
import { AgentStateAnnotation } from './state.js';
import { identifyCompanyAgent } from './agents/identifyCompany.js';
import { financialAgent } from './agents/financialAgent.js';
import { newsAgent } from './agents/newsAgent.js';
import { competitiveAgent } from './agents/competitiveAgent.js';
import { managementAgent } from './agents/managementAgent.js';
import { riskAgent } from './agents/riskAgent.js';
import { sentimentAgent } from './agents/sentimentAgent.js';
import { macroAgent } from './agents/macroAgent.js';
import { valuationAgent } from './agents/valuationAgent.js';
import { evidenceAggregatorAgent } from './agents/evidenceAggregator.js';
import { decisionAgent } from './agents/decisionAgent.js';
import { critiqueAgent } from './agents/critiqueAgent.js';
import { finalReportAgent } from './agents/finalReportAgent.js';
import { RETRY_CONFIG } from '../config/constants.js';
import { logger } from '../lib/logger.js';
import type { AgentState } from './state.js';

// Wraps a node with ENTERING/LEAVING logs — useful for tracing execution in production.
function withTrace(
  name: string,
  fn: (state: AgentState) => Promise<Partial<AgentState>>
): (state: AgentState) => Promise<Partial<AgentState>> {
  return async (state: AgentState) => {
    logger.info({ node: name, company: state.companyName }, `>>> ENTERING ${name}`);
    try {
      const result = await fn(state);
      logger.info({ node: name, company: state.companyName }, `<<< LEAVING ${name} (success)`);
      return result;
    } catch (err) {
      logger.error({ node: name, company: state.companyName, err }, `<<< LEAVING ${name} (ERROR)`);
      throw err;
    }
  };
}

// Pass-through node that gives LangGraph a single fan-out point for the 8 parallel agents.
async function supervisorNode(state: AgentState): Promise<Partial<AgentState>> {
  logger.info(
    { company: state.companyProfile?.canonicalName, ticker: state.companyProfile?.ticker },
    'Supervisor: dispatching to parallel research agents'
  );
  return {};
}

// Routes to END early if identification failed — avoids null-profile crashes downstream.
function routeAfterIdentify(state: AgentState): string {
  const route = state.isUnresolvable || state.isAmbiguous || !state.companyProfile
    ? 'end'
    : 'supervisor';

  logger.info(
    {
      isUnresolvable: state.isUnresolvable,
      isAmbiguous: state.isAmbiguous,
      hasCompanyProfile: !!state.companyProfile,
      canonicalName: state.companyProfile?.canonicalName ?? null,
      ticker: state.companyProfile?.ticker ?? null,
      routingTo: route,
    },
    `routeAfterIdentify → ${route.toUpperCase()}`
  );

  return route;
}

// Retries decisionAgent once on critique failure; proceeds to report if passed or retries exhausted.
function routeAfterCritique(state: AgentState): string {
  const failed = state.critiqueResult !== null && !state.critiqueResult.passedCritique;
  const retriesLeft = state.retryCount <= RETRY_CONFIG.maxCritiqueRetries;

  if (failed && retriesLeft) {
    logger.info({ retryCount: state.retryCount }, 'routeAfterCritique → decisionAgent (retry)');
    return 'decisionAgent';
  }

  logger.info(
    { retryCount: state.retryCount, passed: state.critiqueResult?.passedCritique },
    'routeAfterCritique → finalReportAgent'
  );
  return 'finalReportAgent';
}

const workflow = new StateGraph(AgentStateAnnotation)
  .addNode('identifyCompany',    withTrace('identifyCompany',    identifyCompanyAgent))
  .addNode('supervisor',         withTrace('supervisor',         supervisorNode))
  .addNode('financialAgent',     withTrace('financialAgent',     financialAgent))
  .addNode('newsAgent',          withTrace('newsAgent',          newsAgent))
  .addNode('competitiveAgent',   withTrace('competitiveAgent',   competitiveAgent))
  .addNode('managementAgent',    withTrace('managementAgent',    managementAgent))
  .addNode('riskAgent',          withTrace('riskAgent',          riskAgent))
  .addNode('sentimentAgent',     withTrace('sentimentAgent',     sentimentAgent))
  .addNode('macroAgent',         withTrace('macroAgent',         macroAgent))
  .addNode('valuationAgent',     withTrace('valuationAgent',     valuationAgent))
  .addNode('evidenceAggregator', withTrace('evidenceAggregator', evidenceAggregatorAgent))
  .addNode('decisionAgent',      withTrace('decisionAgent',      decisionAgent))
  .addNode('critiqueAgent',      withTrace('critiqueAgent',      critiqueAgent))
  .addNode('finalReportAgent',   withTrace('finalReportAgent',   finalReportAgent))

  .addEdge(START, 'identifyCompany')
  .addConditionalEdges('identifyCompany', routeAfterIdentify, {
    supervisor: 'supervisor',
    end: END,
  })

  // Fan-out to 8 parallel agents
  .addEdge('supervisor', 'financialAgent')
  .addEdge('supervisor', 'newsAgent')
  .addEdge('supervisor', 'competitiveAgent')
  .addEdge('supervisor', 'managementAgent')
  .addEdge('supervisor', 'riskAgent')
  .addEdge('supervisor', 'sentimentAgent')
  .addEdge('supervisor', 'macroAgent')
  .addEdge('supervisor', 'valuationAgent')

  // LangGraph waits for all 8 before running evidenceAggregator
  .addEdge('financialAgent',   'evidenceAggregator')
  .addEdge('newsAgent',        'evidenceAggregator')
  .addEdge('competitiveAgent', 'evidenceAggregator')
  .addEdge('managementAgent',  'evidenceAggregator')
  .addEdge('riskAgent',        'evidenceAggregator')
  .addEdge('sentimentAgent',   'evidenceAggregator')
  .addEdge('macroAgent',       'evidenceAggregator')
  .addEdge('valuationAgent',   'evidenceAggregator')

  .addEdge('evidenceAggregator', 'decisionAgent')
  .addEdge('decisionAgent',      'critiqueAgent')

  .addConditionalEdges('critiqueAgent', routeAfterCritique, {
    decisionAgent:    'decisionAgent',
    finalReportAgent: 'finalReportAgent',
  })

  .addEdge('finalReportAgent', END);

export const investmentGraph = workflow.compile();

logger.info({ nodes: 14 }, 'Investment research graph compiled successfully');
