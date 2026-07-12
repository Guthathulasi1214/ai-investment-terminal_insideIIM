import type { AnalysisStep } from '../types';

export const NODE_STEPS: Omit<AnalysisStep, 'status'>[] = [
  { node: 'identifyCompany',    label: 'Identifying Company' },
  { node: 'supervisor',         label: 'Coordinating Research Agents' },
  { node: 'financialAgent',     label: 'Analyzing Financials' },
  { node: 'newsAgent',          label: 'Retrieving Latest News' },
  { node: 'competitiveAgent',   label: 'Analyzing Competition' },
  { node: 'managementAgent',    label: 'Evaluating Management' },
  { node: 'riskAgent',          label: 'Assessing Risks' },
  { node: 'sentimentAgent',     label: 'Measuring Market Sentiment' },
  { node: 'macroAgent',         label: 'Analyzing Macroeconomics' },
  { node: 'valuationAgent',     label: 'Computing Valuation' },
  { node: 'evidenceAggregator', label: 'Aggregating Evidence' },
  { node: 'decisionAgent',      label: 'Generating Investment Decision' },
  { node: 'critiqueAgent',      label: 'Self-Critique & Validation' },
  { node: 'finalReportAgent',   label: 'Compiling Final Report' },
];
