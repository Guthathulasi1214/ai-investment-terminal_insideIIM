<<<<<<< HEAD
# AI Investment Research Agent

An autonomous multi-agent investment research system built with **LangGraph.js**, **LangChain**, and **React**. Given a company name, it orchestrates 8 parallel AI research agents, aggregates evidence, generates an investment decision, self-critiques it, and delivers a structured report — all streamed to the frontend in real time via SSE.

---

## Architecture

```
                        ┌─────────────────────────┐
                        │    identifyCompany        │
                        │  (Yahoo + Wikipedia + LLM)│
                        └────────────┬────────────┘
                        ambiguous? → END
                                     │
                              ┌──────▼──────┐
                              │  supervisor  │ (fan-out coordinator)
                              └──────┬──────┘
                ┌─────────┬──────────┼──────────┬─────────┐
          financial     news    competitive  management   risk
          agent        agent    agent        agent        agent
                ┌─────────┴──────────┼──────────┴─────────┐
             sentiment            macro               valuation
             agent                agent               agent
                        └────────────┬────────────┘
                              evidenceAggregator
                                     │
                               decisionAgent ◄──┐
                                     │           │ (retry once)
                               critiqueAgent ────┘
                                     │
                             finalReportAgent
                                     │
                                    END
```

**Total nodes:** 14 (1 identification + 1 supervisor + 8 parallel research + 4 sequential pipeline)

---

## Tech Stack

| Layer | Technology |
|---|---|
| **Backend** | Node.js + Express + TypeScript |
| **AI Orchestration** | LangGraph.js (@langchain/langgraph) |
| **LLM (default)** | Gemini 2.5 Flash via @langchain/google-genai |
| **LLM (optional)** | OpenAI GPT-4o, Anthropic Claude 3.5 Sonnet |
| **Web Search** | Tavily (@tavily/core) |
| **Financial Data** | yahoo-finance2 (no key required) |
| **Frontend** | React 18 + Vite + TypeScript + Tailwind CSS |
| **State** | Zustand |
| **Animations** | Framer Motion |
| **Streaming** | Server-Sent Events (SSE) over POST via fetch + ReadableStream |

---

## Quick Start

### 1. Prerequisites

- Node.js 18+
- A Google AI API key (Gemini 2.5 Flash) — get one at [aistudio.google.com](https://aistudio.google.com)
- A Tavily API key — get one at [tavily.com](https://tavily.com)

### 2. Install dependencies

```bash
npm run install:all
```

### 3. Configure environment

```bash
# Copy and fill the server env file
cp server/.env.example server/.env
```

Edit `server/.env`:
```env
GOOGLE_API_KEY=your_google_ai_api_key_here
TAVILY_API_KEY=your_tavily_api_key_here
LLM_PROVIDER=gemini
```

### 4. Start development servers

Open two terminals:

```bash
# Terminal 1 — API server (port 3001)
npm run dev:server

# Terminal 2 — React dev server (port 5173)
npm run dev:client
```

Open [http://localhost:5173](http://localhost:5173)

---

## LLM Provider Configuration

The system is provider-agnostic via the `ILLMProvider` interface. Switch providers by setting `LLM_PROVIDER` in `.env`:

| Provider | `LLM_PROVIDER` | Required Key | Default Model |
|---|---|---|---|
| **Gemini** (default) | `gemini` | `GOOGLE_API_KEY` | `gemini-2.5-flash` |
| OpenAI | `openai` | `OPENAI_API_KEY` | `gpt-4o` |
| Anthropic | `anthropic` | `ANTHROPIC_API_KEY` | `claude-3-5-sonnet-20241022` |

---

## Agent Architecture Details

### Parallel Research Phase (8 agents, concurrent)

| Agent | Purpose | Tools |
|---|---|---|
| `financialAgent` | Revenue, margins, FCF, debt analysis | Yahoo Finance, Tavily |
| `newsAgent` | Sentiment analysis on recent news | Tavily (multi-query) |
| `competitiveAgent` | Moat, market position, competitors | Tavily (deep search) |
| `managementAgent` | CEO/CFO profiles, governance, insider activity | Tavily |
| `riskAgent` | Business, regulatory, ESG, geopolitical risks | Tavily |
| `sentimentAgent` | Analyst ratings, institutional ownership, short interest | Yahoo Finance, Tavily |
| `macroAgent` | Interest rates, inflation, sector tailwinds/headwinds | Tavily |
| `valuationAgent` | P/E, EV/EBITDA, DCF estimate, peer comparison | Yahoo Finance, Tavily |

### Sequential Pipeline

1. **evidenceAggregator** — Computes weighted confidence score (deterministic) + synthesizes key strengths/weaknesses via LLM
2. **decisionAgent** — Generates structured INVEST/PASS recommendation with rubric scores
3. **critiqueAgent** — Self-reviews the decision for consistency; triggers one retry if issues found
4. **finalReportAgent** — Produces the complete human-readable investment research report

### Confidence Score Rubric (weighted)

| Factor | Weight |
|---|---|
| Financial Health | 30% |
| Risk Assessment | 20% |
| News Sentiment | 15% |
| Valuation | 15% |
| Competitive Position | 10% |
| Management Quality | 5% |
| Market Sentiment | 5% |

---

## API Reference

### `POST /api/analyze`

Starts an investment analysis SSE stream.

**Request body:**
```json
{ "companyName": "Apple" }
```

**SSE Events emitted:**

| Event | Data |
|---|---|
| `node_complete` | `{ node, label, data, timestamp }` |
| `done` | `{ result: AnalysisResult, executionTimeMs }` |
| `node_error` | `{ message, code, timestamp }` |

### `GET /api/health`

Returns server health status and uptime.

---

## Project Structure

```
├── server/                    # Node.js + Express backend
│   └── src/
│       ├── config/            # env.ts (Zod-validated), constants.ts
│       ├── graph/
│       │   ├── agents/        # 14 agent node implementations
│       │   ├── state.ts       # LangGraph AgentState with reducers
│       │   └── index.ts       # Graph assembly (nodes + edges)
│       ├── lib/
│       │   ├── llm/           # Provider-agnostic LLM factory + 3 providers
│       │   └── cache/         # In-memory TTL cache
│       ├── schemas/           # Zod schemas for all agent outputs
│       ├── tools/             # Yahoo Finance, Tavily, Wikipedia wrappers
│       └── routes/            # /api/analyze (SSE), /api/health
│
└── client/                    # React + Vite + Tailwind frontend
    └── src/
        ├── components/
        │   └── report/        # 12 report panel components
        ├── hooks/             # useAnalyzeStream (SSE over POST)
        ├── pages/             # LandingPage, DashboardPage
        ├── store/             # Zustand analysis store
        └── types/             # TypeScript types mirroring server schemas
```

---

## Key Design Decisions

### Why a supervisor bridge node?
LangGraph's `addConditionalEdges` applies to all outgoing edges from a node. To correctly route ambiguous company names to `END` (without triggering any research agents), a no-op `supervisor` node acts as the fan-out source — separate from the conditional routing logic.

### Why `streamMode: 'updates'` not `'values'`?
Updates mode yields only what changed per node step, making it ideal for streaming progress. The server accumulates partial updates into full state using proper reducer semantics (append for arrays, merge for errors) matching the server-side LangGraph reducers.

### Why not EventSource for SSE?
`EventSource` only supports GET requests. Since the company name must be sent in the request body (POST), we use `fetch` + `ReadableStream` with a manual SSE line parser.

### Why split EvidenceBundleSchema?
The LLM-facing schema excludes `confidenceBreakdown` (a complex nested numeric object), which is computed deterministically from agent scores. Asking the LLM to reproduce deterministic math introduces hallucination risk and wastes tokens.

---

## Interview Readiness — Key Topics

1. **LangGraph state management**: Reducers for concurrent array writes, last-write-wins for scalar fields
2. **Parallel execution**: Static fan-out edges from supervisor → 8 agents in one super-step
3. **Critique loop**: ConditionalEdge uses strict `<` comparison with incremented retryCount
4. **SSE streaming**: POST + ReadableStream vs EventSource
5. **Provider-agnostic LLM**: Dependency Inversion — agents depend on `ILLMProvider`, not concrete classes
6. **Structured outputs**: Zod schemas with `.describe()` on every field for reliable LLM parsing
7. **Caching**: TTL cache in Yahoo Finance and Tavily wrappers to avoid redundant API calls
8. **Security**: Helmet, rate limiting, Zod input validation, env key validation at startup
=======
# ai-investment-terminal_insideIIM
AI Investment terminal
>>>>>>> 6add831d77d7f5a76745b34d2457e914e9dfd063
