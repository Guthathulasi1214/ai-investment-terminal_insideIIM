// Graph topology:
//   START → identifyCompany
//     → (ambiguous/unresolvable) → END
//     → (resolved) → supervisor → [8 parallel agents] → evidenceAggregator
//     → decisionAgent → critiqueAgent
//       → (failed & retries left) → decisionAgent
//       → (passed or exhausted) → finalReportAgent → END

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

// Pass-through node — gives LangGraph a single fan-out source for the 8 parallel agents
async function supervisorNode(state: AgentState): Promise<Partial<AgentState>> {
  logger.info(
    { company: state.companyProfile?.canonicalName, ticker: state.companyProfile?.ticker },
    'Supervisor: dispatching to parallel research agents'
  );
  return {};
}

// Route to END early if identification failed or was ambiguous, avoiding null-profile crashes
function routeAfterIdentify(state: AgentState): string {
  if (state.isUnresolvable || state.isAmbiguous || !state.companyProfile) {
    logger.info(
      { isUnresolvable: state.isUnresolvable, isAmbiguous: state.isAmbiguous },
      'Routing to END: clarification needed'
    );
    return 'end';
  }
  return 'supervisor';
}

// Retry decisionAgent once if critique fails; proceed to report if passed or retries exhausted
function routeAfterCritique(state: AgentState): string {
  const failed = state.critiqueResult !== null && !state.critiqueResult.passedCritique;
  const retriesLeft = state.retryCount <= RETRY_CONFIG.maxCritiqueRetries;

  if (failed && retriesLeft) {
    logger.info({ retryCount: state.retryCount }, 'Critique failed — retrying decisionAgent');
    return 'decisionAgent';
  }

  logger.info(
    { retryCount: state.retryCount, passed: state.critiqueResult?.passedCritique },
    'Critique complete — proceeding to finalReportAgent'
  );
  return 'finalReportAgent';
}

const workflow = new StateGraph(AgentStateAnnotation)
  .addNode('identifyCompany',    identifyCompanyAgent)
  .addNode('supervisor',         supervisorNode)
  .addNode('financialAgent',     financialAgent)
  .addNode('newsAgent',          newsAgent)
  .addNode('competitiveAgent',   competitiveAgent)
  .addNode('managementAgent',    managementAgent)
  .addNode('riskAgent',          riskAgent)
  .addNode('sentimentAgent',     sentimentAgent)
  .addNode('macroAgent',         macroAgent)
  .addNode('valuationAgent',     valuationAgent)
  .addNode('evidenceAggregator', evidenceAggregatorAgent)
  .addNode('decisionAgent',      decisionAgent)
  .addNode('critiqueAgent',      critiqueAgent)
  .addNode('finalReportAgent',   finalReportAgent)

  .addEdge(START, 'identifyCompany')
  .addConditionalEdges('identifyCompany', routeAfterIdentify, {
    supervisor: 'supervisor',
    end: END,
  })

  // Fan-out to 8 agents in parallel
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
