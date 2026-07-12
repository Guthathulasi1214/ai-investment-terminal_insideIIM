const fs = require('fs');
const path = require('path');

const files = [
  'server/src/schemas/agentOutputs.ts',
  'server/src/routes/analyze.ts',
  'client/src/hooks/useAnalyzeStream.ts',
  'server/src/graph/index.ts',
  'server/src/graph/agents/evidenceAggregator.ts',
  'server/src/graph/agents/finalReportAgent.ts',
  'client/src/utils/formatters.ts',
  'server/src/tools/yahooFinance.ts',
  'client/src/components/tracker/StepTracker.tsx',
  'server/src/config/constants.ts',
  'server/src/graph/agents/identifyCompany.ts',
  'server/src/graph/agents/financialAgent.ts',
  'client/src/types/index.ts',
  'server/src/tools/wikipedia.ts',
  'client/src/store/analysisStore.ts'
];

files.forEach(file => {
  const fullPath = path.join(__dirname, file);
  if (!fs.existsSync(fullPath)) return;
  
  let content = fs.readFileSync(fullPath, 'utf8');

  // Remove multi-line comments
  content = content.replace(/\/\*[\s\S]*?\*\//g, '');
  
  // Remove decorative comments like // --------- or // ========
  content = content.replace(/\/\/\s*[-=]{3,}.*\n/g, '');
  
  // Condense numbered/step comments: // 1. identifyCompany output -> // identifyCompany output
  content = content.replace(/\/\/\s*\d+\.\s*(.*)/g, '// $1');

  // Simplify specific known long comments
  content = content.replace(/\/\/\s*Dev: Vite proxy forwards.*prod: VITE_API_URL.*/g, '// API URL setup');
  content = content.replace(/\/\/\s*Once true, all incoming node_complete events are silently dropped/g, '// Drop events when done');
  content = content.replace(/\/\/\s*Cancel any existing timeout for this node to deduplicate rapid updates/g, '// Deduplicate updates');
  content = content.replace(/\/\/\s*Tear down any existing stream before starting a new one/g, '// Reset stream state');
  content = content.replace(/\/\/\s*If done event never fired \(e.g\. server crash\), surface an error/g, '// Handle unexpected close');
  content = content.replace(/\/\/\s*closed intentionally by done handler/g, '// Handled by done');
  content = content.replace(/\/\/\s*flush\(\) needed for nginx\/proxy buffering/g, '// Flush for proxies');
  content = content.replace(/\/\/\s*SSE headers must be set before any async work/g, '// Set SSE headers');
  content = content.replace(/\/\/\s*These fields use append\/merge reducers in AgentState, not last-write-wins/g, '// Handle reducers');
  content = content.replace(/\/\/\s*updates mode emits a node multiple times; track which ones we've already seen/g, '// Track emitted nodes');
  content = content.replace(/\/\/\s*deduplicate citations by URL/g, '// Dedup citations');
  content = content.replace(/\/\/\s*Pull per-agent duration from the execution log embedded in this update/g, '// Get duration');
  content = content.replace(/\/\/\s*If the graph exited early \(no finalReport\), log the reason so Render logs surface it/g, '// Log early exits');
  content = content.replace(/\/\/\s*Log the exact values used to make this routing decision/g, '// Log routing decision');
  content = content.replace(/\/\/\s*Log the raw node names in this chunk so we can see exactly what LangGraph emits/g, '// Log node chunks');
  content = content.replace(/\/\/\s*Each chunk has one or more node names as keys/g, '// Process chunk nodes');
  content = content.replace(/\/\/\s*Confidence is computed deterministically here, not by the LLM, to prevent hallucination/g, '// Compute deterministic confidence');
  content = content.replace(/\/\/\s*Fetch supporting data\. Each call handles its own failure gracefully\./g, '// Fetch data safely');
  content = content.replace(/\/\/\s*Structured output can fail on cold starts or when the model returns malformed JSON\.\s*\n\s*\/\/\s*Fall back to plain model \+ manual parse to avoid killing the entire graph\./g, '// Fallback to plain model on JSON error');
  content = content.replace(/\/\/\s*Strip markdown code fences if present/g, '// Strip markdown');
  content = content.replace(/\/\/\s*Log the full error so Render logs reveal exactly what went wrong/g, '// Log full error');
  content = content.replace(/\/\/\s*isUnresolvable routes the graph to END — avoids null-profile crashes downstream/g, '// Route to END on error');
  content = content.replace(/\/\/\s*Margins are shown in both forms so the LLM knows exactly what decimal to output/g, '// Show margins in dual formats');
  content = content.replace(/\/\/\s*If a Yahoo Finance value shows N\/A, OMIT that field from the schema \(do not use 0 as a placeholder\)\./g, '');
  content = content.replace(/\/\/\s*IMPORTANT: Margins above are shown in BOTH percent and decimal forms.*/g, '');
  
  // Remove consecutive blank lines left by comment removal
  content = content.replace(/\n\s*\n\s*\n/g, '\n\n');
  
  fs.writeFileSync(fullPath, content, 'utf8');
});

console.log('Comments cleaned.');
